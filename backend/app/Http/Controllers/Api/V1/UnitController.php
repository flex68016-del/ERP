<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductUnit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class UnitController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $units = ProductUnit::query()
            ->with(['product:id,sku,name', 'branch:id,name'])
            ->when($request->filled('product_id'), fn ($q) => $q->where('product_id', $request->input('product_id')))
            ->when($request->filled('branch_id'), fn ($q) => $q->where('branch_id', $request->input('branch_id')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->when($request->filled('search'), fn ($q) => $q->where('serial', 'like', '%'.$request->input('search').'%'))
            ->latest()
            ->paginate(min((int) $request->input('per_page', 50), 200));

        return response()->json(['data' => $units, 'message' => 'OK']);
    }

    /** Génère N unités sérialisées pour un produit. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:500'],
        ]);

        $product = Product::findOrFail($data['product_id']);

        $units = DB::transaction(function () use ($data, $product) {
            $created = collect();
            for ($i = 0; $i < $data['quantity']; $i++) {
                $created->push(ProductUnit::create([
                    'product_id' => $product->id,
                    'branch_id' => $data['branch_id'] ?? null,
                    'serial' => $this->nextSerial($product->id),
                    'status' => 'in_stock',
                ]));
            }

            return $created;
        });

        return response()->json(['data' => $units, 'message' => count($units).' unité(s) générée(s).'], 201);
    }

    public function show(ProductUnit $unit): JsonResponse
    {
        return response()->json([
            'data' => $unit->load(['product', 'branch']),
            'message' => 'OK',
        ]);
    }

    private function nextSerial(int $productId): string
    {
        do {
            $serial = 'CHM-'.str_pad((string) $productId, 5, '0', STR_PAD_LEFT).'-'.Str::upper(Str::random(6));
        } while (ProductUnit::where('serial', $serial)->exists());

        return $serial;
    }
}
