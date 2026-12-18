import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import type { Branch, Paginated, User } from "@/lib/types";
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
import { ApiError } from "@/lib/api";

const ROLES = [
  { value: "admin", label: "Administrateur" },
  { value: "manager", label: "Manager" },
  { value: "cashier", label: "Caissier" },
  { value: "stockist", label: "Gestionnaire de stock" },
  { value: "accountant", label: "Comptable" },
  { value: "viewer", label: "Consultation" },
];

const schema = z.object({
  name: z.string().min(1, "Nom requis"),
  email: z.string().email("Email invalide"),
  phone: z.string().optional(),
  password: z.string().min(8, "8 caractères minimum").optional().or(z.literal("")),
  role: z.string().min(1, "Rôle requis"),
  branch_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function UsersPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await apiGet<Paginated<User> | User[]>("/users", {
        per_page: 100,
      });
      return extractList(res.data);
    },
  });

  const branchesQuery = useQuery({
    queryKey: ["branches", "all"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Branch> | Branch[]>("/branches", {
        per_page: 100,
      });
      return extractList(res.data);
    },
  });

  const users = usersQuery.data ?? [];
  const branches = branchesQuery.data ?? [];

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", password: "", role: "cashier", branch_id: "" },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const payload: Record<string, unknown> = {
        name: values.name,
        email: values.email,
        phone: values.phone || null,
        role: values.role,
        branch_id: values.branch_id ? Number(values.branch_id) : null,
      };
      if (values.password) payload.password = values.password;
      if (editing) return apiPut<User>(`/users/${editing.id}`, payload);
      return apiPost<User>("/users", { ...payload, password: values.password });
    },
    onSuccess: () => {
      toast.success(editing ? "Utilisateur modifié" : "Utilisateur créé");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      closeDialog();
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Échec de l'enregistrement"),
  });

  const toggleMutation = useMutation({
    mutationFn: (u: User) =>
      apiPatch<User>(`/users/${u.id}`, { is_active: !u.is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
    onError: () => toast.error("Action impossible"),
  });

  function openCreate() {
    setEditing(null);
    form.reset({ name: "", email: "", phone: "", password: "", role: "cashier", branch_id: "" });
    setDialogOpen(true);
  }

  function openEdit(u: User) {
    setEditing(u);
    form.reset({
      name: u.name,
      email: u.email,
      phone: u.phone ?? "",
      password: "",
      role: u.roles?.[0] ?? "viewer",
      branch_id: u.branch_id ? String(u.branch_id) : "",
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
        title="Utilisateurs"
        description="Comptes et rôles de l'équipe"
        actions={
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" /> Nouvel utilisateur
          </Button>
        }
      />

      {usersQuery.isLoading ? (
        <TableSkeleton />
      ) : usersQuery.isError ? (
        <ErrorState onRetry={() => usersQuery.refetch()} />
      ) : users.length === 0 ? (
        <EmptyState
          title="Aucun utilisateur"
          description="Créez le premier compte utilisateur."
          action={<Button onClick={openCreate}>Créer un utilisateur</Button>}
        />
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Agence</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    {u.roles?.length ? (
                      <Badge variant="secondary">{u.roles.join(", ")}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{u.branch?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Switch
                      checked={u.is_active}
                      onCheckedChange={() => toggleMutation.mutate(u)}
                      aria-label="Activer/désactiver"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(u)}>
                      Modifier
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
            <DialogTitle>
              {editing ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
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
                    <FormLabel>Nom complet</FormLabel>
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
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {editing ? "Nouveau mot de passe" : "Mot de passe"}
                      </FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rôle</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Rôle" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ROLES.map((r) => (
                            <SelectItem key={r.value} value={r.value}>
                              {r.label}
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
                  name="branch_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Agence</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Aucune" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {branches.map((b) => (
                            <SelectItem key={b.id} value={String(b.id)}>
                              {b.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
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
