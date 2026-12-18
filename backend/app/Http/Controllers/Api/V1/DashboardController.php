<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $scopeToBranch = ! $request->user()->can('branches.manage');

        return response()->json([
            'data' => [
                'users' => User::query()->when($scopeToBranch, fn ($q) => $q->where('branch_id', $request->user()->branch_id))->count(),
                'branches' => Branch::query()->when($scopeToBranch, fn ($q) => $q->whereKey($request->user()->branch_id))->count(),
                'products' => 0,
                'sales' => 0,
            ],
            'message' => 'OK',
        ]);
    }
}
