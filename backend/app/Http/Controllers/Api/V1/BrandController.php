<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreBrandRequest;
use App\Models\Brand;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BrandController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Brand::class);

        $brands = Brand::query()
            ->when($request->boolean('active_only', true), fn ($q) => $q->where('is_active', true))
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $brands, 'message' => 'OK']);
    }

    public function store(StoreBrandRequest $request): JsonResponse
    {
        $brand = Brand::query()->create($request->validated());

        return response()->json(['data' => $brand, 'message' => 'Marque créée.'], 201);
    }

    public function show(Brand $brand): JsonResponse
    {
        $this->authorize('view', $brand);

        return response()->json(['data' => $brand, 'message' => 'OK']);
    }

    public function update(StoreBrandRequest $request, Brand $brand): JsonResponse
    {
        $brand->update($request->validated());

        return response()->json(['data' => $brand->fresh(), 'message' => 'Marque mise à jour.']);
    }

    public function destroy(Brand $brand): JsonResponse
    {
        $this->authorize('delete', $brand);
        $brand->delete();

        return response()->json(['data' => null, 'message' => 'Marque supprimée.']);
    }
}
