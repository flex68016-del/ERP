<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Quote;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class QuoteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $quotes = Quote::query()
            ->with(['customer:id,name,email', 'items.product:id,sku,name'])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $quotes, 'message' => 'OK']);
    }

    public function show(Quote $quote): JsonResponse
    {
        return response()->json([
            'data' => $quote->load(['customer', 'items.product']),
            'message' => 'OK',
        ]);
    }

    /** Répond au devis : prix estimé + statut. */
    public function respond(Request $request, Quote $quote): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['quoted', 'accepted', 'rejected'])],
            'estimated_total' => ['nullable', 'numeric', 'min:0', 'required_if:status,quoted'],
            'admin_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $quote->update([
            'status' => $data['status'],
            'estimated_total' => $data['estimated_total'] ?? null,
            'admin_notes' => $data['admin_notes'] ?? null,
        ]);

        return response()->json(['data' => $quote->fresh('items'), 'message' => 'Devis mis à jour.']);
    }
}
