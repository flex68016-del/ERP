<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class CustomerAuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:customers,email'],
            'phone' => ['nullable', 'string', 'max:50'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'address' => ['nullable', 'string', 'max:1000'],
        ]);

        $customer = Customer::create($data);
        $token = $customer->createToken('customer')->plainTextToken;

        return response()->json([
            'data' => ['customer' => $customer, 'token' => $token],
            'message' => 'Compte client créé.',
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $customer = Customer::where('email', $data['email'])->first();

        if (! $customer || ! $customer->is_active || ! Hash::check($data['password'], $customer->password)) {
            throw ValidationException::withMessages(['email' => 'Identifiants invalides.']);
        }

        return response()->json([
            'data' => [
                'customer' => $customer,
                'token' => $customer->createToken('customer')->plainTextToken,
            ],
            'message' => 'Connexion réussie.',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['data' => null, 'message' => 'Déconnecté.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user(), 'message' => 'OK']);
    }

    public function orders(Request $request): JsonResponse
    {
        $orders = $request->user()->orders()
            ->with(['items.product:id,name,sku', 'branch:id,name'])
            ->latest()
            ->paginate(20);

        return response()->json(['data' => $orders, 'message' => 'OK']);
    }

    public function order(Request $request, int $id): JsonResponse
    {
        $order = $request->user()->orders()
            ->with(['items.product:id,name,sku', 'branch:id,name,code,address,city,phone,email'])
            ->findOrFail($id);

        return response()->json(['data' => $order, 'message' => 'OK']);
    }
}
