<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customers = Customer::query()
            ->when($request->filled('search'), fn ($q) => $q->where(function ($w) use ($request) {
                $term = '%'.mb_strtolower((string) $request->input('search')).'%';
                $w->whereRaw('LOWER(name) LIKE ?', [$term])
                  ->orWhereRaw('LOWER(email) LIKE ?', [$term])
                  ->orWhereRaw('LOWER(phone) LIKE ?', [$term]);
            }))
            ->withCount('orders')
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $customers, 'message' => 'OK']);
    }

    public function show(Customer $customer): JsonResponse
    {
        return response()->json([
            'data' => $customer->load(['orders' => fn ($q) => $q->latest()->limit(20), 'orders.items.product:id,name']),
            'message' => 'OK',
        ]);
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'address' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $customer->update($data);

        return response()->json(['data' => $customer->fresh(), 'message' => 'Client mis à jour.']);
    }
}
