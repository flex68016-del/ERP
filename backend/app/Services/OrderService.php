<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\StockLevel;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(
        private readonly StockService $stock,
        private readonly SaleService $sales,
    ) {}

    /**
     * Commande en ligne (client ou invité).
     * Réserve le stock sur la branche choisie (ou celle qui a le stock).
     */
    public function place(array $data, ?Customer $customer = null): Order
    {
        return DB::transaction(function () use ($data, $customer) {
            $branch = $this->resolveBranch($data);

            $subtotal = 0.0;
            $rows = [];

            foreach ($data['items'] as $row) {
                $product = Product::where('is_active', true)->where('status', 'active')->findOrFail($row['product_id']);
                $qty = (float) $row['quantity'];
                abort_if($qty <= 0, 422, 'Quantité invalide.');

                $unitPrice = (float) $product->effectivePrice();
                $total = round($qty * $unitPrice, 2);
                $subtotal += $qty * $unitPrice;
                $rows[] = compact('product', 'qty', 'unitPrice', 'total');
            }

            // Vérification + réservation stock
            foreach ($rows as $row) {
                $level = StockLevel::where('product_id', $row['product']->id)
                    ->where('branch_id', $branch->id)->first();
                $available = $level ? (float) $level->quantity - (float) $level->reserved_quantity : 0.0;

                if ($available < $row['qty']) {
                    throw ValidationException::withMessages([
                        'items' => "Stock insuffisant pour « {$row['product']->name} » à la branche {$branch->name}.",
                    ]);
                }
            }

            $order = Order::create([
                'reference' => 'CMD-'.Str::upper(Str::random(8)),
                'customer_id' => $customer?->id,
                'branch_id' => $branch->id,
                'customer_name' => $data['customer_name'],
                'customer_email' => $data['customer_email'],
                'customer_phone' => $data['customer_phone'] ?? null,
                'delivery_method' => $data['delivery_method'] ?? 'pickup',
                'delivery_address' => $data['delivery_address'] ?? null,
                'subtotal' => round($subtotal, 2),
                'discount' => 0,
                'total' => round($subtotal, 2),
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($rows as $row) {
                $order->items()->create([
                    'product_id' => $row['product']->id,
                    'quantity' => $row['qty'],
                    'unit_price' => $row['unitPrice'],
                    'total' => $row['total'],
                ]);
                $this->stock->reserve($row['product'], $branch, $row['qty']);
            }

            return $order->load(['items.product', 'branch:id,name']);
        });
    }

    /** Transition de statut avec règles + effets de bord. */
    public function transition(Order $order, string $status, ?User $user = null, ?string $reason = null): Order
    {
        $allowed = Order::TRANSITIONS[$order->status] ?? [];
        if (! in_array($status, $allowed, true)) {
            throw ValidationException::withMessages([
                'status' => "Transition impossible : {$order->status} → {$status}.",
            ]);
        }

        return DB::transaction(function () use ($order, $status, $user, $reason) {
            $branch = Branch::findOrFail($order->branch_id);
            $data = ['status' => $status, 'processed_by' => $user?->id ?? $order->processed_by];

            if ($status === 'cancelled') {
                $data['cancel_reason'] = $reason;
                $this->releaseStock($order, $branch);
            }

            if ($status === 'delivered') {
                $this->fulfill($order, $branch, $user);
            }

            $order->update($data);

            return $order->fresh(['items.product', 'branch:id,name', 'customer']);
        });
    }

    private function fulfill(Order $order, Branch $branch, ?User $user): void
    {
        // La réservation devient une vraie sortie de stock + vente enregistrée
        foreach ($order->items as $item) {
            $this->stock->release($item->product, $branch, (float) $item->quantity);
            $this->stock->out(
                $item->product, $branch, (float) $item->quantity, 'sale',
                $user, $order, 'Commande '.$order->reference,
            );
        }

        $this->sales->createFromOrder($order, $user);
    }

    private function releaseStock(Order $order, Branch $branch): void
    {
        foreach ($order->items as $item) {
            $this->stock->release($item->product, $branch, (float) $item->quantity);
        }
    }

    private function resolveBranch(array $data): Branch
    {
        if (! empty($data['branch_id'])) {
            return Branch::findOrFail($data['branch_id']);
        }

        // Branche par défaut : la première active
        return Branch::where('is_active', true)->orderBy('id')->firstOrFail();
    }
}
