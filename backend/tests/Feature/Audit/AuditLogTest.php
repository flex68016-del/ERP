<?php

namespace Tests\Feature\Audit;

use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    public function test_branch_creation_writes_an_audit_log(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('super_admin');

        Sanctum::actingAs($admin);

        $this->postJson('/api/v1/branches', [
            'name' => 'CHIMACO Audit',
            'code' => 'AUD',
        ])->assertCreated();

        $log = AuditLog::query()->latest('id')->first();

        $this->assertNotNull($log);
        $this->assertSame('created', $log->action);
        $this->assertSame(Branch::class, $log->auditable_type);
        $this->assertSame($admin->id, $log->user_id);
        $this->assertSame('AUD', $log->new_values['code'] ?? null);
    }

    public function test_audit_logs_do_not_expose_sensitive_attributes(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);

        $log = AuditLog::query()->where('auditable_type', User::class)->latest('id')->first();

        $this->assertNotNull($log);
        $this->assertArrayNotHasKey('password', $log->new_values ?? []);
        $this->assertArrayNotHasKey('remember_token', $log->new_values ?? []);
    }
}
