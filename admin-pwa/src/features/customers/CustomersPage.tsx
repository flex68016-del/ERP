import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiDelete, apiGet, apiPost, apiPut, ApiError } from "@/lib/api";
import type { Customer, Paginated } from "@/lib/types";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { formatDate, formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const schema = z.object({
  name: z.string().min(1, "Nom requis"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function CustomersPage() {
  return (
    <div>
      <PageHeader
        title="Clients & Fournisseurs"
        description="Annuaire et historique des relations commerciales"
      />
      <Tabs defaultValue="customers">
        <TabsList className="mb-4">
          <TabsTrigger value="customers">Clients</TabsTrigger>
          <TabsTrigger value="suppliers">Fournisseurs</TabsTrigger>
        </TabsList>
        <TabsContent value="customers">
          <CustomerTab type="customer" title="Clients" />
        </TabsContent>
        <TabsContent value="suppliers">
          <CustomerTab type="supplier" title="Fournisseurs" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CustomerTab({ type, title }: { type: "customer" | "supplier"; title: string }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [detail, setDetail] = useState<Customer | null>(null);

  const query = useQuery({
    queryKey: ["customers", type, search],
    queryFn: async () => {
      const res = await apiGet<Paginated<Customer> | Customer[]>(
        type === "supplier" ? "/suppliers" : "/customers",
        { search: search || undefined, per_page: 100 }
      );
      return extractList(res.data);
    },
  });

  const items = query.data ?? [];

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", address: "" },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const payload = {
        name: values.name,
        email: values.email || null,
        phone: values.phone || null,
        address: values.address || null,
        type,
      };
      if (editing) {
        return type === "supplier"
          ? apiPut<Customer>(`/suppliers/${editing.id}`, payload)
          : apiPut<Customer>(`/customers/${editing.id}`, payload);
      }
      return type === "supplier"
        ? apiPost<Customer>("/suppliers", payload)
        : apiPost<Customer>("/customers", payload);
    },
    onSuccess: () => {
      toast.success(editing ? `${title.slice(0, -1)} modifié` : `${title.slice(0, -1)} créé`);
      queryClient.invalidateQueries({ queryKey: ["customers", type] });
      closeDialog();
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Échec de l'enregistrement"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      type === "supplier" ? apiDelete(`/suppliers/${id}`) : apiDelete(`/customers/${id}`),
    onSuccess: () => {
      toast.success("Supprimé");
      queryClient.invalidateQueries({ queryKey: ["customers", type] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Suppression impossible"),
  });

  function openCreate() {
    setEditing(null);
    form.reset({ name: "", email: "", phone: "", address: "" });
    setDialogOpen(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    form.reset({
      name: c.name,
      email: c.email ?? "",
      phone: c.phone ?? "",
      address: c.address ?? "",
    });
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Rechercher…"
          className="sm:max-w-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Nouveau
        </Button>
      </div>

      {query.isLoading ? (
        <TableSkeleton />
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title={`Aucun ${title.toLowerCase()}`} description="Créez la première fiche." />
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Téléphone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Solde</TableHead>
                <TableHead>Créé le</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((c) => (
                <TableRow key={c.id} className="cursor-pointer" onClick={() => setDetail(c)}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{c.phone ?? "—"}</TableCell>
                  <TableCell>{c.email ?? "—"}</TableCell>
                  <TableCell>{formatMoney(c.balance)}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(c.created_at)}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                      Modifier
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => {
                        if (window.confirm(`Supprimer « ${c.name} » ?`)) {
                          deleteMutation.mutate(c.id);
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

      {/* Fiche / historique */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{detail?.name}</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <p><span className="text-muted-foreground">Téléphone :</span> {detail.phone ?? "—"}</p>
                <p><span className="text-muted-foreground">Email :</span> {detail.email ?? "—"}</p>
                <p className="col-span-2">
                  <span className="text-muted-foreground">Adresse :</span> {detail.address ?? "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">Solde :</span>{" "}
                  <strong>{formatMoney(detail.balance)}</strong>
                </p>
                <p>
                  <span className="text-muted-foreground">Statut :</span>{" "}
                  <Badge variant={detail.is_active ? "success" : "secondary"}>
                    {detail.is_active ? "Actif" : "Inactif"}
                  </Badge>
                </p>
              </div>
              <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                L'historique des ventes / achats liés sera disponible via
                l'endpoint dédié une fois le backend en place.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Création / édition */}
      <Dialog open={dialogOpen} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? `Modifier le ${type === "supplier" ? "fournisseur" : "client"}` : `Nouveau ${type === "supplier" ? "fournisseur" : "client"}`}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
              className="space-y-4"
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom / Raison sociale</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Téléphone</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Adresse</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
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
    </div>
  );
}
