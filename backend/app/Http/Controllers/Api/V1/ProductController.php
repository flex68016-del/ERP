<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ProductRequest;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Product::class);

        $products = $this->filteredQuery($request)
            ->with(['category:id,name,slug', 'brand:id,name,slug', 'images', 'vehicleCompatibilities'])
            ->orderBy('name')
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $products, 'message' => 'OK']);
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $product = DB::transaction(function () use ($request) {
            $data = $request->safe()->except(['vehicle_compatibilities', 'images']);
            $product = Product::query()->create($data);
            $this->syncRelations($product, $request->validated('vehicle_compatibilities', []), $request->validated('images', []));

            return $product;
        });

        return response()->json([
            'data' => $product->load(['category', 'brand', 'images', 'vehicleCompatibilities']),
            'message' => 'Produit créé.',
        ], 201);
    }

    public function show(Product $product): JsonResponse
    {
        $this->authorize('view', $product);

        return response()->json([
            'data' => $product->load(['category', 'brand', 'images', 'vehicleCompatibilities']),
            'message' => 'OK',
        ]);
    }

    public function update(ProductRequest $request, Product $product): JsonResponse
    {
        DB::transaction(function () use ($request, $product) {
            $product->update($request->safe()->except(['vehicle_compatibilities', 'images']));

            if ($request->has('vehicle_compatibilities')) {
                $product->vehicleCompatibilities()->delete();
                $this->syncRelations($product, $request->validated('vehicle_compatibilities', []), $request->validated('images', []));
            } elseif ($request->has('images')) {
                $this->syncRelations($product, [], $request->validated('images', []));
            }
        });

        return response()->json([
            'data' => $product->fresh(['category', 'brand', 'images', 'vehicleCompatibilities']),
            'message' => 'Produit mis à jour.',
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $this->authorize('delete', $product);
        $product->delete();

        return response()->json(['data' => null, 'message' => 'Produit supprimé.']);
    }

    /** Filtres partagés entre l'admin et le catalogue public. */
    private function filteredQuery(Request $request)
    {
        return Product::query()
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
            ->when($request->filled('category'), function ($q) use ($request) {
                $q->whereHas('category', fn ($c) => $c->where('slug', $request->input('category')));
            })
            ->when($request->filled('brand'), function ($q) use ($request) {
                $q->whereHas('brand', fn ($b) => $b->where('slug', $request->input('brand')));
            })
            ->when($request->filled('vehicle_brand') || $request->filled('vehicle_model'), function ($q) use ($request) {
                $q->whereHas('vehicleCompatibilities', function ($v) use ($request) {
                    $v->when($request->filled('vehicle_brand'), fn ($w) => $w->whereRaw('LOWER(brand) LIKE ?', ['%'.mb_strtolower((string) $request->input('vehicle_brand')).'%']))
                        ->when($request->filled('vehicle_model'), fn ($w) => $w->whereRaw('LOWER(model) LIKE ?', ['%'.mb_strtolower((string) $request->input('vehicle_model')).'%']));
                });
            })
            ->when($request->filled('min_price'), fn ($q) => $q->where('selling_price', '>=', $request->input('min_price')))
            ->when($request->filled('max_price'), fn ($q) => $q->where('selling_price', '<=', $request->input('max_price')))
            ->when($request->boolean('active_only', true), fn ($q) => $q->where('is_active', true)->where('status', 'active'));
    }

    /** @param array<int, array<string, mixed>> $compatibilities @param array<int, array<string, mixed>> $images */
    private function syncRelations(Product $product, array $compatibilities, array $images): void
    {
        if ($compatibilities !== []) {
            $product->vehicleCompatibilities()->createMany($compatibilities);
        }

        if ($images !== []) {
            $product->images()->delete();
            foreach ($images as $i => $image) {
                $product->images()->create([
                    'path' => $image['path'],
                    'alt' => $image['alt'] ?? null,
                    'sort_order' => $image['sort_order'] ?? $i,
                ]);
            }
        }
    }
}
