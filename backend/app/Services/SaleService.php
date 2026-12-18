<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\CashSession;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SaleService
{
    public function __construct(private readonly StockService $stock) {}

    /**
     * Enregistre une vente POS de façon atomique :
     * stock sorti + mouvements tracés + paiements multi-méthodes.
     */
    public function create(array $data, User $seller): Sale
    {
        return DB::transaction(function () use ($data, $seller) {
            $branch = Branch::findOrFail($data['branch_id']);
            $session = $this->openSession($branch, $seller);

            $subtotal = 0.0;
            $itemsData = [];

            foreach ($data['items'] as $row) {
                $product = Product::findOrFail($row['product_id']);
                abort_unless($product->is_active && $product->status === 'active', 422, "Produit indisponible : {$product->name}");

                $qty = (float) $row['quantity'];
                $unitPrice = isset($row['unit_price']) ? (float) $row['unit_price'] : (float) $product->effectivePrice();
                $lineDiscount = (float) ($row['discount'] ?? 0);
                $lineTotal = round($qty * $unitPrice - $lineDiscount, 2);

                if ($lineTotal < 0) {
                    throw ValidationException::withMessages(['items' => 'Remise ligne supérieure au montant.']);
                }

                $subtotal += $qty * $unitPrice;
                $itemsData[] = compact('product', 'qty', 'unitPrice', 'lineDiscount', 'lineTotal');
            }

            $discount = (float) ($data['discount'] ?? 0);
            $total = round($subtotal - $discount, 2);
            abort_if($total < 0, 422, 'Remise supérieure au total.');

            $sale = Sale::create([
                'reference' => 'VTE-'.Str::upper(Str::random(8)),
                'branch_id' => $branch->id,
                'user_id' => $seller->id,
                'customer_name' => $data['customer_name'] ?? null,
                'customer_phone' => $data['customer_phone'] ?? null,
                'subtotal' => round($subtotal, 2),
                'discount' => $discount,
                'tax' => 0,
                'total' => $total,
                'status' => 'completed',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($itemsData as $item) {
                $sale->items()->create([
                    'product_id' => $item['product']->id,
                    'quantity' => $item['qty'],
                    'unit_price' => $item['unitPrice'],
                    'discount' => $item['lineDiscount'],
                    'total' => $item['lineTotal'],
                ]);

                $this->stock->out(
                    $item['product'], $branch, $item['qty'], 'sale',
                    $seller, $sale, 'Vente '.$sale->reference,
                );
            }

            $paid = $this->recordPayments($sale, $data['payments'] ?? [], $seller, $session);
            if ($paid < $total) {
                throw ValidationException::withMessages([
                    'payments' => "Paiements insuffisants : {$paid} versé(s) pour un total de {$total}.",
                ]);
            }

            return $sale->load(['items.product', 'payments']);
        });
    }

    /** Convertit une commande livrée en vente (stock déjà sorti par OrderService). */
    public function createFromOrder(Order $order, ?User $user): Sale
    {
        $sale = Sale::create([
            'reference' => 'VTE-'.Str::upper(Str::random(8)),
            'branch_id' => $order->branch_id,
            'user_id' => $user?->id ?? $order->processed_by,
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'subtotal' => $order->subtotal,
            'discount' => $order->discount,
            'tax' => 0,
            'total' => $order->total,
            'status' => 'completed',
            'notes' => 'Commande '.$order->reference,
        ]);

        foreach ($order->items as $item) {
            $sale->items()->create([
                'product_id' => $item->product_id,
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
                'discount' => 0,
                'total' => $item->total,
            ]);
        }

        return $sale->load('items');
    }

    /** Annule une vente : remise en stock + traçabilité. */
    public function cancel(Sale $sale, User $user, ?string $reason = null): Sale
    {
        abort_if($sale->status === 'cancelled', 422, 'Vente déjà annulée.');

        return DB::transaction(function () use ($sale, $user, $reason) {
            $branch = Branch::findOrFail($sale->branch_id);

            foreach ($sale->items as $item) {
                $this->stock->in(
                    $item->product, $branch, (float) $item->quantity, 'sale_return',
                    $user, $sale, 'Annulation '.$sale->reference.($reason ? " — {$reason}" : ''),
                );
            }

            $sale->update(['status' => 'cancelled', 'notes' => trim(($sale->notes ?? '').' | Annulée: '.($reason ?? 'sans motif'))]);

            return $sale->fresh(['items.product', 'payments']);
        });
    }

    /** Caisse ouverte du vendeur (ou de la branche) — null si aucune. */
    public function openSession(Branch $branch, User $user): ?CashSession
    {
        return CashSession::where('branch_id', $branch->id)
            ->where('status', 'open')
            ->latest('opened_at')
            ->first();
    }

    /** @return float total réellement encaissé */
    private function recordPayments(Sale $sale, array $payments, User $seller, ?CashSession $session): float
    {
        $paid = 0.0;

        foreach ($payments as $p) {
            $method = $p['method'] ?? null;
            abort_unless(in_array($method, Sale::PAYMENT_METHODS, true), 422, "Méthode de paiement invalide : {$method}");

            $amount = (float) ($p['amount'] ?? 0);
            abort_if($amount <= 0, 422, 'Montant de paiement invalide.');

            Payment::create([
                'sale_id' => $sale->id,
                'cash_session_id' => $method === 'cash' ? $session?->id : null,
                'method' => $method,
                'amount' => $amount,
                'reference' => $p['reference'] ?? null,
                'created_by' => $seller->id,
            ]);
            $paid += $amount;
        }

        return $paid;
    }
}
