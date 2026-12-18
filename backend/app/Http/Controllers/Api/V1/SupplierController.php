<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $suppliers = Supplier::query()
            ->when($request->filled('search'), fn ($q) => $q->where('name', 'like', '%'.$request->input('search').'%'))
            ->when($request->filled('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->withCount('products')
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $suppliers, 'message' => 'OK']);
    }

    public function store(Request $request): JsonResponse
    {
        $supplier = Supplier::create($request->validate([
            'name' => ['required', 'string', 'max:255'],
            'contact_name' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'address' => ['nullable', 'string', 'max:1000'],
            'country' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['boolean'],
        ]));

        return response()->json(['data' => $supplier, 'message' => 'Fournisseur créé.'], 201);
    }

    public function show(Supplier $supplier): JsonResponse
    {
        return response()->json([
            'data' => $supplier->load(['products' => fn ($q) => $q->latest()->limit(50)]),
            'message' => 'OK',
        ]);
    }

    public function update(Request $request, Supplier $supplier): JsonResponse
    {
        $supplier->update($request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'contact_name' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'address' => ['nullable', 'string', 'max:1000'],
            'country' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['boolean'],
        ]));

        return response()->json(['data' => $supplier->fresh(), 'message' => 'Fournisseur mis à jour.']);
    }

    public function destroy(Supplier $supplier): JsonResponse
    {
        abort_if($supplier->products()->exists(), 422, 'Fournisseur lié à des produits : désactivez-le plutôt.');
        $supplier->delete();

        return response()->json(['data' => null, 'message' => 'Fournisseur supprimé.']);
    }
}
