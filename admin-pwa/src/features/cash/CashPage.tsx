import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Lock, LockOpen, Plus } from "lucide-react";

import { apiGet, apiPost, ApiError } from "@/lib/api";
import type { CashMovement, CashSession, Paginated } from "@/lib/types";
import { useBranch } from "@/features/branches/branch-context";
import { PageHeader, EmptyState, ErrorState, TableSkeleton, KpiCard } from "@/components/common";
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

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function CashPage() {
  const { currentBranch } = useBranch();
  const branchId = currentBranch?.id;

  return (
    <div>
      <PageHeader
        title="Caisse"
        description={
          currentBranch
            ? `Sessions de caisse — ${currentBranch.name}`
            : "Sélectionnez une agence"
        }
      />
      {branchId == null ? (
        <EmptyState title="Agence requise" description="Sélectionnez une agence dans la barre supérieure." />
      ) : (
        <Tabs defaultValue="session">
          <TabsList className="mb-4">
            <TabsTrigger value="session">Session courante</TabsTrigger>
            <TabsTrigger value="history">Historique</TabsTrigger>
          </TabsList>
          <TabsContent value="session">
            <CurrentSession branchId={branchId} />
          </TabsContent>
          <TabsContent value="history">
            <SessionsHistory branchId={branchId} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function CurrentSession({ branchId }: { branchId: number }) {
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [closeDialog, setCloseDialog] = useState(false);
  const [moveDialog, setMoveDialog] = useState(false);
  const [opening, setOpening] = useState("");
  const [closing, setClosing] = useState("");
  const [moveType, setMoveType] = useState<"in" | "out">("in");
  const [moveAmount, setMoveAmount] = useState("");
  const [moveReason, setMoveReason] = useState("");

  const sessionsQuery = useQuery({
    queryKey: ["cash", "sessions", branchId],
    queryFn: async () => {
      const res = await apiGet<Paginated<CashSession> | CashSession[]>(
        "/cash/sessions",
        { branch_id: branchId, status: "open", per_page: 5 }
      );
      return extractList(res.data);
    },
  });

  const movementsQuery = useQuery({
    queryKey: ["cash", "movements", branchId],
    queryFn: async () => {
      const res = await apiGet<Paginated<CashMovement> | CashMovement[]>(
        "/cash/movements",
        { branch_id: branchId, per_page: 50 }
      );
      return extractList(res.data);
    },
    enabled: !!sessionsQuery.data?.length,
  });

  const openSession = sessionsQuery.data?.[0] ?? null;
  const movements = movementsQuery.data ?? [];

  const openMutation = useMutation({
    mutationFn: () =>
      apiPost("/cash/sessions", {
        branch_id: branchId,
        opening_amount: Number(opening),
      }),
    onSuccess: () => {
      toast.success("Caisse ouverte");
      setOpenDialog(false);
      setOpening("");
      queryClient.invalidateQueries({ queryKey: ["cash"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Ouverture impossible"),
  });

  const closeMutation = useMutation({
    mutationFn: () =>
      apiPost(`/cash/sessions/${openSession?.id}/close`, {
        closing_amount: Number(closing),
      }),
    onSuccess: () => {
      toast.success("Caisse clôturée");
      setCloseDialog(false);
      setClosing("");
      queryClient.invalidateQueries({ queryKey: ["cash"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Clôture impossible"),
  });

  const movementMutation = useMutation({
    mutationFn: () =>
      apiPost(`/cash/sessions/${openSession?.id}/movements`, {
        type: moveType,
        amount: Number(moveAmount),
        reason: moveReason || null,
      }),
    onSuccess: () => {
      toast.success("Mouvement enregistré");
      setMoveDialog(false);
      setMoveAmount("");
      setMoveReason("");
      queryClient.invalidateQueries({ queryKey: ["cash"] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Mouvement impossible"),
  });

  if (sessionsQuery.isLoading) return <TableSkeleton />;
  if (sessionsQuery.isError) return <ErrorState onRetry={() => sessionsQuery.refetch()} />;

  if (!openSession) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="Aucune caisse ouverte"
          description="Ouvrez une session de caisse pour commencer la journée."
          action={
            <Button onClick={() => setOpenDialog(true)}>
              <LockOpen className="mr-2 h-4 w-4" /> Ouvrir la caisse
            </Button>
          }
        />
        <OpenDialog
          open={openDialog}
          onClose={() => setOpenDialog(false)}
          opening={opening}
          setOpening={setOpening}
          pending={openMutation.isPending}
          onSubmit={() => openMutation.mutate()}
        />
      </div>
    );
  }

  const expected =
    Number(openSession.opening_amount ?? 0) +
    movements.reduce((s, m) => s + (m.type === "in" ? Number(m.amount) : -Number(m.amount)), 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Fond de caisse" value={formatMoney(openSession.opening_amount)} />
        <KpiCard label="Attendu en caisse" value={formatMoney(expected)} />
        <KpiCard
          label="Session"
          value={<Badge variant="success">Ouverte</Badge>}
          hint={`Depuis ${formatDate(openSession.opened_at ?? openSession.created_at)}`}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setMoveDialog(true)}>
          <Plus className="mr-2 h-4 w-4" /> Mouvement manuel
        </Button>
        <Button onClick={() => setCloseDialog(true)}>
          <Lock className="mr-2 h-4 w-4" /> Clôturer la caisse
        </Button>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="border-b p-3 text-sm font-medium">Mouvements de caisse</div>
        {movements.length === 0 ? (
          <div className="p-6">
            <EmptyState title="Aucun mouvement" description="Les ventes du POS alimenteront cette liste." />
          </div>
        ) : (
          <Table>
            <TableBody>
              {movements.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="whitespace-nowrap">{formatDate(m.created_at)}</TableCell>
                  <TableCell>
                    <Badge variant={m.type === "in" ? "success" : "destructive"}>
                      {m.type === "in" ? "Entrée" : "Sortie"}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatMoney(m.amount)}</TableCell>
                  <TableCell className="text-muted-foreground">{m.reason ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Dialog mouvement */}
      <Dialog open={moveDialog} onOpenChange={setMoveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mouvement de caisse</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={moveType} onValueChange={(v) => setMoveType(v as "in" | "out")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">Entrée (fond, dépôt…)</SelectItem>
                  <SelectItem value="out">Sortie (dépense, retrait…)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Montant</Label>
              <Input
                type="number"
                min="1"
                value={moveAmount}
                onChange={(e) => setMoveAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Motif</Label>
              <Input
                value={moveReason}
                onChange={(e) => setMoveReason(e.target.value)}
                placeholder="Objet du mouvement"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveDialog(false)}>
              Annuler
            </Button>
            <Button
              disabled={!moveAmount || !moveReason || movementMutation.isPending}
              onClick={() => movementMutation.mutate()}
            >
              {movementMutation.isPending ? "Enregistrement…" : "Valider"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog clôture */}
      <Dialog open={closeDialog} onOpenChange={setCloseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clôturer la caisse</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-md bg-muted p-3 text-sm">
              Montant attendu en caisse : <strong>{formatMoney(expected)}</strong>
            </div>
            <div className="space-y-2">
              <Label>Montant compté (cash réel)</Label>
              <Input
                type="number"
                min="0"
                value={closing}
                onChange={(e) => setClosing(e.target.value)}
                placeholder={String(expected)}
              />
            </div>
            {closing !== "" && Number.isFinite(Number(closing)) && (
              <p className="text-sm">
                Écart :{" "}
                <strong
                  className={
                    Number(closing) - expected === 0
                      ? "text-emerald-600"
                      : Number(closing) - expected < 0
                        ? "text-destructive"
                        : "text-amber-600"
                  }
                >
                  {formatMoney(Number(closing) - expected)}
                </strong>
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloseDialog(false)}>
              Annuler
            </Button>
            <Button
              disabled={!closing || closeMutation.isPending}
              onClick={() => closeMutation.mutate()}
            >
              {closeMutation.isPending ? "Clôture…" : "Clôturer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OpenDialog({
  open,
  onClose,
  opening,
  setOpening,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  opening: string;
  setOpening: (v: string) => void;
  pending: boolean;
  onSubmit: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ouvrir la caisse</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Fond de caisse (montant initial)</Label>
            <Input
              type="number"
              min="0"
              value={opening}
              onChange={(e) => setOpening(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button disabled={opening === "" || pending} onClick={onSubmit}>
            {pending ? "Ouverture…" : "Ouvrir"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SessionsHistory({ branchId }: { branchId: number }) {
  const query = useQuery({
    queryKey: ["cash", "sessions-history", branchId],
    queryFn: async () => {
      const res = await apiGet<Paginated<CashSession> | CashSession[]>(
        "/cash/sessions",
        { branch_id: branchId, per_page: 50 }
      );
      return extractList(res.data);
    },
  });

  if (query.isLoading) return <TableSkeleton />;
  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  const sessions = query.data ?? [];
  if (sessions.length === 0)
    return <EmptyState title="Aucune session" description="L'historique des caisses apparaîtra ici." />;

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ouverture</TableHead>
            <TableHead>Clôture</TableHead>
            <TableHead>Fond</TableHead>
            <TableHead>Compté</TableHead>
            <TableHead>Écart</TableHead>
            <TableHead>Statut</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="whitespace-nowrap">{formatDate(s.opened_at ?? s.created_at)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(s.closed_at)}</TableCell>
              <TableCell>{formatMoney(s.opening_amount)}</TableCell>
              <TableCell>{formatMoney(s.closing_amount)}</TableCell>
              <TableCell>
                {s.difference != null ? (
                  <span
                    className={
                      Number(s.difference) === 0
                        ? "text-emerald-600"
                        : Number(s.difference) < 0
                          ? "text-destructive"
                          : "text-amber-600"
                    }
                  >
                    {formatMoney(s.difference)}
                  </span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell>
                <Badge variant={s.status === "open" ? "success" : "secondary"}>
                  {s.status === "open" ? "Ouverte" : "Clôturée"}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
