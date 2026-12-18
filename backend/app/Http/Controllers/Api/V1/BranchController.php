<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreBranchRequest;
use App\Http\Requests\Api\V1\UpdateBranchRequest;
use App\Models\Branch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Branch::class);

        $query = Branch::query()->orderBy('name');

        if (! $request->user()->can('branches.manage')) {
            $query->whereKey($request->user()->branch_id);
        }

        return response()->json([
            'data' => $query->get(),
            'message' => 'OK',
        ]);
    }

    public function store(StoreBranchRequest $request): JsonResponse
    {
        $branch = Branch::query()->create($request->validated());

        return response()->json([
            'data' => $branch,
            'message' => 'Agence créée.',
        ], 201);
    }

    public function show(Branch $branch): JsonResponse
    {
        $this->authorize('view', $branch);

        return response()->json([
            'data' => $branch,
            'message' => 'OK',
        ]);
    }

    public function update(UpdateBranchRequest $request, Branch $branch): JsonResponse
    {
        $this->authorize('update', $branch);

        $branch->update($request->validated());

        return response()->json([
            'data' => $branch->fresh(),
            'message' => 'Agence mise à jour.',
        ]);
    }

    public function destroy(Branch $branch): JsonResponse
    {
        $this->authorize('delete', $branch);

        $branch->delete();

        return response()->json([
            'data' => null,
            'message' => 'Agence supprimée.',
        ]);
    }
}
