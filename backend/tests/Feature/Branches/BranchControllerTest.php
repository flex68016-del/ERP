<?php

namespace Tests\Feature\Branches;

use App\Models\Branch;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BranchControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    public function test_super_admin_can_create_branch(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('super_admin');

        Sanctum::actingAs($admin);

        $this->postJson('/api/v1/branches', [
            'name' => 'CHIMACO Test',
            'code' => 'TST',
            'city' => 'Lomé',
        ])->assertCreated()
            ->assertJsonPath('data.code', 'TST');
    }

    public function test_user_without_permission_cannot_create_branch(): void
    {
        $user = User::factory()->create();
        $user->assignRole('salesperson');

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/branches', [
            'name' => 'CHIMACO Test',
            'code' => 'TST',
        ])->assertForbidden();
    }

    public function test_non_admin_only_sees_own_branch(): void
    {
        $own = Branch::factory()->create(['code' => 'OWN']);
        Branch::factory()->create(['code' => 'OTHER']);

        $manager = User::factory()->create(['branch_id' => $own->id]);
        $manager->assignRole('branch_manager');

        Sanctum::actingAs($manager);

        $response = $this->getJson('/api/v1/branches')->assertOk();

        $response->assertJsonCount(1, 'data');
        $this->assertSame($own->id, $response->json('data.0.id'));
    }

    public function test_super_admin_sees_all_branches(): void
    {
        Branch::factory()->count(3)->create();

        $admin = User::factory()->create();
        $admin->assignRole('super_admin');

        Sanctum::actingAs($admin);

        $this->getJson('/api/v1/branches')
            ->assertOk()
            ->assertJsonCount(3, 'data');
    }

    public function test_branch_endpoints_require_authentication(): void
    {
        $this->getJson('/api/v1/branches')->assertUnauthorized();
    }
}
