<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\Product;
use App\Models\StockLevel;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StockService
{
    /** Entrée de stock (réception, retour, ajustement positif). */
    public function in(Product $product, Branch $branch, float $quantity, string $type, ?User $user = null, ?Model $reference = null, ?string $reason = null, ?float $unitCost = null): StockMovement
    {
        abort_unless(in_array($type, StockMovement::TYPES_IN, true), 422, "Type de mouvement entrant invalide : {$type}");
        abort_if($quantity <= 0, 422, 'La quantité doit être positive.');

        return DB::transaction(function () use ($product, $branch, $quantity, $type, $user, $reference, $reason, $unitCost) {
            $this->level($product, $branch)->increment('quantity', $quantity);

            return $this->record($product, $branch, $type, $quantity, $user, $reference, $reason, $unitCost);
        });
    }

    /** Sortie de stock (vente, casse, perte, ajustement négatif, transfert sortant). */
    public function out(Product $product, Branch $branch, float $quantity, string $type, ?User $user = null, ?Model $reference = null, ?string $reason = null, ?float $unitCost = null): StockMovement
    {
        abort_unless(in_array($type, StockMovement::TYPES_OUT, true), 422, "Type de mouvement sortant invalide : {$type}");
        abort_if($quantity <= 0, 422, 'La quantité doit être positive.');

        return DB::transaction(function () use ($product, $branch, $quantity, $type, $user, $reference, $reason, $unitCost) {
            $level = $this->level($product, $branch, lock: true);

            if ($level->availableQuantity() < $quantity) {
                throw ValidationException::withMessages([
                    'quantity' => "Stock insuffisant pour « {$product->name} » à la branche {$branch->name} (disponible : {$level->availableQuantity()}).",
                ]);
            }

            $level->decrement('quantity', $quantity);

            return $this->record($product, $branch, $type, $quantity, $user, $reference, $reason, $unitCost);
        });
    }

    /** Ajustement signé : positif = entrée, négatif = sortie. */
    public function adjust(Product $product, Branch $branch, float $difference, ?User $user = null, ?string $reason = null): StockMovement
    {
        abort_if($difference == 0.0, 422, 'Aucun écart à ajuster.');

        if ($difference > 0) {
            return $this->in($product, $branch, $difference, 'adjustment_in', $user, null, $reason);
        }

        return $this->out($product, $branch, abs($difference), 'adjustment_out', $user, null, $reason);
    }

    public function reserve(Product $product, Branch $branch, float $quantity): void
    {
        DB::transaction(function () use ($product, $branch, $quantity) {
            $level = $this->level($product, $branch, lock: true);

            if ($level->availableQuantity() < $quantity) {
                throw ValidationException::withMessages([
                    'quantity' => "Stock disponible insuffisant pour réserver « {$product->name} ».",
                ]);
            }

            $level->increment('reserved_quantity', $quantity);
        });
    }

    public function release(Product $product, Branch $branch, float $quantity): void
    {
        DB::transaction(function () use ($product, $branch, $quantity) {
            $this->level($product, $branch, lock: true)->decrement('reserved_quantity', $quantity);
        });
    }

    /** Quantité totale d'un produit toutes branches confondues. */
    public function totalQuantity(Product $product): float
    {
        return (float) StockLevel::where('product_id', $product->id)->sum('quantity');
    }

    private function level(Product $product, Branch $branch, bool $lock = false): StockLevel
    {
        $query = StockLevel::where('product_id', $product->id)->where('branch_id', $branch->id);
        $level = ($lock ? $query->lockForUpdate() : $query)->first();

        return $level ?? StockLevel::create([
            'product_id' => $product->id,
            'branch_id' => $branch->id,
            'quantity' => 0,
            'reserved_quantity' => 0,
        ]);
    }

    private function record(Product $product, Branch $branch, string $type, float $quantity, ?User $user, ?Model $reference, ?string $reason, ?float $unitCost): StockMovement
    {
        return StockMovement::create([
            'product_id' => $product->id,
            'branch_id' => $branch->id,
            'type' => $type,
            'quantity' => $quantity,
            'unit_cost' => $unitCost,
            'reference_type' => $reference?->getMorphClass(),
            'reference_id' => $reference?->getKey(),
            'reason' => $reason,
            'user_id' => $user?->id,
        ]);
    }
}
