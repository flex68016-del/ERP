<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PublicOrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    /** Passage de commande invité ou client connecté. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => ['nullable', 'exists:branches,id'],
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_email' => ['required', 'email', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:50'],
            'delivery_method' => ['nullable', Rule::in(['pickup', 'delivery'])],
            'delivery_address' => ['nullable', 'string', 'max:1000', 'required_if:delivery_method,delivery'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
        ]);

        // Client connecté éventuel (token customer)
        $customer = $request->user('sanctum') instanceof Customer ? $request->user('sanctum') : null;

        $order = $this->orders->place($data, $customer);

        return response()->json([
            'data' => [
                'reference' => $order->reference,
                'status' => $order->status,
                'total' => $order->total,
                'branch' => $order->branch?->name,
            ],
            'message' => 'Commande enregistrée. Vous serez notifié de sa confirmation.',
        ], 201);
    }

    /** Suivi de commande public (référence + email). */
    public function track(Request $request, string $reference): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email']]);

        $order = Order::where('reference', $reference)
            ->where('customer_email', $data['email'])
            ->with(['items.product:id,name,sku', 'branch:id,name'])
            ->firstOrFail();

        return response()->json(['data' => $order, 'message' => 'OK']);
    }
}
