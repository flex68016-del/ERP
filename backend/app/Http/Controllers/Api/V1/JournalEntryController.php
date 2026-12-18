<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\JournalEntry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class JournalEntryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $entries = JournalEntry::query()
            ->with(['creator:id,name', 'lines.account:id,code,name,class'])
            ->when($request->filled('journal'), fn ($q) => $q->where('journal', $request->input('journal')))
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->when($request->filled('from'), fn ($q) => $q->where('entry_date', '>=', $request->input('from')))
            ->when($request->filled('to'), fn ($q) => $q->where('entry_date', '<=', $request->input('to')))
            ->latest('entry_date')
            ->paginate(min((int) $request->input('per_page', 20), 100));

        return response()->json(['data' => $entries, 'message' => 'OK']);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'entry_date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:500'],
            'journal' => ['required', Rule::in(JournalEntry::JOURNALS)],
            'lines' => ['required', 'array', 'min:2'],
            'lines.*.account_id' => ['required', 'exists:accounts,id'],
            'lines.*.label' => ['nullable', 'string', 'max:255'],
            'lines.*.debit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.credit' => ['nullable', 'numeric', 'min:0'],
        ]);

        $entry = DB::transaction(function () use ($data, $request) {
            $entry = JournalEntry::create([
                'reference' => 'ECR-'.now()->format('ymd').'-'.str_pad((string) (JournalEntry::count() + 1), 4, '0', STR_PAD_LEFT),
                'entry_date' => $data['entry_date'],
                'description' => $data['description'],
                'journal' => $data['journal'],
                'status' => 'draft',
                'created_by' => $request->user()->id,
            ]);

            $this->syncLines($entry, $data['lines']);

            return $entry;
        });

        return response()->json(['data' => $entry->load('lines.account'), 'message' => 'Écriture créée.'], 201);
    }

    public function show(JournalEntry $journalEntry): JsonResponse
    {
        return response()->json([
            'data' => $journalEntry->load(['lines.account', 'creator:id,name']),
            'message' => 'OK',
        ]);
    }

    /** Publication : comptabilise définitivement (équilibre débiteur/créditeur exigé). */
    public function post(JournalEntry $journalEntry): JsonResponse
    {
        abort_if($journalEntry->status === 'posted', 422, 'Écriture déjà comptabilisée.');

        $debit = (float) $journalEntry->lines()->sum('debit');
        $credit = (float) $journalEntry->lines()->sum('credit');

        if (abs($debit - $credit) > 0.005 || $debit == 0) {
            throw ValidationException::withMessages([
                'lines' => 'Écriture déséquilibrée : débits et crédits doivent être égaux.',
            ]);
        }

        $journalEntry->update(['status' => 'posted', 'posted_at' => now()]);

        return response()->json(['data' => $journalEntry->fresh('lines.account'), 'message' => 'Écriture comptabilisée.']);
    }

    /** Balance générale : totaux débit/crédit par compte sur les écritures postées. */
    public function trialBalance(Request $request): JsonResponse
    {
        $rows = DB::table('journal_lines')
            ->join('journal_entries', 'journal_lines.journal_entry_id', '=', 'journal_entries.id')
            ->join('accounts', 'journal_lines.account_id', '=', 'accounts.id')
            ->where('journal_entries.status', 'posted')
            ->when($request->filled('from'), fn ($q) => $q->where('journal_entries.entry_date', '>=', $request->input('from')))
            ->when($request->filled('to'), fn ($q) => $q->where('journal_entries.entry_date', '<=', $request->input('to')))
            ->groupBy('accounts.id', 'accounts.code', 'accounts.name', 'accounts.class')
            ->select('accounts.code', 'accounts.name', 'accounts.class')
            ->selectRaw('SUM(journal_lines.debit) as total_debit')
            ->selectRaw('SUM(journal_lines.credit) as total_credit')
            ->orderBy('accounts.code')
            ->get();

        return response()->json(['data' => $rows, 'message' => 'OK']);
    }

    public function accounts(Request $request): JsonResponse
    {
        $accounts = Account::query()
            ->when($request->filled('class'), fn ($q) => $q->where('class', $request->input('class')))
            ->when($request->boolean('active_only', true), fn ($q) => $q->where('is_active', true))
            ->orderBy('code')
            ->get();

        return response()->json(['data' => $accounts, 'message' => 'OK']);
    }

    public function storeAccount(Request $request): JsonResponse
    {
        $account = Account::create($request->validate([
            'code' => ['required', 'string', 'max:10', 'unique:accounts,code'],
            'name' => ['required', 'string', 'max:255'],
            'class' => ['required', 'integer', 'min:1', 'max:9'],
            'is_active' => ['boolean'],
        ]));

        return response()->json(['data' => $account, 'message' => 'Compte créé.'], 201);
    }

    /** @param array<int, array<string, mixed>> $lines */
    private function syncLines(JournalEntry $entry, array $lines): void
    {
        $totalDebit = 0.0;
        $totalCredit = 0.0;

        foreach ($lines as $line) {
            $debit = (float) ($line['debit'] ?? 0);
            $credit = (float) ($line['credit'] ?? 0);

            if ($debit > 0 && $credit > 0) {
                throw ValidationException::withMessages(['lines' => 'Une ligne ne peut pas avoir débit ET crédit.']);
            }
            if ($debit == 0 && $credit == 0) {
                throw ValidationException::withMessages(['lines' => 'Chaque ligne doit avoir un débit ou un crédit.']);
            }

            $entry->lines()->create([
                'account_id' => $line['account_id'],
                'label' => $line['label'] ?? null,
                'debit' => $debit,
                'credit' => $credit,
            ]);
            $totalDebit += $debit;
            $totalCredit += $credit;
        }

        // Équilibre vérifié aussi dès le brouillon pour guider l'utilisateur
        if (abs($totalDebit - $totalCredit) > 0.005) {
            throw ValidationException::withMessages(['lines' => 'L\'écriture doit être équilibrée (débit = crédit).']);
        }
    }
}
