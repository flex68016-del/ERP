<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\CashSession;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CashSessionController extends Controller
{
    /** Ouvre la caisse d'une branche. */
    public function open(Request $request): JsonResponse
    {
        $data = $request->validate([
            'branch_id' => ['required', 'exists:branches,id'],
            'opening_amount' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $existing = CashSession::where('branch_id', $data['branch_id'])->where('status', 'open')->first();
        if ($existing) {
            throw ValidationException::withMessages([
                'branch_id' => 'Une caisse est déjà ouverte pour cette branche.',
            ]);
        }

        $session = CashSession::create([
            'branch_id' => $data['branch_id'],
            'user_id' => $request->user()->id,
            'opening_amount' => $data['opening_amount'],
            'status' => 'open',
            'notes' => $data['notes'] ?? null,
        ]);

        return response()->json([
            'data' => $session->load('branch:id,name'),
            'message' => 'Caisse ouverte.',
        ], 201);
    }

    /** Clôture : calcule l'attendu (fond + espèces encaissées) et l'écart. */
    public function close(Request $request, CashSession $cashSession): JsonResponse
    {
        abort_if($cashSession->status === 'closed', 422, 'Caisse déjà clôturée.');
        // Caissier propriétaire ou rôle finance
        abort_unless(
            $cashSession->user_id === $request->user()->id || $request->user()->can('finance.manage'),
            403,
            'Seul le caissier ou un responsable finance peut clôturer.'
        );

        $data = $request->validate([
            'closing_amount' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $cashSession = DB::transaction(function () use ($cashSession, $data) {
            $cashIn = (float) Payment::where('cash_session_id', $cashSession->id)
                ->where('method', 'cash')
                ->sum('amount');

            $expected = round((float) $cashSession->opening_amount + $cashIn, 2);
            $closing = (float) $data['closing_amount'];

            $cashSession->update([
                'expected_amount' => $expected,
                'closing_amount' => $closing,
                'difference' => round($closing - $expected, 2),
                'status' => 'closed',
                'closed_at' => now(),
                'notes' => trim(($cashSession->notes ?? '').' '.($data['notes'] ?? '')),
            ]);

            return $cashSession->fresh();
        });

        return response()->json(['data' => $cashSession, 'message' => 'Caisse clôturée.']);
    }

    public function current(Request $request): JsonResponse
    {
        $branchId = $request->input('branch_id') ?? $request->user()->branch_id;
        abort_if(! $branchId, 422, 'branch_id requis.');

        $session = CashSession::where('branch_id', $branchId)
            ->where('status', 'open')
            ->with('cashier:id,name', 'branch:id,name')
            ->latest('opened_at')
            ->first();

        return response()->json(['data' => $session, 'message' => 'OK']);
    }

    public function index(Request $request): JsonResponse
    {
        $sessions = CashSession::query()
            ->with(['branch:id,name', 'cashier:id,name'])
            ->when($request->filled('branch_id'), fn ($q) => $q->where('branch_id', $request->input('branch_id')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->latest('opened_at')
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $sessions, 'message' => 'OK']);
    }
}
