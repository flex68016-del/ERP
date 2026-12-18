<?php

namespace Tests\Feature\Inventory;

use App\Models\Branch;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\StockLevel;
use App\Models\StockMovement;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InventoryApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    private function user(string $role = 'super_admin'): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->assignRole($role);

        return $user;
    }

    public function test_receive_creates_stock_level_and_movement(): void
    {
        Sanctum::actingAs($this->user());
        $product = Product::factory()->create();
        $branch = Branch::factory()->create();

        $this->postJson('/api/v1/stock/receive', [
            'product_id' => $product->id,
            'branch_id' => $branch->id,
            'quantity' => 10,
            'unit_cost' => 5000,
        ])->assertCreated();

        $this->assertSame('10.000', StockLevel::where('product_id', $product->id)->value('quantity'));
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $product->id,
            'branch_id' => $branch->id,
            'type' => 'in',
            'quantity' => 10,
        ]);
    }

    public function test_adjust_decrease_fails_when_stock_insufficient(): void
    {
        Sanctum::actingAs($this->user());
        $product = Product::factory()->create();
        $branch = Branch::factory()->create();

        $this->postJson('/api/v1/stock/receive', [
            'product_id' => $product->id, 'branch_id' => $branch->id, 'quantity' => 5,
        ])->assertCreated();

        $this->postJson('/api/v1/stock/adjust', [
            'product_id' => $product->id,
            'branch_id' => $branch->id,
            'quantity' => 8,
            'direction' => 'decrease',
            'reason' => 'Casse',
        ])->assertStatus(422);

        $this->assertSame('5.000', StockLevel::where('product_id', $product->id)->value('quantity'));
    }

    public function test_transfer_full_cycle_moves_stock_between_branches(): void
    {
        Sanctum::actingAs($this->user());
        $product = Product::factory()->create();
        $from = Branch::factory()->create();
        $to = Branch::factory()->create();

        $this->postJson('/api/v1/stock/receive', [
            'product_id' => $product->id, 'branch_id' => $from->id, 'quantity' => 20,
        ]);

        $transferId = $this->postJson('/api/v1/transfers', [
            'from_branch_id' => $from->id,
            'to_branch_id' => $to->id,
            'items' => [['product_id' => $product->id, 'quantity' => 7]],
        ])->assertCreated()->json('data.id');

        $this->postJson("/api/v1/transfers/{$transferId}/approve")->assertOk();
        $this->postJson("/api/v1/transfers/{$transferId}/ship")->assertOk();

        // Stock sorti de la source, pas encore entré en destination
        $this->assertSame('13.000', StockLevel::where('product_id', $product->id)->where('branch_id', $from->id)->value('quantity'));
        $this->assertNull(StockLevel::where('product_id', $product->id)->where('branch_id', $to->id)->first());

        $this->postJson("/api/v1/transfers/{$transferId}/complete")->assertOk();

        $this->assertSame('13.000', StockLevel::where('product_id', $product->id)->where('branch_id', $from->id)->value('quantity'));
        $this->assertSame('7.000', StockLevel::where('product_id', $product->id)->where('branch_id', $to->id)->value('quantity'));

        $this->assertSame(2, StockMovement::where('reference_id', $transferId)->count());
    }

    public function test_stock_count_applies_differences_on_complete(): void
    {
        Sanctum::actingAs($this->user());
        $product = Product::factory()->create();
        $branch = Branch::factory()->create();

        $this->postJson('/api/v1/stock/receive', [
            'product_id' => $product->id, 'branch_id' => $branch->id, 'quantity' => 10,
        ]);

        $countId = $this->postJson('/api/v1/stock-counts', ['branch_id' => $branch->id])
            ->assertCreated()->json('data.id');

        $this->patchJson("/api/v1/stock-counts/{$countId}", [
            'items' => [['product_id' => $product->id, 'counted_qty' => 8]],
        ])->assertOk();

        $this->postJson("/api/v1/stock-counts/{$countId}/complete")->assertOk();

        $this->assertSame('8.000', StockLevel::where('product_id', $product->id)->value('quantity'));
        $this->assertDatabaseHas('stock_movements', ['type' => 'adjustment_out', 'quantity' => 2]);
    }

    public function test_qr_lookup_resolves_product_and_unit(): void
    {
        Sanctum::actingAs($this->user());
        $product = Product::factory()->create(['sku' => 'SKU-TEST-1']);

        $this->getJson("/api/v1/qr/lookup?code=CHIMACO:P:{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.type', 'product')
            ->assertJsonPath('data.sku', 'SKU-TEST-1');

        $unit = ProductUnit::create([
            'product_id' => $product->id,
            'serial' => 'CHM-TEST-001',
            'status' => 'in_stock',
        ]);

        $this->getJson("/api/v1/qr/lookup?code={$unit->serial}")
            ->assertOk()
            ->assertJsonPath('data.type', 'unit')
            ->assertJsonPath('data.serial', 'CHM-TEST-001');

        $this->get("/api/v1/qr.svg?code=CHIMACO:P:{$product->id}")
            ->assertOk()
            ->assertHeader('Content-Type', 'image/svg+xml');
    }

    public function test_unauthorized_user_cannot_receive_stock(): void
    {
        Sanctum::actingAs($this->user('salesperson'));
        $product = Product::factory()->create();
        $branch = Branch::factory()->create();

        $this->postJson('/api/v1/stock/receive', [
            'product_id' => $product->id, 'branch_id' => $branch->id, 'quantity' => 5,
        ])->assertForbidden();
    }
}
