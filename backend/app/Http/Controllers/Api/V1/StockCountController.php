<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\StockCount;
use App\Models\StockLevel;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StockCountController extends Controller
{
    public function __construct(private readonly StockService $stock) {}

    public function index(Request $request): JsonResponse
    {
        $counts = StockCount::query()
            ->with(['branch:id,name', 'starter:id,name'])
            ->when($request->filled('branch_id'), fn ($q) => $q->where('branch_id', $request->input('branch_id')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $counts, 'message' => 'OK']);
    }

    /** Démarre un inventaire : snapshot des quantités théoriques de la branche. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => ['required', 'exists:branches,id'],
        ]);

        $count = DB::transaction(function () use ($data, $request) {
            $count = StockCount::create([
                'branch_id' => $data['branch_id'],
                'status' => 'open',
                'started_by' => $request->user()->id,
            ]);

            StockLevel::where('branch_id', $data['branch_id'])
                ->where('quantity', '>', 0)
                ->orderBy('product_id')
                ->each(fn ($level) => $count->items()->create([
                    'product_id' => $level->product_id,
                    'expected_qty' => $level->quantity,
                ]));

            return $count;
        });

        return response()->json([
            'data' => $count->load('items.product:id,sku,name'),
            'message' => 'Inventaire démarré.',
        ], 201);
    }

    public function show(StockCount $stockCount): JsonResponse
    {
        return response()->json([
            'data' => $stockCount->load(['branch', 'starter', 'completer', 'items.product:id,sku,name,unit']),
            'message' => 'OK',
        ]);
    }

    /** Enregistre les quantités comptées (comptage partiel ou total autorisé). */
    public function update(Request $request, StockCount $stockCount): JsonResponse
    {
        $this->ensureOpen($stockCount);

        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.counted_qty' => ['required', 'numeric', 'min:0'],
        ]);

        DB::transaction(function () use ($data, $stockCount) {
            foreach ($data['items'] as $row) {
                $item = $stockCount->items()->where('product_id', $row['product_id'])->first();

                if (! $item) {
                    throw ValidationException::withMessages([
                        'items' => "Le produit {$row['product_id']} ne fait pas partie de cet inventaire.",
                    ]);
                }

                $item->update([
                    'counted_qty' => $row['counted_qty'],
                    'difference' => (float) $row['counted_qty'] - (float) $item->expected_qty,
                ]);
            }
        });

        return response()->json(['data' => $stockCount->fresh('items'), 'message' => 'Comptage enregistré.']);
    }

    /** Clôture : applique les ajustements pour les écarts comptés. */
    public function complete(Request $request, StockCount $stockCount): JsonResponse
    {
        $this->ensureOpen($stockCount);

        $branch = Branch::findOrFail($stockCount->branch_id);

        DB::transaction(function () use ($stockCount, $branch, $request) {
            $stockCount->items()
                ->whereNotNull('difference')
                ->where('difference', '!=', 0)
                ->with('product')
                ->each(function ($item) use ($branch, $stockCount, $request) {
                    $this->stock->adjust(
                        $item->product, $branch, (float) $item->difference,
                        $request->user(),
                        "Ajustement inventaire #{$stockCount->id}",
                    );
                });

            $stockCount->update([
                'status' => 'completed',
                'completed_by' => $request->user()->id,
                'completed_at' => now(),
            ]);
        });

        return response()->json(['data' => $stockCount->fresh('items'), 'message' => 'Inventaire clôturé, écarts ajustés.']);
    }

    public function cancel(Request $request, StockCount $stockCount): JsonResponse
    {
        $this->ensureOpen($stockCount);
        $stockCount->update(['status' => 'cancelled']);

        return response()->json(['data' => $stockCount->fresh(), 'message' => 'Inventaire annulé.']);
    }

    private function ensureOpen(StockCount $count): void
    {
        if ($count->status !== 'open') {
            throw ValidationException::withMessages([
                'status' => "Inventaire « {$count->status} », modification impossible.",
            ]);
        }
    }
}
