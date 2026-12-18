<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreUserRequest;
use App\Http\Requests\Api\V1\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', User::class);

        $query = User::query()->with('branch')->orderBy('name');

        if (! $request->user()->can('branches.manage')) {
            $query->where('branch_id', $request->user()->branch_id);
        }

        return response()->json([
            'data' => $query->get(),
            'message' => 'OK',
        ]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $data = $request->validated();
        unset($data['role']);

        $user = User::query()->create($data);

        if ($role = $request->validated('role')) {
            $user->assignRole($role);
        }

        return response()->json([
            'data' => $user->load(['branch', 'roles']),
            'message' => 'Utilisateur créé.',
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        $this->authorize('view', $user);

        return response()->json([
            'data' => $user->load(['branch', 'roles', 'permissions']),
            'message' => 'OK',
        ]);
    }

    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $this->authorize('update', $user);

        $data = $request->validated();
        unset($data['role']);
        $user->update($data);

        if ($request->has('role')) {
            $role = $request->validated('role');
            $role ? $user->syncRoles([$role]) : $user->syncRoles([]);
        }

        return response()->json([
            'data' => $user->fresh()->load(['branch', 'roles']),
            'message' => 'Utilisateur mis à jour.',
        ]);
    }

    public function destroy(User $user): JsonResponse
    {
        $this->authorize('delete', $user);

        $user->delete();

        return response()->json([
            'data' => null,
            'message' => 'Utilisateur supprimé.',
        ]);
    }
}
