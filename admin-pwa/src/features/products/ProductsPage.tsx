import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Pencil, Plus, Search, Upload } from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiDelete, apiGet, apiPatch, apiPost, apiPut, ApiError } from "@/lib/api";
import { getToken } from "@/lib/api";
import type { Category, Paginated, Product } from "@/lib/types";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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

const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ??
  "http://localhost:8000/api/v1";

const schema = z.object({
  sku: z.string().min(1, "SKU requis"),
  name: z.string().min(1, "Nom requis"),
  brand: z.string().optional(),
  category_id: z.string().optional(),
  unit: z.string().optional(),
  purchase_price: z.string().optional(),
  sale_price: z.string().optional(),
  promo_price: z.string().optional(),
  min_stock: z.string().optional(),
  compatibility: z.string().optional(),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Category> | Category[]>("/categories");
      return extractList(res.data);
    },
    retry: false,
  });

  const productsQuery = useQuery({
    queryKey: ["products", debouncedSearch, categoryFilter],
    queryFn: async () => {
      const res = await apiGet<Paginated<Product> | Product[]>("/products", {
        search: debouncedSearch || undefined,
        category_id: categoryFilter !== "all" ? categoryFilter : undefined,
        per_page: 100,
      });
      return extractList(res.data);
    },
  });

  const products = productsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      sku: "",
      name: "",
      brand: "",
      category_id: "",
      unit: "pièce",
      purchase_price: "",
      sale_price: "",
      promo_price: "",
      min_stock: "",
      compatibility: "",
      description: "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const payload = {
        sku: values.sku,
        name: values.name,
        brand: values.brand || null,
        category_id: values.category_id ? Number(values.category_id) : null,
        unit: values.unit || null,
        purchase_price: values.purchase_price ? Number(values.purchase_price) : null,
        sale_price: values.sale_price ? Number(values.sale_price) : null,
        promo_price: values.promo_price ? Number(values.promo_price) : null,
        min_stock: values.min_stock ? Number(values.min_stock) : null,
        compatibility: values.compatibility
          ? values.compatibility.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        description: values.description || null,
      };
      if (editing) return apiPut<Product>(`/products/${editing.id}`, payload);
      return apiPost<Product>("/products", payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Produit modifié" : "Produit créé");
      queryClient.invalidateQueries({ queryKey: ["products"] });
      closeDialog();
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Échec de l'enregistrement"),
  });

  const toggleMutation = useMutation({
    mutationFn: (p: Product) =>
      apiPatch<Product>(`/products/${p.id}`, { is_active: !p.is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
    onError: () => toast.error("Action impossible"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiDelete(`/products/${id}`),
    onSuccess: () => {
      toast.success("Produit supprimé");
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Suppression impossible"),
  });

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const token = getToken();
      const res = await fetch(`${API_URL}/products/import`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new ApiError(res.status, payload?.message ?? "Import échoué");
      }
      return res.json() as Promise<{ message?: string }>;
    },
    onSuccess: (res) => {
      toast.success(res.message ?? "Import terminé");
      setImportOpen(false);
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Import échoué"),
  });

  function openCreate() {
    setEditing(null);
    form.reset({
      sku: "",
      name: "",
      brand: "",
      category_id: "",
      unit: "pièce",
      purchase_price: "",
      sale_price: "",
      promo_price: "",
      min_stock: "",
      compatibility: "",
      description: "",
    });
    setDialogOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    form.reset({
      sku: p.sku,
      name: p.name,
      brand: p.brand ?? "",
      category_id: p.category_id ? String(p.category_id) : "",
      unit: p.unit ?? "pièce",
      purchase_price: p.purchase_price != null ? String(p.purchase_price) : "",
      sale_price: p.sale_price != null ? String(p.sale_price) : "",
      promo_price: p.promo_price != null ? String(p.promo_price) : "",
      min_stock: p.min_stock != null ? String(p.min_stock) : "",
      compatibility: Array.isArray(p.compatibility)
        ? p.compatibility.join(", ")
        : typeof p.compatibility === "string"
          ? p.compatibility
          : "",
      description: p.description ?? "",
    });
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditing(null);
  }

  return (
    <div>
      <PageHeader
        title="Produits"
        description="Catalogue pièces détachées"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="mr-2 h-4 w-4" /> Import CSV
            </Button>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> Nouveau produit
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, SKU, marque…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="sm:w-56">
            <SelectValue placeholder="Toutes catégories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {productsQuery.isLoading ? (
        <TableSkeleton />
      ) : productsQuery.isError ? (
        <ErrorState onRetry={() => productsQuery.refetch()} />
      ) : products.length === 0 ? (
        <EmptyState
          title="Aucun produit"
          description="Ajoutez des produits ou importez un CSV."
          action={<Button onClick={openCreate}>Créer un produit</Button>}
        />
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Produit</TableHead>
                <TableHead>Marque</TableHead>
                <TableHead>Prix vente</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow
                  key={p.id}
                  className="cursor-pointer"
                  onClick={() => setDetailProduct(p)}
                >
                  <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.brand ?? "—"}</TableCell>
                  <TableCell>{formatMoney(p.sale_price)}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        (p.stock ?? 0) <= (p.min_stock ?? 0) ? "warning" : "secondary"
                      }
                    >
                      {p.stock ?? "—"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={p.is_active}
                      onCheckedChange={() => toggleMutation.mutate(p)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="Activer/désactiver"
                    />
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                      <Pencil className="mr-1 h-3.5 w-3.5" /> Modifier
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => {
                        if (window.confirm(`Supprimer « ${p.name} » ?`)) {
                          deleteMutation.mutate(p.id);
                        }
                      }}
                    >
                      Suppr.
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Fiche produit */}
      <Dialog
        open={!!detailProduct}
        onOpenChange={(o) => !o && setDetailProduct(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{detailProduct?.name}</DialogTitle>
            <DialogDescription>SKU : {detailProduct?.sku}</DialogDescription>
          </DialogHeader>
          {detailProduct ? (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Marque</dt>
              <dd>{detailProduct.brand ?? "—"}</dd>
              <dt className="text-muted-foreground">Catégorie</dt>
              <dd>{detailProduct.category?.name ?? "—"}</dd>
              <dt className="text-muted-foreground">Unité</dt>
              <dd>{detailProduct.unit ?? "—"}</dd>
              <dt className="text-muted-foreground">Prix achat</dt>
              <dd>{formatMoney(detailProduct.purchase_price)}</dd>
              <dt className="text-muted-foreground">Prix vente</dt>
              <dd className="font-semibold">{formatMoney(detailProduct.sale_price)}</dd>
              <dt className="text-muted-foreground">Prix promo</dt>
              <dd>{formatMoney(detailProduct.promo_price)}</dd>
              <dt className="text-muted-foreground">Stock min.</dt>
              <dd>{detailProduct.min_stock ?? "—"}</dd>
              <dt className="text-muted-foreground">Compatibilité</dt>
              <dd>
                {Array.isArray(detailProduct.compatibility)
                  ? detailProduct.compatibility.join(", ") || "—"
                  : detailProduct.compatibility ?? "—"}
              </dd>
              <dt className="col-span-2 text-muted-foreground">Description</dt>
              <dd className="col-span-2 whitespace-pre-wrap">
                {detailProduct.description ?? "—"}
              </dd>
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Création / édition */}
      <Dialog open={dialogOpen} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Modifier le produit" : "Nouveau produit"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Nom</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Marque</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Catégorie</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || undefined}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Aucune" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unité</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="min_stock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock minimum</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="purchase_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prix achat</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sale_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prix vente</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="promo_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prix promo</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="compatibility"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Compatibilité (séparée par des virgules)</FormLabel>
                    <FormControl>
                      <Input placeholder="Camion Mercedes Actros, Renault T, …" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={closeDialog}>
                  Annuler
                </Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Enregistrement…" : "Enregistrer"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Import CSV */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Importer des produits (CSV)</DialogTitle>
            <DialogDescription>
              Colonnes attendues : sku, name, brand, category, unit,
              purchase_price, sale_price, min_stock. Le fichier doit être au
              format CSV avec en-tête.
            </DialogDescription>
          </DialogHeader>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importMutation.mutate(file);
              e.target.value = "";
            }}
          />
          <Button
            variant="outline"
            className="w-full"
            disabled={importMutation.isPending}
            onClick={() => fileRef.current?.click()}
          >
            <Download className="mr-2 h-4 w-4" />
            {importMutation.isPending ? "Import en cours…" : "Choisir un fichier CSV"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
