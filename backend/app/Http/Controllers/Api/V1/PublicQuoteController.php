<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Quote;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class PublicQuoteController extends Controller
{
    /** Demande de devis depuis le storefront. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_email' => ['required', 'email', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:50'],
            'message' => ['nullable', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'exists:products,id'],
            'items.*.description' => ['required', 'string', 'max:500'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
        ]);

        $customer = $request->user('sanctum') instanceof Customer ? $request->user('sanctum') : null;

        $quote = Quote::create([
            'reference' => 'DEV-'.Str::upper(Str::random(8)),
            'customer_id' => $customer?->id,
            'customer_name' => $data['customer_name'],
            'customer_email' => $data['customer_email'],
            'customer_phone' => $data['customer_phone'] ?? null,
            'message' => $data['message'] ?? null,
            'status' => 'pending',
        ]);

        foreach ($data['items'] as $item) {
            $quote->items()->create([
                'product_id' => $item['product_id'] ?? null,
                'description' => $item['description'],
                'quantity' => $item['quantity'],
            ]);
        }

        return response()->json([
            'data' => ['reference' => $quote->reference],
            'message' => 'Demande de devis envoyée. Nous vous recontacterons rapidement.',
        ], 201);
    }
}
