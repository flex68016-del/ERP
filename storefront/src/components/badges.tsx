import { cn } from "@/lib/utils";
import type { OrderStatus, Product } from "@/lib/types";

export function StockBadge({ status }: { status: Product["stock_status"] }) {
  const map = {
    in_stock: { label: "En stock", className: "bg-emerald-500/15 text-emerald-400" },
    low_stock: { label: "Stock limité", className: "bg-amber-500/15 text-amber-400" },
    out_of_stock: { label: "Rupture", className: "bg-red-500/15 text-red-400" },
  } as const;
  const s = map[status];
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", s.className)}>
      {s.label}
    </span>
  );
}

const orderStatus: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "En attente", className: "bg-slate-500/15 text-slate-300" },
  confirmed: { label: "Confirmée", className: "bg-blue-500/15 text-blue-400" },
  processing: { label: "En préparation", className: "bg-amber-500/15 text-amber-400" },
  ready: { label: "Prête", className: "bg-emerald-500/15 text-emerald-400" },
  out_for_delivery: { label: "En livraison", className: "bg-violet-500/15 text-violet-400" },
  delivered: { label: "Livrée", className: "bg-emerald-600/20 text-emerald-300" },
  cancelled: { label: "Annulée", className: "bg-red-500/15 text-red-400" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const s = orderStatus[status] ?? orderStatus.pending;
  return (
    <span className={cn("inline-flex rounded-full px-3 py-1 text-xs font-semibold", s.className)}>
      {s.label}
    </span>
  );
}
