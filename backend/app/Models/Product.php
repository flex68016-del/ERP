<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'sku', 'name', 'slug', 'category_id', 'brand_id', 'supplier_id', 'manufacturer_reference',
    'description', 'technical_specs', 'purchase_price', 'selling_price',
    'promo_price', 'min_stock', 'status', 'is_active',
])]
class Product extends Model
{
    use Auditable, HasFactory;

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** @return BelongsTo<Brand, $this> */
    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    /** @return BelongsTo<Supplier, $this> */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    /** @return HasMany<ProductImage, $this> */
    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('sort_order');
    }

    /** @return HasMany<StockLevel, $this> */
    public function stockLevels(): HasMany
    {
        return $this->hasMany(StockLevel::class);
    }

    /** @return HasMany<VehicleCompatibility, $this> */
    public function vehicleCompatibilities(): HasMany
    {
        return $this->hasMany(VehicleCompatibility::class);
    }

    public function effectivePrice(): float
    {
        $price = (float) $this->selling_price;
        if ($this->promo_price !== null && (float) $this->promo_price > 0) {
            $price = min($price, (float) $this->promo_price);
        }

        return $price;
    }

    protected function casts(): array
    {
        return [
            'technical_specs' => 'array',
            'purchase_price' => 'decimal:2',
            'selling_price' => 'decimal:2',
            'promo_price' => 'decimal:2',
            'min_stock' => 'decimal:3',
            'is_active' => 'boolean',
        ];
    }
}
