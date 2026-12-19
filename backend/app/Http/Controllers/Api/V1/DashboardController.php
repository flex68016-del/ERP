<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Order;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockLevel;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $scopeToBranch = ! $request->user()->can('branches.manage');
        $branchId = $request->integer('branch_id') ?: (int) $request->header('X-Branch-Id') ?: null;
        if (! $branchId && $scopeToBranch) {
            $branchId = $request->user()->branch_id;
        }

        $today = now()->toDateString();
        $salesQuery = Sale::query()
            ->where('status', 'completed')
            ->when($branchId, fn ($q) => $q->where('branch_id', $branchId));

        $salesToday = (clone $salesQuery)->whereDate('created_at', $today);

        $lowStockQuery = StockLevel::query()
            ->join('products', 'products.id', '=', 'stock_levels.product_id')
            ->where('products.is_active', true)
            ->where('products.status', 'active')
            ->when($branchId, fn ($q) => $q->where('stock_levels.branch_id', $branchId))
            ->select('stock_levels.product_id', 'products.name', 'products.min_stock')
            ->groupBy('stock_levels.product_id', 'products.name', 'products.min_stock')
            ->havingRaw('SUM(stock_levels.quantity - stock_levels.reserved_quantity) <= MAX(products.min_stock)');

        $lowStockCount = (clone $lowStockQuery)->count();

        $lowStock = (clone $lowStockQuery)
            ->select('products.name', DB::raw('SUM(stock_levels.quantity - stock_levels.reserved_quantity) as available'))
            ->limit(10)
            ->get();

        $pendingOrders = Order::query()
            ->where('status', 'pending')
            ->when($branchId, fn ($q) => $q->where('branch_id', $branchId))
            ->count();

        $chart = Sale::query()
            ->where('status', 'completed')
            ->where('created_at', '>=', now()->subDays(6)->startOfDay())
            ->when($branchId, fn ($q) => $q->where('branch_id', $branchId))
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('SUM(total) as total'))
            ->groupBy('date')
            ->orderBy('date')
            ->get()
            ->map(fn ($r) => ['date' => $r->date, 'total' => (float) $r->total]);

        $alerts = $lowStock->map(fn ($p) => [
            'id' => crc32($p->name),
            'type' => 'low_stock',
            'message' => "Stock bas : {$p->name} (".rtrim(rtrim(number_format((float) $p->available, 3, ',', ' '), '0'), ',').' restant'.(((float) $p->available) > 1 ? 's' : '').')',
            'created_at' => null,
        ])->values();

        if ($pendingOrders > 0) {
            $alerts->push([
                'id' => 'orders-pending',
                'type' => 'pending_orders',
                'message' => "{$pendingOrders} commande(s) en ligne en attente de traitement.",
                'created_at' => null,
            ]);
        }

        return response()->json([
            'data' => [
                'users' => User::query()->when($scopeToBranch, fn ($q) => $q->where('branch_id', $request->user()->branch_id))->count(),
                'branches' => Branch::query()->when($scopeToBranch, fn ($q) => $q->whereKey($request->user()->branch_id))->count(),
                'products' => Product::query()->where('is_active', true)->where('status', 'active')->count(),
                'sales' => (clone $salesQuery)->count(),
                'sales_today' => (float) (clone $salesToday)->sum('total'),
                'sales_today_count' => (clone $salesToday)->count(),
                'low_stock_count' => $lowStockCount,
                'pending_orders_count' => $pendingOrders,
                'cash_balance' => $this->cashBalance($branchId),
                'sales_chart' => $chart,
                'alerts' => $alerts,
            ],
            'message' => 'OK',
        ]);
    }

    private function cashBalance(?int $branchId): float
    {
        $sessions = DB::table('cash_sessions')
            ->where('status', 'open')
            ->when($branchId, fn ($q) => $q->where('branch_id', $branchId))
            ->get(['id', 'opening_amount']);

        if ($sessions->isEmpty()) {
            return 0.0;
        }

        $ids = $sessions->pluck('id');
        $cashIn = DB::table('payments')
            ->whereIn('cash_session_id', $ids)
            ->where('method', 'cash')
            ->sum('amount');

        return (float) $sessions->sum('opening_amount') + (float) $cashIn;
    }
}
