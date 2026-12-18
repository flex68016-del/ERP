<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Product;
use App\Models\StockLevel;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StockController extends Controller
{
    public function __construct(private readonly StockService $stock) {}

    /** Niveaux de stock par branche. */
    public function levels(Request $request): JsonResponse
    {
        $levels = StockLevel::query()
            ->with(['product:id,sku,name,selling_price,min_stock,is_active', 'branch:id,name,code'])
            ->when($request->filled('branch_id'), fn ($q) => $q->where('branch_id', $request->input('branch_id')))
            ->when($request->filled('product_id'), fn ($q) => $q->where('product_id', $request->input('product_id')))
            ->when($request->boolean('low_stock'), fn ($q) => $q->whereHas('product', fn ($p) => $p->whereColumn('products.min_stock', '>=', 'stock_levels.quantity')->where('is_active', true)))
            ->orderBy('product_id')
            ->paginate(min((int) $request->input('per_page', 50), 200));

        return response()->json(['data' => $levels, 'message' => 'OK']);
    }

    /** Historique des mouvements de stock. */
    public function movements(Request $request): JsonResponse
    {
        $movements = StockMovement::query()
            ->with(['product:id,sku,name', 'branch:id,name', 'user:id,name'])
            ->when($request->filled('product_id'), fn ($q) => $q->where('product_id', $request->input('product_id')))
            ->when($request->filled('branch_id'), fn ($q) => $q->where('branch_id', $request->input('branch_id')))
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->input('type')))
            ->when($request->filled('from'), fn ($q) => $q->where('created_at', '>=', $request->input('from')))
            ->when($request->filled('to'), fn ($q) => $q->where('created_at', '<=', $request->input('to')))
            ->latest('created_at')
            ->paginate(min((int) $request->input('per_page', 50), 200));

        return response()->json(['data' => $movements, 'message' => 'OK']);
    }

    /** Réception de marchandise. */
    public function receive(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'branch_id' => ['required', 'exists:branches,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $movement = $this->stock->in(
            Product::findOrFail($data['product_id']),
            Branch::findOrFail($data['branch_id']),
            (float) $data['quantity'],
            'in',
            $request->user(),
            null,
            $data['reason'] ?? null,
            isset($data['unit_cost']) ? (float) $data['unit_cost'] : null,
        );

        return response()->json(['data' => $movement, 'message' => 'Entrée de stock enregistrée.'], 201);
    }

    /** Ajustement manuel d'inventaire. */
    public function adjust(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'branch_id' => ['required', 'exists:branches,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'direction' => ['required', Rule::in(['increase', 'decrease'])],
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $product = Product::findOrFail($data['product_id']);
        $branch = Branch::findOrFail($data['branch_id']);
        $qty = (float) $data['quantity'];
        $difference = $data['direction'] === 'increase' ? $qty : -$qty;

        $movement = $this->stock->adjust($product, $branch, $difference, $request->user(), $data['reason']);

        return response()->json(['data' => $movement, 'message' => 'Stock ajusté.']);
    }
}
