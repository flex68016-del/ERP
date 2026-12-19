<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockLevel;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            'Moteur' => ['Filtres à huile', 'Filtres à air', 'Courroies', 'Pompes à injection', 'Turbo compresseurs'],
            'Freinage' => ['Plaquettes de frein', 'Disques de frein', 'Amortisseurs de frein', 'Maîtres-cylindres'],
            'Suspension & Direction' => ['Amortisseurs', 'Rotules', 'Biellettes', 'Cardans', 'Bras de suspension'],
            'Électricité' => ['Alternateurs', 'Démarreurs', 'Batteries', 'Éclairage', 'Capteurs'],
            'Transmission' => ['Embrayages', 'Boîtes de vitesses', 'Ponts arrière'],
            'Pneumatique & Carrosserie' => ['Pneus', 'Carrosserie', 'Essuie-glaces'],
        ];

        $categoryIds = [];
        foreach ($categories as $parent => $children) {
            $parentModel = Category::query()->firstOrCreate(
                ['slug' => Str::slug($parent)],
                ['name' => $parent, 'is_active' => true]
            );
            $categoryIds[$parent] = $parentModel->id;

            foreach ($children as $child) {
                Category::query()->firstOrCreate(
                    ['slug' => Str::slug($child)],
                    ['name' => $child, 'parent_id' => $parentModel->id, 'is_active' => true]
                );
            }
        }

        $brands = ['Bosch', 'Mahle', 'WABCO', 'ZF', 'Sachs', 'Lemförder', 'Mann-Filter', 'TRW', 'Valeo', 'Denso'];
        $brandIds = [];
        foreach ($brands as $brand) {
            $brandIds[$brand] = Brand::query()->firstOrCreate(
                ['slug' => Str::slug($brand)],
                ['name' => $brand, 'is_active' => true]
            )->id;
        }

        $products = [
            ['name' => 'Filtre à huile moteur HOWO', 'category' => 'Filtres à huile', 'brand' => 'Mahle', 'ref' => 'HC-3801', 'price' => 8500],
            ['name' => 'Filtre à air cabriolet SHACMAN', 'category' => 'Filtres à air', 'brand' => 'Mann-Filter', 'ref' => 'C 35/3', 'price' => 12500],
            ['name' => 'Plaquettes de frein avant ESS', 'category' => 'Plaquettes de frein', 'brand' => 'WABCO', 'ref' => 'P 36 715', 'price' => 48000],
            ['name' => 'Disque de frein 410mm HOWO', 'category' => 'Disques de frein', 'brand' => 'ZF', 'ref' => 'ZFC-410', 'price' => 32000],
            ['name' => 'Amortisseur avant cabriolet', 'category' => 'Amortisseurs', 'brand' => 'Sachs', 'ref' => '313 456', 'price' => 67500],
            ['name' => 'Alternateur 24V 90A', 'category' => 'Alternateurs', 'brand' => 'Bosch', 'ref' => '0 124 655 042', 'price' => 145000],
            ['name' => 'Démarreur 24V HOWO', 'category' => 'Démarreurs', 'brand' => 'Denso', 'ref' => '028000-9440', 'price' => 98000],
            ['name' => 'Courroie distribution 13PK', 'category' => 'Courroies', 'brand' => 'Bosch', 'ref' => '1 987 947 441', 'price' => 22000],
            ['name' => 'Cardan transmission 6x4', 'category' => 'Cardans', 'brand' => 'Lemförder', 'ref' => '17 0046 01', 'price' => 89000],
            ['name' => 'Pneu 12R22.5 traction', 'category' => 'Pneus', 'brand' => 'TRW', 'ref' => 'TR-12225', 'price' => 215000],
        ];

        foreach ($products as $i => $p) {
            $category = Category::query()->where('name', $p['category'])->first();
            $sku = 'CHM-'.str_pad((string) ($i + 1), 5, '0', STR_PAD_LEFT);

            $product = Product::query()->updateOrCreate(
                ['sku' => $sku],
                [
                    'name' => $p['name'],
                    'slug' => Str::slug($p['name']).'-'.$sku,
                    'category_id' => $category?->id,
                    'brand_id' => $brandIds[$p['brand']] ?? null,
                    'manufacturer_reference' => $p['ref'],
                    'purchase_price' => round($p['price'] * 0.65, 2),
                    'selling_price' => $p['price'],
                    'min_stock' => 2,
                    'status' => 'active',
                    'is_active' => true,
                ]
            );

            if ($product->wasRecentlyCreated) {
                $product->vehicleCompatibilities()->createMany([
                    ['brand' => 'HOWO', 'model' => 'T7H', 'engine_type' => 'WD615', 'year_from' => 2015, 'year_to' => null],
                    ['brand' => 'SHACMAN', 'model' => 'F3000', 'engine_type' => null, 'year_from' => null, 'year_to' => null],
                ]);
            }

            // Stock de démonstration : sans stock_levels le catalogue
            // public affiche tous les produits en rupture.
            $quantities = [12 + ($i % 4) * 4, 4 + ($i % 3) * 3, $i % 2 === 0 ? 0 : 2];
            foreach (Branch::query()->orderBy('id')->get() as $branchIndex => $branch) {
                StockLevel::query()->firstOrCreate(
                    ['product_id' => $product->id, 'branch_id' => $branch->id],
                    ['quantity' => $quantities[$branchIndex % count($quantities)] ?? 0]
                );
            }
        }
    }
}
