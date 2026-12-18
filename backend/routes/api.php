<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BranchController;
use App\Http\Controllers\Api\V1\BrandController;
use App\Http\Controllers\Api\V1\CashSessionController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\PublicCatalogController;
use App\Http\Controllers\Api\V1\QrController;
use App\Http\Controllers\Api\V1\SaleController;
use App\Http\Controllers\Api\V1\StockController;
use App\Http\Controllers\Api\V1\StockCountController;
use App\Http\Controllers\Api\V1\TransferController;
use App\Http\Controllers\Api\V1\UnitController;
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

        // Inventaire
        Route::get('stock/levels', [StockController::class, 'levels'])->middleware('permission:inventory.view');
        Route::get('stock/movements', [StockController::class, 'movements'])->middleware('permission:inventory.view');
        Route::post('stock/receive', [StockController::class, 'receive'])->middleware('permission:inventory.manage');
        Route::post('stock/adjust', [StockController::class, 'adjust'])->middleware('permission:inventory.manage');

        // Transferts inter-agences
        Route::apiResource('transfers', TransferController::class)->only(['index', 'show'])
            ->middleware('permission:inventory.view');
        Route::post('transfers', [TransferController::class, 'store'])->middleware('permission:inventory.manage');
        Route::post('transfers/{transfer}/approve', [TransferController::class, 'approve'])->middleware('permission:inventory.manage');
        Route::post('transfers/{transfer}/ship', [TransferController::class, 'ship'])->middleware('permission:inventory.manage');
        Route::post('transfers/{transfer}/complete', [TransferController::class, 'complete'])->middleware('permission:inventory.manage');
        Route::post('transfers/{transfer}/cancel', [TransferController::class, 'cancel'])->middleware('permission:inventory.manage');

        // Inventaires physiques
        Route::get('stock-counts', [StockCountController::class, 'index'])->middleware('permission:inventory.view');
        Route::post('stock-counts', [StockCountController::class, 'store'])->middleware('permission:inventory.manage');
        Route::get('stock-counts/{stockCount}', [StockCountController::class, 'show'])->middleware('permission:inventory.view');
        Route::patch('stock-counts/{stockCount}', [StockCountController::class, 'update'])->middleware('permission:inventory.manage');
        Route::post('stock-counts/{stockCount}/complete', [StockCountController::class, 'complete'])->middleware('permission:inventory.manage');
        Route::post('stock-counts/{stockCount}/cancel', [StockCountController::class, 'cancel'])->middleware('permission:inventory.manage');

        // Unités sérialisées & QR codes
        Route::get('units', [UnitController::class, 'index'])->middleware('permission:inventory.view');
        Route::post('units', [UnitController::class, 'store'])->middleware('permission:inventory.manage');
        Route::get('units/{unit}', [UnitController::class, 'show'])->middleware('permission:inventory.view');
        Route::get('qr.svg', [QrController::class, 'svg'])->middleware('permission:inventory.view');
        Route::get('qr/lookup', [QrController::class, 'lookup'])->middleware('permission:inventory.view');

        // POS — ventes & caisse
        Route::get('sales', [SaleController::class, 'index'])->middleware('permission:sales.view');
        Route::post('sales', [SaleController::class, 'store'])->middleware('permission:sales.create');
        Route::get('sales/{sale}', [SaleController::class, 'show'])->middleware('permission:sales.view');
        Route::post('sales/{sale}/cancel', [SaleController::class, 'cancel'])->middleware('permission:sales.create');

        Route::get('cash-sessions', [CashSessionController::class, 'index'])->middleware('permission:finance.view');
        Route::get('cash-sessions/current', [CashSessionController::class, 'current'])->middleware('permission:sales.create');
        Route::post('cash-sessions', [CashSessionController::class, 'open'])->middleware('permission:sales.create');
        Route::post('cash-sessions/{cashSession}/close', [CashSessionController::class, 'close'])->middleware('permission:sales.create');
    });
});
