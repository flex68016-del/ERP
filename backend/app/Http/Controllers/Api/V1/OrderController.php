<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    public function index(Request $request): JsonResponse
    {
        $orders = Order::query()
            ->with(['branch:id,name', 'customer:id,name,email', 'items.product:id,sku,name'])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->when($request->filled('branch_id'), fn ($q) => $q->where('branch_id', $request->input('branch_id')))
            ->when($request->filled('search'), fn ($q) => $q->where('reference', 'like', '%'.$request->input('search').'%'))
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $orders, 'message' => 'OK']);
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json([
            'data' => $order->load(['branch', 'customer', 'processor:id,name', 'items.product']),
            'message' => 'OK',
        ]);
    }

    /** Change le statut d'une commande (confirm, process, deliver, cancel...). */
    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(Order::STATUSES)],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $order = $this->orders->transition($order, $data['status'], $request->user(), $data['reason'] ?? null);

        return response()->json(['data' => $order, 'message' => 'Commande mise à jour.']);
    }
}
