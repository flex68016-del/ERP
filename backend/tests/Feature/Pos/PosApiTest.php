<?php

namespace Tests\Feature\Pos;

use App\Models\Branch;
use App\Models\CashSession;
use App\Models\Payment;
use App\Models\Product;
use App\Models\StockLevel;
use App\Models\StockMovement;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PosApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    private function seller(): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->assignRole('salesperson');

        return $user;
    }

    private function stockedProduct(Branch $branch, float $qty = 10): Product
    {
        $product = Product::factory()->create(['selling_price' => 1000, 'purchase_price' => 500]);
        StockLevel::create(['product_id' => $product->id, 'branch_id' => $branch->id, 'quantity' => $qty, 'reserved_quantity' => 0]);

        return $product;
    }

    public function test_sale_creates_items_payments_and_stock_movement(): void
    {
        $user = $this->seller();
        Sanctum::actingAs($user);
        $branch = Branch::factory()->create();
        $product = $this->stockedProduct($branch, 10);

        $response = $this->postJson('/api/v1/sales', [
            'branch_id' => $branch->id,
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
            'payments' => [
                ['method' => 'cash', 'amount' => 1500],
                ['method' => 'tmoney', 'amount' => 500, 'reference' => 'TM-123'],
            ],
        ])->assertCreated();

        $sale = $response->json('data');
        $this->assertSame('2000.00', $sale['total']);
        $this->assertSame('2.000', $sale['items'][0]['quantity']);

        $this->assertSame('8.000', StockLevel::where('product_id', $product->id)->value('quantity'));
        $this->assertDatabaseHas('stock_movements', ['type' => 'sale', 'quantity' => 2]);
        $this->assertSame(2, Payment::where('sale_id', $sale['id'])->count());
    }

    public function test_sale_rejected_when_payments_insufficient(): void
    {
        Sanctum::actingAs($this->seller());
        $branch = Branch::factory()->create();
        $product = $this->stockedProduct($branch);

        $this->postJson('/api/v1/sales', [
            'branch_id' => $branch->id,
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'payments' => [['method' => 'cash', 'amount' => 500]],
        ])->assertStatus(422);

        $this->assertSame('10.000', StockLevel::where('product_id', $product->id)->value('quantity'));
        $this->assertSame(0, \App\Models\Sale::count());
    }

    public function test_sale_rejected_when_stock_insufficient(): void
    {
        Sanctum::actingAs($this->seller());
        $branch = Branch::factory()->create();
        $product = $this->stockedProduct($branch, 1);

        $this->postJson('/api/v1/sales', [
            'branch_id' => $branch->id,
            'items' => [['product_id' => $product->id, 'quantity' => 5]],
            'payments' => [['method' => 'cash', 'amount' => 5000]],
        ])->assertStatus(422);
    }

    public function test_cancel_sale_restores_stock(): void
    {
        $user = $this->seller();
        Sanctum::actingAs($user);
        $branch = Branch::factory()->create();
        $product = $this->stockedProduct($branch, 10);

        $saleId = $this->postJson('/api/v1/sales', [
            'branch_id' => $branch->id,
            'items' => [['product_id' => $product->id, 'quantity' => 3]],
            'payments' => [['method' => 'cash', 'amount' => 3000]],
        ])->json('data.id');

        $this->assertSame('7.000', StockLevel::where('product_id', $product->id)->value('quantity'));

        $this->postJson("/api/v1/sales/{$saleId}/cancel", ['reason' => 'Erreur de saisie'])->assertOk();

        $this->assertSame('10.000', StockLevel::where('product_id', $product->id)->value('quantity'));
        $this->assertDatabaseHas('stock_movements', ['type' => 'sale_return', 'quantity' => 3]);
    }

    public function test_cash_session_open_close_computes_difference(): void
    {
        $cashier = $this->seller();
        Sanctum::actingAs($cashier);
        $branch = Branch::factory()->create();
        $product = $this->stockedProduct($branch);

        $sessionId = $this->postJson('/api/v1/cash-sessions', [
            'branch_id' => $branch->id,
            'opening_amount' => 10000,
        ])->assertCreated()->json('data.id');

        $this->postJson('/api/v1/sales', [
            'branch_id' => $branch->id,
            'items' => [['product_id' => $product->id, 'quantity' => 4]],
            'payments' => [['method' => 'cash', 'amount' => 4000]],
        ])->assertCreated();

        // Attendu = 10000 + 4000 = 14000 ; déclaré 13500 → écart -500
        $session = $this->postJson("/api/v1/cash-sessions/{$sessionId}/close", [
            'closing_amount' => 13500,
        ])->assertOk()->json('data');

        $this->assertSame('14000.00', $session['expected_amount']);
        $this->assertSame('-500.00', $session['difference']);
        $this->assertSame('closed', $session['status']);
    }

    public function test_cannot_open_two_sessions_on_same_branch(): void
    {
        Sanctum::actingAs($this->seller());
        $branch = Branch::factory()->create();

        $this->postJson('/api/v1/cash-sessions', ['branch_id' => $branch->id, 'opening_amount' => 0])->assertCreated();
        $this->postJson('/api/v1/cash-sessions', ['branch_id' => $branch->id, 'opening_amount' => 100])->assertStatus(422);
    }
}
