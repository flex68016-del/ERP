<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

#[Fillable(['product_id', 'branch_id', 'type', 'quantity', 'unit_cost', 'reference_type', 'reference_id', 'reason', 'user_id', 'created_at'])]
class StockMovement extends Model
{
    public const UPDATED_AT = null;

    public const TYPES_IN = ['in', 'transfer_in', 'sale_return', 'adjustment_in'];

    public const TYPES_OUT = ['out', 'transfer_out', 'sale', 'supplier_return', 'damage', 'loss', 'adjustment_out'];

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** @return BelongsTo<Branch, $this> */
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return MorphTo<Model, $this> */
    public function reference(): MorphTo
    {
        return $this->morphTo();
    }

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:3',
            'unit_cost' => 'decimal:2',
            'created_at' => 'datetime',
        ];
    }
}
