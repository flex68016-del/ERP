<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Product;
use App\Models\StockTransfer;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TransferController extends Controller
{
    public function __construct(private readonly StockService $stock) {}

    public function index(Request $request): JsonResponse
    {
        $transfers = StockTransfer::query()
            ->with(['fromBranch:id,name', 'toBranch:id,name', 'creator:id,name'])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->latest()
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $transfers, 'message' => 'OK']);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from_branch_id' => ['required', 'exists:branches,id'],
            'to_branch_id' => ['required', 'exists:branches,id', 'different:from_branch_id'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id', 'distinct'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
        ]);

        $transfer = DB::transaction(function () use ($data, $request) {
            $transfer = StockTransfer::create([
                'reference' => 'TRF-'.Str::upper(Str::random(8)),
                'from_branch_id' => $data['from_branch_id'],
                'to_branch_id' => $data['to_branch_id'],
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
                'created_by' => $request->user()->id,
            ]);

            foreach ($data['items'] as $item) {
                $transfer->items()->create($item);
            }

            return $transfer;
        });

        return response()->json([
            'data' => $transfer->load(['items.product', 'fromBranch', 'toBranch']),
            'message' => 'Transfert créé.',
        ], 201);
    }

    public function show(StockTransfer $transfer): JsonResponse
    {
        return response()->json([
            'data' => $transfer->load(['items.product', 'fromBranch', 'toBranch', 'creator', 'approver']),
            'message' => 'OK',
        ]);
    }

    public function approve(Request $request, StockTransfer $transfer): JsonResponse
    {
        $this->ensureStatus($transfer, 'pending');
        $transfer->update([
            'status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return response()->json(['data' => $transfer->fresh(), 'message' => 'Transfert approuvé.']);
    }

    /** Expédition : sort le stock de la branche source. */
    public function ship(Request $request, StockTransfer $transfer): JsonResponse
    {
        $this->ensureStatus($transfer, 'approved');
        $from = Branch::findOrFail($transfer->from_branch_id);

        DB::transaction(function () use ($transfer, $from, $request) {
            foreach ($transfer->items as $item) {
                $this->stock->out(
                    $item->product, $from, (float) $item->quantity, 'transfer_out',
                    $request->user(), $transfer, 'Transfert '.$transfer->reference,
                );
            }
            $transfer->update(['status' => 'in_transit']);
        });

        return response()->json(['data' => $transfer->fresh(), 'message' => 'Transfert expédié, stock sorti.']);
    }

    /** Réception : entre le stock dans la branche destination. */
    public function complete(Request $request, StockTransfer $transfer): JsonResponse
    {
        $this->ensureStatus($transfer, 'in_transit');
        $to = Branch::findOrFail($transfer->to_branch_id);

        DB::transaction(function () use ($transfer, $to, $request) {
            foreach ($transfer->items as $item) {
                $this->stock->in(
                    $item->product, $to, (float) $item->quantity, 'transfer_in',
                    $request->user(), $transfer, 'Transfert '.$transfer->reference,
                );
            }
            $transfer->update(['status' => 'completed', 'completed_at' => now()]);
        });

        return response()->json(['data' => $transfer->fresh(), 'message' => 'Transfert réceptionné, stock entré.']);
    }

    public function cancel(Request $request, StockTransfer $transfer): JsonResponse
    {
        abort_if(in_array($transfer->status, ['completed', 'in_transit'], true), 422, 'Transfert déjà expédié ou terminé.');
        $transfer->update(['status' => 'cancelled']);

        return response()->json(['data' => $transfer->fresh(), 'message' => 'Transfert annulé.']);
    }

    private function ensureStatus(StockTransfer $transfer, string $expected): void
    {
        if ($transfer->status !== $expected) {
            throw ValidationException::withMessages([
                'status' => "Action impossible : le transfert est « {$transfer->status} », « {$expected} » requis.",
            ]);
        }
    }
}
