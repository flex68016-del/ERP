<?php

namespace Tests\Feature\Catalog;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    private function admin(): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->assignRole('super_admin');

        return $user;
    }

    public function test_public_products_endpoint_lists_active_products(): void
    {
        Product::factory()->create(['is_active' => true, 'status' => 'active', 'name' => 'Filtre Bosch']);
        Product::factory()->create(['is_active' => false]);

        $response = $this->getJson('/api/v1/public/products');

        $response->assertOk();
        $this->assertCount(1, $response->json('data.data'));
        $this->assertSame('Filtre Bosch', $response->json('data.data.0.name'));
    }

    public function test_public_product_by_slug(): void
    {
        $product = Product::factory()->create(['slug' => 'filtre-test', 'is_active' => true]);

        $this->getJson('/api/v1/public/products/filtre-test')
            ->assertOk()
            ->assertJsonPath('data.id', $product->id);

        $this->getJson('/api/v1/public/products/inconnu')->assertNotFound();
    }

    public function test_admin_can_create_product(): void
    {
        $category = Category::factory()->create();
        Sanctum::actingAs($this->admin());

        $response = $this->postJson('/api/v1/products', [
            'sku' => 'SKU-001',
            'name' => 'Plaquettes de frein',
            'category_id' => $category->id,
            'selling_price' => 45000,
            'vehicle_compatibilities' => [
                ['brand' => 'HOWO', 'model' => 'T7H'],
            ],
        ]);

        $response->assertCreated()->assertJsonPath('data.sku', 'SKU-001');
        $this->assertDatabaseHas('vehicle_compatibilities', ['brand' => 'HOWO']);
    }

    public function test_product_search_filters_by_term(): void
    {
        Product::factory()->create(['name' => 'Alternateur 24V', 'is_active' => true]);
        Product::factory()->create(['name' => 'Démarreur 24V', 'is_active' => true]);
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/v1/products?search=alternateur');

        $response->assertOk();
        $names = collect($response->json('data.data'))->pluck('name');
        $this->assertContains('Alternateur 24V', $names);
        $this->assertNotContains('Démarreur 24V', $names);
    }

    public function test_guest_cannot_access_admin_products(): void
    {
        $this->getJson('/api/v1/products')->assertUnauthorized();
    }

    public function test_salesperson_without_products_manage_cannot_create(): void
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->assignRole('salesperson');
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/products', ['sku' => 'X', 'name' => 'X', 'selling_price' => 1])
            ->assertForbidden();
    }
}
