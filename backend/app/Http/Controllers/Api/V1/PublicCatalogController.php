<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCatalogController extends Controller
{
    public function products(Request $request): JsonResponse
    {
        $products = $this->productQuery($request)
            ->with(['category:id,name,slug', 'brand:id,name,slug', 'images', 'vehicleCompatibilities', 'stockLevels.branch:id,name,code,address,city,phone,email'])
            ->orderBy('name')
            ->paginate(min((int) $request->input('per_page', 24), 60));

        return response()->json(['data' => $products, 'message' => 'OK']);
    }

    public function product(string $slug): JsonResponse
    {
        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->where('status', 'active')
            ->with(['category:id,name,slug', 'brand:id,name,slug', 'images', 'vehicleCompatibilities', 'stockLevels.branch:id,name,code,address,city,phone,email'])
            ->firstOrFail();

        return response()->json(['data' => $product, 'message' => 'OK']);
    }

    public function categories(): JsonResponse
    {
        $categories = Category::query()
            ->where('is_active', true)
            ->with(['children' => fn ($q) => $q->where('is_active', true)])
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'parent_id']);

        return response()->json(['data' => $categories, 'message' => 'OK']);
    }

    public function brands(): JsonResponse
    {
        $brands = Brand::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'slug', 'country']);

        return response()->json(['data' => $brands, 'message' => 'OK']);
    }

    public function branches(): JsonResponse
    {
        $branches = Branch::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'address', 'city', 'phone', 'email', 'is_headquarters']);

        return response()->json(['data' => $branches, 'message' => 'OK']);
    }

    private function productQuery(Request $request)
    {
        return Product::query()
            ->where('is_active', true)
            ->where('status', 'active')
            ->when($request->filled('search'), function ($q) use ($request) {
                $term = '%'.mb_strtolower((string) $request->input('search')).'%';
                $q->where(function ($w) use ($term) {
                    foreach (['name', 'sku', 'manufacturer_reference', 'description'] as $col) {
                        $w->orWhereRaw("LOWER({$col}) LIKE ?", [$term]);
                    }
                });
            })
            ->when($request->filled('category_id'), fn ($q) => $q->where('category_id', $request->input('category_id')))
            ->when($request->filled('brand_id'), fn ($q) => $q->where('brand_id', $request->input('brand_id')))
            ->when($request->filled('category'), fn ($q) => $q->whereHas('category', fn ($c) => $c->where('slug', $request->input('category'))))
            ->when($request->filled('brand'), fn ($q) => $q->whereHas('brand', fn ($b) => $b->where('slug', $request->input('brand'))))
            ->when($request->filled('vehicle_brand') || $request->filled('vehicle_model'), function ($q) use ($request) {
                $q->whereHas('vehicleCompatibilities', function ($v) use ($request) {
                    $v->when($request->filled('vehicle_brand'), fn ($w) => $w->whereRaw('LOWER(brand) LIKE ?', ['%'.mb_strtolower((string) $request->input('vehicle_brand')).'%']))
                        ->when($request->filled('vehicle_model'), fn ($w) => $w->whereRaw('LOWER(model) LIKE ?', ['%'.mb_strtolower((string) $request->input('vehicle_model')).'%']));
                });
            })
            ->when($request->filled('min_price'), fn ($q) => $q->where('selling_price', '>=', $request->input('min_price')))
            ->when($request->filled('max_price'), fn ($q) => $q->where('selling_price', '<=', $request->input('max_price')));
    }
}
