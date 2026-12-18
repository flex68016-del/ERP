import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { apiGet, apiPatch, ApiError } from "@/lib/api";
import type { OnlineOrder, OrderStatus, Paginated } from "@/lib/types";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { formatDate, formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  ready_for_pickup: "Prête (retrait)",
  out_for_delivery: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const STATUS_VARIANTS: Record<OrderStatus, "warning" | "info" | "secondary" | "success" | "destructive"> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  ready_for_pickup: "secondary",
  out_for_delivery: "info",
  delivered: "success",
  cancelled: "destructive",
};

const ACTIONS: { status: OrderStatus; label: string; showFor: OrderStatus[] }[] = [
  { status: "confirmed", label: "Confirmer", showFor: ["pending"] },
  { status: "processing", label: "Préparer", showFor: ["confirmed"] },
  { status: "ready_for_pickup", label: "Prête (retrait)", showFor: ["processing"] },
  { status: "out_for_delivery", label: "En livraison", showFor: ["processing"] },
  { status: "delivered", label: "Livrée", showFor: ["ready_for_pickup", "out_for_delivery"] },
];

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function OrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [detail, setDetail] = useState<OnlineOrder | null>(null);

  const query = useQuery({
    queryKey: ["orders", statusFilter],
    queryFn: async () => {
      const res = await apiGet<Paginated<OnlineOrder> | OnlineOrder[]>(
        "/orders",
        {
          status: statusFilter !== "all" ? statusFilter : undefined,
          per_page: 100,
        }
      );
      return extractList(res.data);
    },
  });

  const orders = query.data ?? [];

  const actionMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) =>
      apiPatch(`/orders/${id}/status`, { status }),
    onSuccess: (_res, vars) => {
      toast.success(
        `Commande ${vars.status === "cancelled" ? "annulée" : "mise à jour"}`
      );
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setDetail(null);
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Action impossible"),
  });

  const ordersForTab = (tab: string) =>
    tab === "pending"
      ? orders.filter((o) => o.status === "pending")
      : orders.filter((o) => o.status !== "pending" && o.status !== "cancelled");

  return (
    <div>
      <PageHeader
        title="Commandes en ligne"
        description="File des commandes storefront"
        actions={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Tous les statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <Tabs defaultValue="pending">
        <TabsList className="mb-4">
          <TabsTrigger value="pending">En attente</TabsTrigger>
          <TabsTrigger value="active">En cours</TabsTrigger>
        </TabsList>

        {(["pending", "active"] as const).map((tab) => {
          const list = ordersForTab(tab);
          return (
            <TabsContent key={tab} value={tab}>
              {query.isLoading ? (
                <TableSkeleton />
              ) : query.isError ? (
                <ErrorState onRetry={() => query.refetch()} />
              ) : list.length === 0 ? (
                <EmptyState
                  title={tab === "pending" ? "Aucune commande en attente" : "Aucune commande"}
                />
              ) : (
                <div className="rounded-lg border bg-card">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Référence</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Articles</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {list.map((o) => (
                        <TableRow key={o.id}>
                          <TableCell className="font-mono text-xs">
                            {o.reference}
                          </TableCell>
                          <TableCell>
                            {o.customer?.name ?? o.customer_name ?? "—"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatDate(o.created_at)}
                          </TableCell>
                          <TableCell>{(o.items ?? []).length}</TableCell>
                          <TableCell className="font-semibold">
                            {formatMoney(o.total)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={STATUS_VARIANTS[o.status]}>
                              {STATUS_LABELS[o.status] ?? o.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDetail(o)}
                            >
                              Détail
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>

      {/* Détail + actions */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Commande {detail?.reference}{" "}
              {detail ? (
                <Badge variant={STATUS_VARIANTS[detail.status]}>
                  {STATUS_LABELS[detail.status]}
                </Badge>
              ) : null}
            </DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <p>
                  <span className="text-muted-foreground">Client : </span>
                  {detail.customer?.name ?? detail.customer_name ?? "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">Agence : </span>
                  {detail.branch?.name ?? "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">Date : </span>
                  {formatDate(detail.created_at)}
                </p>
                <p>
                  <span className="text-muted-foreground">Total : </span>
                  <strong>{formatMoney(detail.total)}</strong>
                </p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Article</TableHead>
                    <TableHead>Qté</TableHead>
                    <TableHead>Prix unit.</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(detail.items ?? []).map((item, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        {item.product?.name ?? item.name ?? `#${item.product_id}`}
                      </TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{formatMoney(item.unit_price)}</TableCell>
                      <TableCell>
                        {formatMoney(Number(item.unit_price) * item.quantity)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                {detail.status !== "cancelled" && detail.status !== "delivered" && (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={actionMutation.isPending}
                    onClick={() =>
                      actionMutation.mutate({ id: detail.id, status: "cancelled" })
                    }
                  >
                    Rejeter
                  </Button>
                )}
                {ACTIONS.filter((a) => a.showFor.includes(detail.status)).map((a) => (
                  <Button
                    key={a.status}
                    size="sm"
                    disabled={actionMutation.isPending}
                    onClick={() =>
                      actionMutation.mutate({ id: detail.id, status: a.status })
                    }
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
