import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "@/lib/api";
import type { Branch, Paginated } from "@/lib/types";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
import { ApiError } from "@/lib/api";

const schema = z.object({
  code: z.string().min(1, "Code requis").max(20),
  name: z.string().min(1, "Nom requis"),
  address: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export function BranchesPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["branches", "all"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Branch> | Branch[]>("/branches", {
        per_page: 100,
      });
      const payload = res.data;
      if (Array.isArray(payload)) return payload;
      const inner = (payload as { data?: Branch[] })?.data;
      return Array.isArray(inner) ? inner : [];
    },
  });

  const branches = data ?? [];

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: "", name: "", address: "", city: "", phone: "", email: "" },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      if (editing) {
        return apiPut<Branch>(`/branches/${editing.id}`, values);
      }
      return apiPost<Branch>("/branches", values);
    },
    onSuccess: () => {
      toast.success(editing ? "Agence modifiée" : "Agence créée");
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      closeDialog();
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Échec de l'enregistrement"),
  });

  const toggleMutation = useMutation({
    mutationFn: (b: Branch) =>
      apiPatch<Branch>(`/branches/${b.id}`, { is_active: !b.is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["branches"] }),
    onError: () => toast.error("Action impossible"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiDelete(`/branches/${id}`),
    onSuccess: () => {
      toast.success("Agence supprimée");
      queryClient.invalidateQueries({ queryKey: ["branches"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Suppression impossible"),
  });

  function openCreate() {
    setEditing(null);
    form.reset({ code: "", name: "", address: "", city: "", phone: "", email: "" });
    setDialogOpen(true);
  }

  function openEdit(b: Branch) {
    setEditing(b);
    form.reset({
      code: b.code,
      name: b.name,
      address: b.address ?? "",
      city: b.city ?? "",
      phone: b.phone ?? "",
      email: b.email ?? "",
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
        title="Agences"
        description="Sites et points de vente CHIMACO"
        actions={
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" /> Nouvelle agence
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : branches.length === 0 ? (
        <EmptyState
          title="Aucune agence"
          description="Créez votre première agence."
          action={<Button onClick={openCreate}>Créer une agence</Button>}
        />
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Nom</TableHead>
                <TableHead>Ville</TableHead>
                <TableHead>Téléphone</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {branches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs">{b.code}</TableCell>
                  <TableCell className="font-medium">
                    {b.name}
                    {b.is_headquarters ? (
                      <Badge variant="info" className="ml-2">Siège</Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>{b.city ?? "—"}</TableCell>
                  <TableCell>{b.phone ?? "—"}</TableCell>
                  <TableCell>
                    <Switch
                      checked={b.is_active}
                      onCheckedChange={() => toggleMutation.mutate(b)}
                      aria-label="Activer/désactiver"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(b)}>
                      Modifier
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => {
                        if (window.confirm(`Supprimer l'agence « ${b.name} » ?`)) {
                          deleteMutation.mutate(b.id);
                        }
                      }}
                    >
                      Supprimer
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier l'agence" : "Nouvelle agence"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code</FormLabel>
                      <FormControl>
                        <Input placeholder="LOM-01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nom</FormLabel>
                      <FormControl>
                        <Input placeholder="Agence Lomé Centre" {...field} />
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
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ville</FormLabel>
                      <FormControl>
                        <Input placeholder="Lomé" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
              </div>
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
