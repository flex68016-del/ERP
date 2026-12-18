<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StockLevel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    /** Chiffre d'affaires : total, nb ventes, répartition par branche et méthode de paiement. */
    public function sales(Request $request): JsonResponse
    {
        $from = $request->input('from', now()->startOfMonth()->toDateString());
        $to = $request->input('to', now()->toDateString());

        $base = Sale::where('status', 'completed')
            ->whereBetween('sales.created_at', [$from.' 00:00:00', $to.' 23:59:59']);

        $totals = (clone $base)->selectRaw('COUNT(*) as count, COALESCE(SUM(total),0) as total, COALESCE(SUM(discount),0) as discounts')->first();

        $byBranch = (clone $base)
            ->join('branches', 'sales.branch_id', '=', 'branches.id')
            ->groupBy('branches.id', 'branches.name')
            ->selectRaw('branches.name, COUNT(*) as sales_count, SUM(sales.total) as total')
            ->orderByDesc('total')
            ->get();

        $byMethod = Payment::whereHas('sale', fn ($q) => $q->where('status', 'completed')
            ->whereBetween('created_at', [$from.' 00:00:00', $to.' 23:59:59']))
            ->groupBy('method')
            ->selectRaw('method, SUM(amount) as total, COUNT(*) as count')
            ->get();

        return response()->json([
            'data' => [
                'period' => ['from' => $from, 'to' => $to],
                'totals' => $totals,
                'by_branch' => $byBranch,
                'by_payment_method' => $byMethod,
            ],
            'message' => 'OK',
        ]);
    }

    /** Produits les plus vendus sur la période. */
    public function topProducts(Request $request): JsonResponse
    {
        $from = $request->input('from', now()->startOfMonth()->toDateString());
        $to = $request->input('to', now()->toDateString());
        $limit = min((int) $request->input('limit', 10), 50);

        $rows = SaleItem::query()
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->where('sales.status', 'completed')
            ->whereBetween('sales.created_at', [$from.' 00:00:00', $to.' 23:59:59'])
            ->groupBy('products.id', 'products.sku', 'products.name')
            ->selectRaw('products.sku, products.name, SUM(sale_items.quantity) as qty, SUM(sale_items.total) as revenue')
            ->orderByDesc('qty')
            ->limit($limit)
            ->get();

        return response()->json(['data' => $rows, 'message' => 'OK']);
    }

    /** Valorisation du stock : quantité × prix d'achat, par branche et global. */
    public function inventoryValuation(Request $request): JsonResponse
    {
        $rows = StockLevel::query()
            ->join('products', 'stock_levels.product_id', '=', 'products.id')
            ->join('branches', 'stock_levels.branch_id', '=', 'branches.id')
            ->where('stock_levels.quantity', '>', 0)
            ->groupBy('branches.id', 'branches.name')
            ->selectRaw('branches.name as branch, COUNT(DISTINCT stock_levels.product_id) as products_count, SUM(stock_levels.quantity) as total_qty, SUM(stock_levels.quantity * products.purchase_price) as value')
            ->orderBy('branches.name')
            ->get();

        $global = [
            'total_value' => (float) StockLevel::join('products', 'stock_levels.product_id', '=', 'products.id')
                ->where('stock_levels.quantity', '>', 0)
                ->sum(DB::raw('stock_levels.quantity * products.purchase_price')),
        ];

        return response()->json(['data' => ['by_branch' => $rows, 'global' => $global], 'message' => 'OK']);
    }

    /** Alertes stock bas : produits sous le seuil min_stock. */
    public function lowStock(Request $request): JsonResponse
    {
        $rows = StockLevel::query()
            ->join('products', 'stock_levels.product_id', '=', 'products.id')
            ->where('stock_levels.quantity', '<=', 'products.min_stock')
            ->where('products.is_active', true)
            ->with(['product:id,sku,name,min_stock', 'branch:id,name'])
            ->orderBy('stock_levels.quantity')
            ->limit(200)
            ->get()
            ->map(fn ($l) => [
                'product' => $l->product->only(['sku', 'name', 'min_stock']),
                'branch' => $l->branch->only(['name']),
                'quantity' => $l->quantity,
            ]);

        return response()->json(['data' => $rows, 'message' => 'OK']);
    }
}
