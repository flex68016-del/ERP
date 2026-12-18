<?php

namespace App\Console\Commands;

use App\Models\StockLevel;
use App\Models\User;
use App\Notifications\LowStockAlert;
use Illuminate\Console\Command;

class CheckLowStock extends Command
{
    protected $signature = 'stock:check-low';

    protected $description = 'Alerte les gestionnaires des produits sous le seuil de stock minimum';

    public function handle(): int
    {
        $low = StockLevel::query()
            ->join('products', 'stock_levels.product_id', '=', 'products.id')
            ->join('branches', 'stock_levels.branch_id', '=', 'branches.id')
            ->where('stock_levels.quantity', '<=', 'products.min_stock')
            ->where('products.is_active', true)
            ->select('stock_levels.*', 'products.name as product_name', 'products.sku', 'products.min_stock', 'branches.name as branch_name')
            ->get()
            ->map(fn ($l) => [
                'product' => $l->product_name.' ('.$l->sku.')',
                'branch' => $l->branch_name,
                'quantity' => (float) $l->quantity,
                'min_stock' => (float) $l->min_stock,
            ])
            ->all();

        if ($low === []) {
            $this->info('Aucun produit sous le seuil.');

            return self::SUCCESS;
        }

        $targets = User::permission('inventory.manage')->where('is_active', true)->get();
        foreach ($targets as $user) {
            $user->notify(new LowStockAlert($low));
        }

        $this->info(count($low).' produit(s) en alerte, '.count($targets).' utilisateur(s) notifié(s).');

        return self::SUCCESS;
    }
}
