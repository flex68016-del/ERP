<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    private const PERMISSIONS = [
        'products.view', 'products.manage',
        'inventory.view', 'inventory.manage',
        'sales.create', 'sales.view',
        'finance.view', 'finance.manage',
        'reports.view',
        'users.manage',
        'branches.manage',
        'orders.manage',
        'customers.manage',
        'suppliers.manage',
        'audit.view',
    ];

    private const ROLE_PERMISSIONS = [
        'branch_manager' => [
            'products.view', 'products.manage',
            'inventory.view', 'inventory.manage',
            'sales.create', 'sales.view',
            'finance.view', 'finance.manage',
            'reports.view',
            'orders.manage',
            'customers.manage',
            'suppliers.manage',
        ],
        'accountant' => ['finance.view', 'finance.manage', 'sales.view', 'reports.view', 'suppliers.manage'],
        'secretary' => ['customers.manage', 'orders.manage', 'sales.view'],
        'salesperson' => ['sales.create', 'sales.view', 'products.view', 'customers.manage', 'orders.manage'],
        'warehouse_clerk' => ['inventory.view', 'inventory.manage', 'products.view'],
        'inventory_manager' => ['inventory.view', 'inventory.manage', 'products.view', 'products.manage', 'suppliers.manage', 'reports.view'],
    ];

    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::PERMISSIONS as $name) {
            Permission::findOrCreate($name, 'web');
        }

        $superAdmin = Role::findOrCreate('super_admin', 'web');
        $superAdmin->syncPermissions(Permission::all());

        foreach (self::ROLE_PERMISSIONS as $roleName => $permissions) {
            $role = Role::findOrCreate($roleName, 'web');
            $role->syncPermissions($permissions);
        }
    }
}
