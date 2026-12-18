<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BranchController;
use App\Http\Controllers\Api\V1\BrandController;
use App\Http\Controllers\Api\V1\CashSessionController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\ContactController;
use App\Http\Controllers\Api\V1\ContactMessageController;
use App\Http\Controllers\Api\V1\CustomerAuthController;
use App\Http\Controllers\Api\V1\CustomerController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\JournalEntryController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\PublicCatalogController;
use App\Http\Controllers\Api\V1\PublicOrderController;
use App\Http\Controllers\Api\V1\PublicQuoteController;
use App\Http\Controllers\Api\V1\QrController;
use App\Http\Controllers\Api\V1\QuoteController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\SaleController;
use App\Http\Controllers\Api\V1\StockController;
use App\Http\Controllers\Api\V1\StockCountController;
use App\Http\Controllers\Api\V1\SupplierController;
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

        // Commandes, devis, contact, compte client (storefront)
        Route::post('orders', [PublicOrderController::class, 'store'])->middleware('throttle:20,1');
        Route::get('orders/{reference}/track', [PublicOrderController::class, 'track'])->middleware('throttle:30,1');
        Route::post('quotes', [PublicQuoteController::class, 'store'])->middleware('throttle:10,1');
        Route::post('contact', [ContactController::class, 'store'])->middleware('throttle:5,1');

        Route::prefix('customer')->group(function () {
            Route::post('register', [CustomerAuthController::class, 'register'])->middleware('throttle:5,1');
            Route::post('login', [CustomerAuthController::class, 'login'])->middleware('throttle:5,1');
            Route::middleware('auth:sanctum')->group(function () {
                Route::post('logout', [CustomerAuthController::class, 'logout']);
                Route::get('me', [CustomerAuthController::class, 'me']);
                Route::get('orders', [CustomerAuthController::class, 'orders']);
                Route::get('orders/{id}', [CustomerAuthController::class, 'order']);
            });
        });
    });

    Route::prefix('auth')->group(function () {
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1');

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me', [AuthController::class, 'me']);
        });
    });

    Route::middleware(['auth:sanctum', 'staff'])->group(function () {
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

        // Commandes en ligne (admin)
        Route::get('orders', [OrderController::class, 'index'])->middleware('permission:orders.manage');
        Route::get('orders/{order}', [OrderController::class, 'show'])->middleware('permission:orders.manage');
        Route::patch('orders/{order}/status', [OrderController::class, 'updateStatus'])->middleware('permission:orders.manage');

        // Devis & messages de contact
        Route::get('quotes', [QuoteController::class, 'index'])->middleware('permission:orders.manage');
        Route::get('quotes/{quote}', [QuoteController::class, 'show'])->middleware('permission:orders.manage');
        Route::patch('quotes/{quote}', [QuoteController::class, 'respond'])->middleware('permission:orders.manage');
        Route::get('contact-messages', [ContactMessageController::class, 'index'])->middleware('permission:orders.manage');
        Route::patch('contact-messages/{contactMessage}/read', [ContactMessageController::class, 'markRead'])->middleware('permission:orders.manage');
        Route::delete('contact-messages/{contactMessage}', [ContactMessageController::class, 'destroy'])->middleware('permission:orders.manage');

        // Clients (CRM)
        Route::get('customers', [CustomerController::class, 'index'])->middleware('permission:customers.manage');
        Route::get('customers/{customer}', [CustomerController::class, 'show'])->middleware('permission:customers.manage');
        Route::patch('customers/{customer}', [CustomerController::class, 'update'])->middleware('permission:customers.manage');

        // Fournisseurs
        Route::get('suppliers', [SupplierController::class, 'index'])->middleware('permission:suppliers.manage');
        Route::post('suppliers', [SupplierController::class, 'store'])->middleware('permission:suppliers.manage');
        Route::get('suppliers/{supplier}', [SupplierController::class, 'show'])->middleware('permission:suppliers.manage');
        Route::patch('suppliers/{supplier}', [SupplierController::class, 'update'])->middleware('permission:suppliers.manage');
        Route::delete('suppliers/{supplier}', [SupplierController::class, 'destroy'])->middleware('permission:suppliers.manage');

        // Comptabilité OHADA
        Route::get('accounts', [JournalEntryController::class, 'accounts'])->middleware('permission:finance.view');
        Route::post('accounts', [JournalEntryController::class, 'storeAccount'])->middleware('permission:finance.manage');
        Route::get('journal-entries', [JournalEntryController::class, 'index'])->middleware('permission:finance.view');
        Route::post('journal-entries', [JournalEntryController::class, 'store'])->middleware('permission:finance.manage');
        Route::get('journal-entries/{journalEntry}', [JournalEntryController::class, 'show'])->middleware('permission:finance.view');
        Route::post('journal-entries/{journalEntry}/post', [JournalEntryController::class, 'post'])->middleware('permission:finance.manage');
        Route::get('trial-balance', [JournalEntryController::class, 'trialBalance'])->middleware('permission:finance.view');

        // Rapports
        Route::get('reports/sales', [ReportController::class, 'sales'])->middleware('permission:reports.view');
        Route::get('reports/top-products', [ReportController::class, 'topProducts'])->middleware('permission:reports.view');
        Route::get('reports/inventory-valuation', [ReportController::class, 'inventoryValuation'])->middleware('permission:reports.view');
        Route::get('reports/low-stock', [ReportController::class, 'lowStock'])->middleware('permission:reports.view');

        // Notifications utilisateur
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::get('notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::patch('notifications/{notification}/read', [NotificationController::class, 'markRead']);
        Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);
    });
});
