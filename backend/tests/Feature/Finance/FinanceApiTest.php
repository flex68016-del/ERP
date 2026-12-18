<?php

namespace Tests\Feature\Finance;

use App\Models\Account;
use App\Models\Branch;
use App\Models\JournalEntry;
use App\Models\Product;
use App\Models\StockLevel;
use App\Models\Supplier;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FinanceApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    private function accountant(): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->assignRole('accountant');

        return $user;
    }

    public function test_supplier_crud(): void
    {
        Sanctum::actingAs($this->accountant());

        $id = $this->postJson('/api/v1/suppliers', [
            'name' => 'Fournisseur Lagos SARL',
            'country' => 'Nigeria',
            'email' => 'contact@lagos.tg',
        ])->assertCreated()->json('data.id');

        $this->patchJson("/api/v1/suppliers/{$id}", ['phone' => '+228 90 00 00 00'])->assertOk();
        $this->getJson('/api/v1/suppliers?search=Lagos')->assertOk()
            ->assertJsonPath('data.data.0.name', 'Fournisseur Lagos SARL');
        $this->deleteJson("/api/v1/suppliers/{$id}")->assertOk();
    }

    public function test_journal_entry_must_balance_and_post(): void
    {
        Sanctum::actingAs($this->accountant());

        $cash = Account::create(['code' => '571', 'name' => 'Caisse', 'class' => 5]);
        $sales = Account::create(['code' => '701', 'name' => 'Ventes de marchandises', 'class' => 7]);

        // Déséquilibré → 422
        $this->postJson('/api/v1/journal-entries', [
            'entry_date' => '2026-01-15',
            'description' => 'Test',
            'journal' => 'VE',
            'lines' => [
                ['account_id' => $cash->id, 'debit' => 1000],
                ['account_id' => $sales->id, 'credit' => 500],
            ],
        ])->assertStatus(422);

        // Équilibré → créé puis posté
        $entryId = $this->postJson('/api/v1/journal-entries', [
            'entry_date' => '2026-01-15',
            'description' => 'Vente comptoir',
            'journal' => 'VE',
            'lines' => [
                ['account_id' => $cash->id, 'debit' => 1000],
                ['account_id' => $sales->id, 'credit' => 1000],
            ],
        ])->assertCreated()->json('data.id');

        $this->postJson("/api/v1/journal-entries/{$entryId}/post")->assertOk();

        $balance = $this->getJson('/api/v1/trial-balance?from=2026-01-01&to=2026-01-31')->assertOk()->json('data');
        $this->assertCount(2, $balance);
        $this->assertEquals(1000, (float) $balance[0]['total_debit']);
    }

    public function test_reports_endpoints(): void
    {
        Sanctum::actingAs($this->accountant());
        $branch = Branch::factory()->create();
        $product = Product::factory()->create(['min_stock' => 5, 'purchase_price' => 1000]);
        StockLevel::create(['product_id' => $product->id, 'branch_id' => $branch->id, 'quantity' => 2, 'reserved_quantity' => 0]);

        $this->getJson('/api/v1/reports/low-stock')->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/v1/reports/inventory-valuation')->assertOk()
            ->assertJsonPath('data.global.total_value', 2000);

        $this->getJson('/api/v1/reports/sales')->assertOk()
            ->assertJsonStructure(['data' => ['totals', 'by_branch', 'by_payment_method']]);
    }

    public function test_low_stock_command_notifies_managers(): void
    {
        $manager = User::factory()->create(['is_active' => true]);
        $manager->assignRole('branch_manager');

        $branch = Branch::factory()->create();
        $product = Product::factory()->create(['min_stock' => 5]);
        StockLevel::create(['product_id' => $product->id, 'branch_id' => $branch->id, 'quantity' => 1, 'reserved_quantity' => 0]);

        $this->artisan('stock:check-low')->assertSuccessful();

        $this->assertDatabaseHas('notifications', ['type' => 'App\\Notifications\\LowStockAlert']);
    }
}
