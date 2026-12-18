<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            BranchSeeder::class,
            CatalogSeeder::class,
        ]);

        Setting::put('company', [
            'name' => 'CHIMACO HOLDING',
            'currency' => 'XOF',
            'country' => 'TG',
            'city' => 'Lomé',
        ]);

        $headquarters = Branch::query()->where('is_headquarters', true)->first()
            ?? Branch::query()->first();

        $admin = User::query()->updateOrCreate(
            ['email' => 'admin@chimaco.tg'],
            [
                'name' => 'Administrateur CHIMACO',
                'password' => 'password',
                'branch_id' => $headquarters?->id,
                'is_active' => true,
            ]
        );

        $admin->syncRoles(['super_admin']);
    }
}
