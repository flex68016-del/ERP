import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Minus, Plus, Printer, Search, Trash2 } from "lucide-react";

import { apiGet, apiPost, ApiError } from "@/lib/api";
import type {
  Customer,
  Paginated,
  Payment,
  PaymentMethod,
  Product,
  Sale,
} from "@/lib/types";
import { useBranch } from "@/features/branches/branch-context";
import { useAuth } from "@/features/auth/auth-context";
import { PageHeader, EmptyState, ErrorState } from "@/components/common";
import { formatDate, formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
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

interface CartLine {
  product: Product;
  quantity: number;
  unitPrice: number;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Espèces" },
  { value: "tmoney", label: "TMoney" },
  { value: "flooz", label: "Flooz" },
  { value: "transfer", label: "Virement" },
  { value: "card", label: "Carte bancaire" },
];

const METHOD_LABELS: Record<string, string> = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.value, m.label])
);

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function PosPage() {
  const { currentBranch } = useBranch();
  const { user } = useAuth();

  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState<string>("");
  const [payments, setPayments] = useState<{ method: PaymentMethod; amount: string }[]>([
    { method: "cash", amount: "" },
  ]);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Recherche produits pour le POS
  const productsQuery = useQuery({
    queryKey: ["pos", "products", debounced],
    queryFn: async () => {
      const res = await apiGet<Paginated<Product> | Product[]>("/pos/products", {
        search: debounced || undefined,
        branch_id: currentBranch?.id,
        per_page: 20,
      });
      // fallback : endpoint produits classique si /pos/products absent
      return extractList(res.data);
    },
    enabled: debounced.length >= 1 || true,
    retry: false,
  });
  const products = productsQuery.data ?? [];

  const customersQuery = useQuery({
    queryKey: ["customers", "pos"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Customer> | Customer[]>("/customers", {
        per_page: 100,
      });
      return extractList(res.data);
    },
    retry: false,
  });
  const customers = customersQuery.data ?? [];

  const total = useMemo(
    () => cart.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
    [cart]
  );

  const paidTotal = useMemo(
    () =>
      payments.reduce((sum, p) => {
        const n = Number(p.amount);
        return sum + (Number.isFinite(n) ? n : 0);
      }, 0),
    [payments]
  );

  function addToCart(p: Product) {
    const price = Number(p.promo_price ?? p.sale_price ?? 0);
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === p.id);
      if (existing) {
        return prev.map((l) =>
          l.product.id === p.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { product: p, quantity: 1, unitPrice: price }];
    });
    searchRef.current?.focus();
  }

  function updateQty(productId: number, qty: number) {
    setCart((prev) =>
      qty <= 0
        ? prev.filter((l) => l.product.id !== productId)
        : prev.map((l) => (l.product.id === productId ? { ...l, quantity: qty } : l))
    );
  }

  const saleMutation = useMutation({
    mutationFn: async () => {
      const payloadPayments: Payment[] = payments
        .map((p) => ({ method: p.method, amount: Number(p.amount) }))
        .filter((p) => p.amount > 0);
      const items = cart.map((l) => ({
        product_id: l.product.id,
        quantity: l.quantity,
        unit_price: l.unitPrice,
      }));
      return apiPost<Sale>("/pos/sales", {
        branch_id: currentBranch?.id,
        customer_id: customerId ? Number(customerId) : null,
        items,
        payments: payloadPayments,
        idempotency_key: crypto.randomUUID(),
      });
    },
    onSuccess: (res) => {
      const sale = res.data;
      setLastSale(sale);
      setReceiptSale(sale);
      setCart([]);
      setPayments([{ method: "cash", amount: "" }]);
      setCustomerId("");
      setPayDialogOpen(false);
      toast.success(`Vente ${sale.reference} enregistrée`);
      queryClient.invalidateQueries({ queryKey: ["pos", "sales"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Vente impossible"),
  });

  function openPayment() {
    const defaultAmount = total.toFixed(0);
    setPayments([{ method: "cash", amount: defaultAmount }]);
    setPayDialogOpen(true);
  }

  function addPaymentRow() {
    setPayments((prev) => [...prev, { method: "cash", amount: "" }]);
  }

  const canPay =
    cart.length > 0 &&
    currentBranch != null &&
    paidTotal >= total &&
    payments.every((p) => !p.amount || Number(p.amount) > 0) &&
    payments.some((p) => Number(p.amount) > 0);

  return (
    <div>
      <PageHeader
        title="Caisse (POS)"
        description={
          currentBranch
            ? `Point de vente — ${currentBranch.name}`
            : "Sélectionnez une agence dans la barre supérieure"
        }
      />

      <Tabs defaultValue="sell">
        <TabsList className="mb-4">
          <TabsTrigger value="sell">Nouvelle vente</TabsTrigger>
          <TabsTrigger value="history">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="sell">
          <div className="grid gap-4 lg:grid-cols-5">
            {/* Catalogue */}
            <div className="lg:col-span-3">
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={searchRef}
                  autoFocus
                  placeholder="Rechercher ou scanner un produit (SKU, nom)…"
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="max-h-[55vh] space-y-2 overflow-y-auto rounded-lg border bg-card p-3">
                {products.length === 0 ? (
                  <EmptyState
                    title="Aucun produit"
                    description="Tapez pour rechercher dans le catalogue."
                  />
                ) : (
                  products.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => addToCart(p)}
                      className="flex w-full items-center justify-between rounded-md border p-3 text-left transition-colors hover:bg-accent"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {p.sku}
                          {p.brand ? ` · ${p.brand}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">
                          {formatMoney(p.promo_price ?? p.sale_price)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          stock : {p.stock ?? "—"}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Panier */}
            <div className="flex flex-col rounded-lg border bg-card lg:col-span-2">
              <div className="border-b p-3">
                <Label htmlFor="pos-customer">Client (optionnel)</Label>
                <Select value={customerId || undefined} onValueChange={setCustomerId}>
                  <SelectTrigger id="pos-customer" className="mt-1">
                    <SelectValue placeholder="Client de passage" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                {cart.length === 0 ? (
                  <EmptyState
                    title="Panier vide"
                    description="Ajoutez des produits depuis la liste."
                  />
                ) : (
                  <ul className="space-y-2">
                    {cart.map((l) => (
                      <li
                        key={l.product.id}
                        className="flex items-center gap-2 rounded-md border p-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {l.product.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatMoney(l.unitPrice)} / u.
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQty(l.product.id, l.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-medium">
                            {l.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQty(l.product.id, l.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <span className="w-20 text-right text-sm font-semibold">
                          {formatMoney(l.unitPrice * l.quantity)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => updateQty(l.product.id, 0)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="border-t p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total</span>
                  <span className="text-xl font-bold">{formatMoney(total)}</span>
                </div>
                <Button
                  className="w-full"
                  size="lg"
                  disabled={cart.length === 0 || currentBranch == null}
                  onClick={openPayment}
                >
                  Encaisser
                </Button>
                {currentBranch == null && (
                  <p className="mt-2 text-center text-xs text-amber-600">
                    Sélectionnez une agence pour vendre.
                  </p>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <SalesHistory />
        </TabsContent>
      </Tabs>

      {/* Dialog paiement */}
      <Dialog open={payDialogOpen} onOpenChange={setPayDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Paiement — {formatMoney(total)}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {payments.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <Select
                  value={p.method}
                  onValueChange={(v) =>
                    setPayments((prev) =>
                      prev.map((x, j) =>
                        j === i ? { ...x, method: v as PaymentMethod } : x
                      )
                    )
                  }
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min="0"
                  className="flex-1"
                  placeholder="Montant"
                  value={p.amount}
                  onChange={(e) =>
                    setPayments((prev) =>
                      prev.map((x, j) =>
                        j === i ? { ...x, amount: e.target.value } : x
                      )
                    )
                  }
                />
                {payments.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setPayments((prev) => prev.filter((_, j) => j !== i))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addPaymentRow}>
              + Ajouter un moyen de paiement
            </Button>
            <div className="flex justify-between border-t pt-3 text-sm">
              <span>Total à payer</span>
              <span className="font-semibold">{formatMoney(total)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Total payé</span>
              <span className={paidTotal >= total ? "text-emerald-600" : "text-destructive"}>
                {formatMoney(paidTotal)}
              </span>
            </div>
            {paidTotal > total && (
              <p className="text-xs text-muted-foreground">
                Monnaie à rendre : {formatMoney(paidTotal - total)}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={!canPay || saleMutation.isPending}
              onClick={() => saleMutation.mutate()}
            >
              {saleMutation.isPending ? "Validation…" : "Valider la vente"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ticket imprimable */}
      {receiptSale && (
        <div id="print-area" className="hidden">
          <Receipt sale={receiptSale} branchName={currentBranch?.name} cashier={user?.name} />
        </div>
      )}

      {/* Reçu visible + impression */}
      {lastSale && (
        <Dialog open={!!lastSale} onOpenChange={(o) => !o && setLastSale(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Vente {lastSale.reference} enregistrée</DialogTitle>
            </DialogHeader>
            <div className="max-h-80 overflow-y-auto">
              <Receipt sale={lastSale} branchName={currentBranch?.name} cashier={user?.name} />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setReceiptSale(lastSale);
                  // attendre le rendu puis imprimer
                  setTimeout(() => window.print(), 50);
                }}
              >
                <Printer className="mr-2 h-4 w-4" /> Imprimer le ticket
              </Button>
              <Button onClick={() => setLastSale(null)}>Nouvelle vente</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function Receipt({
  sale,
  branchName,
  cashier,
}: {
  sale: Sale;
  branchName?: string;
  cashier?: string;
}) {
  return (
    <div className="receipt">
      <h2 style={{ textAlign: "center" }}>CHIMACO HOLDING</h2>
      <p style={{ textAlign: "center" }}>{branchName ?? "Agence"}</p>
      <p style={{ textAlign: "center" }}>
        Ticket : {sale.reference}
        <br />
        {formatDate(sale.created_at)}
        <br />
        Caissier : {cashier ?? "—"}
      </p>
      <hr />
      <table>
        <tbody>
          {(sale.items ?? []).map((item, i) => (
            <tr key={i}>
              <td>
                {item.product?.name ?? `Produit #${item.product_id}`}
                <br />
                <small>
                  {item.quantity} × {formatMoney(item.unit_price)}
                </small>
              </td>
              <td style={{ textAlign: "right" }}>
                {formatMoney(Number(item.total ?? item.quantity * Number(item.unit_price)))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <hr />
      <table className="totals">
        <tbody>
          <tr>
            <td>Sous-total</td>
            <td style={{ textAlign: "right" }}>{formatMoney(sale.subtotal)}</td>
          </tr>
          {(sale.payments ?? []).map((p, i) => (
            <tr key={i}>
              <td>{METHOD_LABELS[p.method] ?? p.method}</td>
              <td style={{ textAlign: "right" }}>{formatMoney(p.amount)}</td>
            </tr>
          ))}
          <tr>
            <td>TOTAL</td>
            <td style={{ textAlign: "right" }}>{formatMoney(sale.total)}</td>
          </tr>
        </tbody>
      </table>
      <p style={{ textAlign: "center", marginTop: "8px" }}>
        Merci de votre confiance — CHIMACO
      </p>
    </div>
  );
}

function SalesHistory() {
  const [page, setPage] = useState(1);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);

  const query = useQuery({
    queryKey: ["pos", "sales", page],
    queryFn: async () => {
      const res = await apiGet<Paginated<Sale> | Sale[]>("/pos/sales", {
        page,
        per_page: 20,
      });
      return res.data;
    },
  });

  const sales = useMemo(() => {
    const d = query.data;
    if (Array.isArray(d)) return d;
    return (d as { data?: Sale[] })?.data ?? [];
  }, [query.data]);

  const meta = useMemo(() => {
    const d = query.data;
    if (d && typeof d === "object" && "meta" in d) {
      return (d as { meta?: { current_page: number; last_page: number } }).meta;
    }
    return undefined;
  }, [query.data]);

  if (query.isLoading)
    return <div className="h-40 animate-pulse rounded-lg bg-muted" />;
  if (query.isError)
    return <ErrorState onRetry={() => query.refetch()} />;

  return (
    <div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Référence</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Articles</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyState title="Aucune vente" />
                </TableCell>
              </TableRow>
            ) : (
              sales.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-xs">{s.reference}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(s.created_at)}</TableCell>
                  <TableCell>{s.customer?.name ?? "Passage"}</TableCell>
                  <TableCell>{(s.items ?? []).length}</TableCell>
                  <TableCell className="font-semibold">{formatMoney(s.total)}</TableCell>
                  <TableCell>
                    <Badge variant={s.status === "completed" ? "success" : "secondary"}>
                      {s.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setReceiptSale(s)}>
                      <Printer className="mr-1 h-3.5 w-3.5" /> Ticket
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {meta && meta.last_page > 1 && (
        <div className="mt-3 flex items-center justify-between text-sm">
          <span>
            Page {meta.current_page} / {meta.last_page}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
            </Button>
          </div>
        </div>
      )}

      {receiptSale && (
        <>
          <div id="print-area" className="hidden">
            <Receipt sale={receiptSale} />
          </div>
          <Dialog open onOpenChange={() => setReceiptSale(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ticket {receiptSale.reference}</DialogTitle>
              </DialogHeader>
              <div className="max-h-80 overflow-y-auto">
                <Receipt sale={receiptSale} />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setTimeout(() => window.print(), 50)}
                >
                  <Printer className="mr-2 h-4 w-4" /> Imprimer
                </Button>
                <Button onClick={() => setReceiptSale(null)}>Fermer</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
