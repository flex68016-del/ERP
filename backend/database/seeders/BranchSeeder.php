<?php

namespace Database\Seeders;

use App\Models\Branch;
use Illuminate\Database\Seeder;

class BranchSeeder extends Seeder
{
    public function run(): void
    {
        $branches = [
            [
                'name' => 'CHIMACO Lomé Centre',
                'code' => 'LOM-CEN',
                'address' => 'Boulevard du 13 Janvier',
                'city' => 'Lomé',
                'is_headquarters' => true,
            ],
            [
                'name' => 'CHIMACO Lomé Port',
                'code' => 'LOM-PORT',
                'address' => 'Zone portuaire',
                'city' => 'Lomé',
                'is_headquarters' => false,
            ],
            [
                'name' => 'CHIMACO Kpalimé',
                'code' => 'KPA',
                'address' => 'Route de Kloto',
                'city' => 'Kpalimé',
                'is_headquarters' => false,
            ],
        ];

        foreach ($branches as $data) {
            Branch::query()->updateOrCreate(['code' => $data['code']], $data);
        }
    }
}
