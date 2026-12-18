import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { apiGet } from "@/lib/api";
import type { AuditLog, Paginated } from "@/lib/types";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { formatDate } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

export function AuditPage() {
  const [action, setAction] = useState("");
  const [userId, setUserId] = useState("");

  const params: Record<string, string | number> = {};
  if (action) params.action = action;
  if (userId) params.user_id = userId;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["audit-logs", params],
    queryFn: async () => {
      const res = await apiGet<Paginated<AuditLog> | AuditLog[]>("/audit-logs", params);
      return res.data;
    },
  });

  const logs = extractList(data ?? []);

  return (
    <div>
      <PageHeader title="Journal d'audit" description="Traçabilité des opérations sensibles." />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:w-1/2">
        <div className="space-y-1">
          <Label htmlFor="action">Action</Label>
          <Input
            id="action"
            placeholder="ex. sale.created, product.updated"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="user">ID utilisateur</Label>
          <Input
            id="user"
            type="number"
            placeholder="ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : logs.length === 0 ? (
        <EmptyState title="Aucun événement" description="Le journal d'audit est vide pour ces filtres." />
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Agence</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Objet</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap text-xs">{formatDate(l.created_at)}</TableCell>
                  <TableCell>{l.user?.name ?? `#${l.user_id ?? "?"}`}</TableCell>
                  <TableCell>{l.branch?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-xs">
                      {l.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {l.auditable_type ? `${l.auditable_type}#${l.auditable_id ?? "?"}` : "—"}
                  </TableCell>
                  <TableCell className="text-xs">{l.ip_address ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
