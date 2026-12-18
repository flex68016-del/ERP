<?php

namespace Tests\Feature\Orders;

use App\Models\Branch;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockLevel;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    private function branchWithStock(float $qty = 10): array
    {
        $branch = Branch::factory()->create(['is_active' => true]);
        $product = Product::factory()->create(['selling_price' => 2000, 'is_active' => true, 'status' => 'active']);
        StockLevel::create(['product_id' => $product->id, 'branch_id' => $branch->id, 'quantity' => $qty, 'reserved_quantity' => 0]);

        return [$branch, $product];
    }

    public function test_guest_can_place_order_and_stock_is_reserved(): void
    {
        [$branch, $product] = $this->branchWithStock(10);

        $response = $this->postJson('/api/v1/public/orders', [
            'branch_id' => $branch->id,
            'customer_name' => 'Client Test',
            'customer_email' => 'client@test.tg',
            'items' => [['product_id' => $product->id, 'quantity' => 3]],
        ])->assertCreated();

        $this->assertStringStartsWith('CMD-', $response->json('data.reference'));

        $level = StockLevel::where('product_id', $product->id)->first();
        $this->assertSame('10.000', $level->quantity);
        $this->assertSame('3.000', $level->reserved_quantity);
    }

    public function test_order_rejected_when_stock_insufficient(): void
    {
        [$branch, $product] = $this->branchWithStock(2);

        $this->postJson('/api/v1/public/orders', [
            'customer_name' => 'X', 'customer_email' => 'x@x.tg',
            'items' => [['product_id' => $product->id, 'quantity' => 5]],
        ])->assertStatus(422);
    }

    public function test_order_lifecycle_confirm_process_deliver_creates_sale(): void
    {
        [$branch, $product] = $this->branchWithStock(10);
        $orderId = $this->postJson('/api/v1/public/orders', [
            'branch_id' => $branch->id,
            'customer_name' => 'Client', 'customer_email' => 'c@c.tg',
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ])->json('data.reference');

        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('super_admin');
        Sanctum::actingAs($admin);

        $order = Order::where('reference', $orderId)->firstOrFail();

        $this->patchJson("/api/v1/orders/{$order->id}/status", ['status' => 'confirmed'])->assertOk();
        $this->patchJson("/api/v1/orders/{$order->id}/status", ['status' => 'processing'])->assertOk();
        $this->patchJson("/api/v1/orders/{$order->id}/status", ['status' => 'ready_for_pickup'])->assertOk();
        $this->patchJson("/api/v1/orders/{$order->id}/status", ['status' => 'delivered'])->assertOk();

        $level = StockLevel::where('product_id', $product->id)->first();
        $this->assertSame('8.000', $level->quantity);
        $this->assertSame('0.000', $level->reserved_quantity);
        $this->assertSame(1, Sale::count());
        $this->assertDatabaseHas('stock_movements', ['type' => 'sale', 'quantity' => 2]);
    }

    public function test_cancel_order_releases_reservation(): void
    {
        [$branch, $product] = $this->branchWithStock(10);
        $ref = $this->postJson('/api/v1/public/orders', [
            'branch_id' => $branch->id,
            'customer_name' => 'Client', 'customer_email' => 'c@c.tg',
            'items' => [['product_id' => $product->id, 'quantity' => 4]],
        ])->json('data.reference');

        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('super_admin');
        Sanctum::actingAs($admin);

        $order = Order::where('reference', $ref)->firstOrFail();
        $this->patchJson("/api/v1/orders/{$order->id}/status", [
            'status' => 'cancelled', 'reason' => 'Client annule',
        ])->assertOk();

        $level = StockLevel::where('product_id', $product->id)->first();
        $this->assertSame('0.000', $level->reserved_quantity);
    }

    public function test_invalid_transition_rejected(): void
    {
        [$branch, $product] = $this->branchWithStock(10);
        $ref = $this->postJson('/api/v1/public/orders', [
            'customer_name' => 'C', 'customer_email' => 'c@c.tg',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->json('data.reference');

        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('super_admin');
        Sanctum::actingAs($admin);

        $order = Order::where('reference', $ref)->firstOrFail();
        // pending → delivered direct : interdit
        $this->patchJson("/api/v1/orders/{$order->id}/status", ['status' => 'delivered'])->assertStatus(422);
    }

    public function test_customer_register_login_and_order_history(): void
    {
        $this->postJson('/api/v1/public/customer/register', [
            'name' => 'Client Un',
            'email' => 'un@client.tg',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertCreated();

        $login = $this->postJson('/api/v1/public/customer/login', [
            'email' => 'un@client.tg',
            'password' => 'password123',
        ])->assertOk();

        $token = $login->json('data.token');
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/public/customer/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'un@client.tg');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/public/customer/orders')
            ->assertOk();
    }

    public function test_public_quote_and_contact(): void
    {
        $this->postJson('/api/v1/public/quotes', [
            'customer_name' => 'Prospect',
            'customer_email' => 'p@p.tg',
            'items' => [['description' => 'Segment de pneu 315/80', 'quantity' => 4]],
        ])->assertCreated();

        $this->assertDatabaseHas('quotes', ['customer_email' => 'p@p.tg']);

        $this->postJson('/api/v1/public/contact', [
            'name' => 'Visiteur',
            'email' => 'v@v.tg',
            'message' => 'Bonjour, je cherche des filtres.',
        ])->assertCreated();

        $this->assertDatabaseHas('contact_messages', ['email' => 'v@v.tg']);
    }
}
