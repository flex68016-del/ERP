<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BranchController;
use App\Http\Controllers\Api\V1\BrandController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\PublicCatalogController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // --- Endpoints publics (storefront, pas d'auth) ---
    Route::prefix('public')->middleware('throttle:120,1')->group(function () {
        Route::get('products', [PublicCatalogController::class, 'products']);
        Route::get('products/{slug}', [PublicCatalogController::class, 'product']);
        Route::get('categories', [PublicCatalogController::class, 'categories']);
        Route::get('brands', [PublicCatalogController::class, 'brands']);
        Route::get('branches', [PublicCatalogController::class, 'branches']);
    });

    Route::prefix('auth')->group(function () {
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1');

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
        });
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('dashboard', [DashboardController::class, 'index']);

        Route::apiResource('branches', BranchController::class)->only(['index', 'show']);
        Route::apiResource('branches', BranchController::class)->only(['store', 'update', 'destroy'])
            ->middleware('permission:branches.manage');

        Route::apiResource('users', UserController::class)
            ->middleware('permission:users.manage');

        Route::get('categories', [CategoryController::class, 'index']);
        Route::apiResource('categories', CategoryController::class)->only(['store', 'show', 'update', 'destroy'])
            ->middleware('permission:products.manage');

        Route::get('brands', [BrandController::class, 'index']);
        Route::apiResource('brands', BrandController::class)->only(['store', 'show', 'update', 'destroy'])
            ->middleware('permission:products.manage');

        Route::get('products', [ProductController::class, 'index']);
        Route::apiResource('products', ProductController::class)->only(['store', 'show', 'update', 'destroy'])
            ->middleware('permission:products.manage');
    });
});
