import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeftRight, ClipboardCheck, PackagePlus, ScanLine } from "lucide-react";

import { apiGet, apiPost, ApiError } from "@/lib/api";
import type {
  Branch,
  Paginated,
  Product,
  StockItem,
  StockMovement,
} from "@/lib/types";
import { useBranch } from "@/features/branches/branch-context";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { formatDate, formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function InventoryPage() {
  const { currentBranch, branches } = useBranch();
  const branchId = currentBranch?.id;

  return (
    <div>
      <PageHeader
        title="Inventaire"
        description={
          currentBranch
            ? `Stock et mouvements — ${currentBranch.name}`
            : "Toutes les agences"
        }
      />
      <Tabs defaultValue="stock">
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="stock">Stock</TabsTrigger>
          <TabsTrigger value="movements">Mouvements</TabsTrigger>
          <TabsTrigger value="adjust">Ajustement</TabsTrigger>
          <TabsTrigger value="transfer">Transfert</TabsTrigger>
          <TabsTrigger value="count">Comptage QR</TabsTrigger>
        </TabsList>
        <TabsContent value="stock">
          <StockTab branchId={branchId} />
        </TabsContent>
        <TabsContent value="movements">
          <MovementsTab branchId={branchId} />
        </TabsContent>
        <TabsContent value="adjust">
          <AdjustmentTab branchId={branchId} />
        </TabsContent>
        <TabsContent value="transfer">
          <TransferTab branches={branches} />
        </TabsContent>
        <TabsContent value="count">
          <CountTab branchId={branchId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StockTab({ branchId }: { branchId?: number }) {
  const query = useQuery({
    queryKey: ["inventory", "stock", branchId],
    queryFn: async () => {
      const res = await apiGet<Paginated<StockItem> | StockItem[]>(
        "/inventory/stock",
        { branch_id: branchId, per_page: 200 }
      );
      return extractList(res.data);
    },
    enabled: branchId != null,
  });

  if (branchId == null) {
    return <EmptyState title="Agence requise" description="Sélectionnez une agence dans la barre supérieure." />;
  }
  if (query.isLoading) return <TableSkeleton />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const items = query.data ?? [];
  if (items.length === 0)
    return <EmptyState title="Stock vide" description="Aucun produit en stock pour cette agence." />;

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Produit</TableHead>
            <TableHead>Quantité</TableHead>
            <TableHead>Seuil min.</TableHead>
            <TableHead>Valeur (PMP estimé)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, i) => {
            const p = item.product;
            const low = (item.quantity ?? 0) <= (item.min_stock ?? p?.min_stock ?? 0);
            return (
              <TableRow key={`${item.product_id}-${item.branch_id}-${i}`}>
                <TableCell className="font-mono text-xs">{p?.sku ?? "—"}</TableCell>
                <TableCell className="font-medium">{p?.name ?? `Produit #${item.product_id}`}</TableCell>
                <TableCell>
                  <Badge variant={low ? "warning" : "secondary"}>
                    {item.quantity}
                  </Badge>
                </TableCell>
                <TableCell>{item.min_stock ?? p?.min_stock ?? "—"}</TableCell>
                <TableCell>{formatMoney((item.quantity ?? 0) * Number(p?.purchase_price ?? 0))}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function MovementsTab({ branchId }: { branchId?: number }) {
  const query = useQuery({
    queryKey: ["inventory", "movements", branchId],
    queryFn: async () => {
      const res = await apiGet<Paginated<StockMovement> | StockMovement[]>(
        "/inventory/movements",
        { branch_id: branchId, per_page: 100 }
      );
      return extractList(res.data);
    },
    enabled: branchId != null,
  });

  if (branchId == null)
    return <EmptyState title="Agence requise" description="Sélectionnez une agence." />;
  if (query.isLoading) return <TableSkeleton />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const items = query.data ?? [];
  if (items.length === 0)
    return <EmptyState title="Aucun mouvement" description="Aucun mouvement de stock enregistré." />;

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Produit</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Quantité</TableHead>
            <TableHead>Motif</TableHead>
            <TableHead>Par</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((m) => (
            <TableRow key={m.id}>
              <TableCell className="whitespace-nowrap">{formatDate(m.created_at)}</TableCell>
              <TableCell className="font-medium">
                {m.product?.name ?? `Produit #${m.product_id}`}
              </TableCell>
              <TableCell>
                <Badge variant={m.type === "out" ? "destructive" : m.type === "in" ? "success" : "info"}>
                  {m.type}
                </Badge>
              </TableCell>
              <TableCell>{m.quantity}</TableCell>
              <TableCell className="text-muted-foreground">{m.reason ?? "—"}</TableCell>
              <TableCell>{m.user?.name ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AdjustmentTab({ branchId }: { branchId?: number }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  const productsQuery = useQuery({
    queryKey: ["products", "all-for-inventory"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Product> | Product[]>("/products", {
        per_page: 500,
      });
      return extractList(res.data);
    },
  });
  const products = productsQuery.data ?? [];

  const mutation = useMutation({
    mutationFn: () =>
      apiPost("/inventory/adjustments", {
        branch_id: branchId,
        product_id: Number(productId),
        quantity: Number(quantity),
        reason,
      }),
    onSuccess: () => {
      toast.success("Ajustement enregistré");
      setOpen(false);
      setProductId("");
      setQuantity("");
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Ajustement impossible"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Corrigez une quantité de stock (positif ou négatif).
        </p>
        <Button
          onClick={() => setOpen(true)}
          disabled={branchId == null}
        >
          <PackagePlus className="mr-2 h-4 w-4" /> Nouvel ajustement
        </Button>
      </div>
      {branchId == null && (
        <EmptyState title="Agence requise" description="Sélectionnez une agence." />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajustement de stock</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Produit</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un produit" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.sku} — {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantité (±)</Label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="ex. -2 ou +10"
              />
            </div>
            <div className="space-y-2">
              <Label>Motif</Label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Casse, perte, régularisation…"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={!productId || !quantity || mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending ? "Enregistrement…" : "Valider"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TransferTab({ branches }: { branches: Branch[] }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [fromBranch, setFromBranch] = useState("");
  const [toBranch, setToBranch] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  const productsQuery = useQuery({
    queryKey: ["products", "all-for-transfer"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Product> | Product[]>("/products", {
        per_page: 500,
      });
      return extractList(res.data);
    },
  });
  const products = productsQuery.data ?? [];

  const mutation = useMutation({
    mutationFn: () =>
      apiPost("/inventory/transfers", {
        from_branch_id: Number(fromBranch),
        to_branch_id: Number(toBranch),
        product_id: Number(productId),
        quantity: Number(quantity),
        reason: reason || null,
      }),
    onSuccess: () => {
      toast.success("Transfert enregistré");
      setOpen(false);
      setFromBranch("");
      setToBranch("");
      setProductId("");
      setQuantity("");
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Transfert impossible"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Déplacez du stock d'une agence vers une autre.
        </p>
        <Button onClick={() => setOpen(true)}>
          <ArrowLeftRight className="mr-2 h-4 w-4" /> Nouveau transfert
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfert inter-agences</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>De</Label>
                <Select value={fromBranch} onValueChange={setFromBranch}>
                  <SelectTrigger>
                    <SelectValue placeholder="Agence source" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Vers</Label>
                <Select value={toBranch} onValueChange={setToBranch}>
                  <SelectTrigger>
                    <SelectValue placeholder="Agence cible" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches
                      .filter((b) => String(b.id) !== fromBranch)
                      .map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          {b.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Produit</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un produit" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.sku} — {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantité</Label>
              <Input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Motif</Label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Réapprovisionnement agence…"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button
              disabled={
                !fromBranch ||
                !toBranch ||
                !productId ||
                !quantity ||
                fromBranch === toBranch ||
                mutation.isPending
              }
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending ? "Enregistrement…" : "Valider le transfert"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CountTab({ branchId }: { branchId?: number }) {
  const queryClient = useQueryClient();
  const [scanned, setScanned] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});

  // Le scan QR retourne typiquement une URL ou un code produit.
  // On essaie d'abord /products/scan?code= puis lookup local.
  const lookup = useMutation({
    mutationFn: async (code: string) => {
      try {
        const res = await apiGet<Product>(`/products/scan`, { code });
        return res.data;
      } catch {
        const res = await apiGet<Paginated<Product> | Product[]>("/products", {
          search: code,
          per_page: 1,
        });
        const list = extractList(res.data);
        return list[0] ?? null;
      }
    },
    onSuccess: (product) => {
      if (!product) {
        toast.error("Produit introuvable pour ce code");
        return;
      }
      setCounts((prev) => ({
        ...prev,
        [String(product.id)]: (prev[String(product.id)] ?? 0) + 1,
      }));
      setScanned("");
      toast.success(`${product.name} — compté`);
    },
    onError: () => toast.error("Scan impossible"),
  });

  const submit = useMutation({
    mutationFn: async () => {
      const items = Object.entries(counts).map(([product_id, quantity]) => ({
        product_id: Number(product_id),
        quantity,
      }));
      return apiPost("/inventory/counts", { branch_id: branchId, items });
    },
    onSuccess: () => {
      toast.success("Comptage enregistré");
      setCounts({});
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Enregistrement impossible"),
  });

  const totalLines = Object.keys(counts).length;
  const totalQty = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label>Scanner ou saisir le code produit (SKU / QR)</Label>
            <Input
              value={scanned}
              onChange={(e) => setScanned(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && scanned.trim()) {
                  lookup.mutate(scanned.trim());
                }
              }}
              placeholder="Scanner ici ou taper le SKU…"
              autoFocus
            />
          </div>
          <Button
            onClick={() => scanned.trim() && lookup.mutate(scanned.trim())}
            disabled={!scanned.trim() || lookup.isPending}
          >
            <ScanLine className="mr-2 h-4 w-4" /> Ajouter
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Pour un scan caméra complet, utilisez la page « Codes QR ».
        </p>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="flex items-center justify-between border-b p-3">
          <p className="text-sm font-medium">
            Produits comptés : {totalLines} ligne(s), {totalQty} unité(s)
          </p>
          <Button
            size="sm"
            disabled={totalLines === 0 || branchId == null || submit.isPending}
            onClick={() => submit.mutate()}
          >
            {submit.isPending ? "Enregistrement…" : "Enregistrer le comptage"}
          </Button>
        </div>
        {totalLines === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Aucun comptage"
              description="Scannez des produits pour les ajouter au comptage."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produit ID</TableHead>
                <TableHead>Quantité comptée</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(counts).map(([pid, qty]) => (
                <TableRow key={pid}>
                  <TableCell className="font-mono text-xs">#{pid}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      className="h-8 w-24"
                      value={qty}
                      onChange={(e) =>
                        setCounts((prev) => ({
                          ...prev,
                          [pid]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setCounts((prev) => {
                          const next = { ...prev };
                          delete next[pid];
                          return next;
                        })
                      }
                    >
                      Retirer
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
