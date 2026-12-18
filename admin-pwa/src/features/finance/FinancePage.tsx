import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";

import { apiDownloadCsv, apiGet } from "@/lib/api";
import type { Account, BalanceRow, JournalEntry, Paginated } from "@/lib/types";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { formatDate, formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

function EntriesTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["journal-entries"],
    queryFn: async () => {
      const res = await apiGet<Paginated<JournalEntry> | JournalEntry[]>("/finance/journal-entries");
      return res.data;
    },
  });

  if (isLoading) return <TableSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  const entries = extractList(data ?? []);
  if (entries.length === 0)
    return <EmptyState title="Aucune écriture" description="Les écritures comptables apparaîtront ici." />;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Référence</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Description</TableHead>
          <TableHead className="text-right">Débit</TableHead>
          <TableHead className="text-right">Crédit</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((e) => (
          <TableRow key={e.id}>
            <TableCell className="font-mono text-xs">{e.reference ?? `#${e.id}`}</TableCell>
            <TableCell>{formatDate(e.date)}</TableCell>
            <TableCell className="max-w-xs truncate">{e.description ?? "—"}</TableCell>
            <TableCell className="text-right">{formatMoney(e.total_debit)}</TableCell>
            <TableCell className="text-right">{formatMoney(e.total_credit)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function AccountsTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Account> | Account[]>("/finance/accounts");
      return res.data;
    },
  });

  if (isLoading) return <TableSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  const accounts = extractList(data ?? []);
  if (accounts.length === 0)
    return <EmptyState title="Plan comptable vide" description="Le plan comptable OHADA sera initialisé côté serveur." />;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Compte</TableHead>
          <TableHead>Libellé</TableHead>
          <TableHead>Type</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.map((a) => (
          <TableRow key={a.id}>
            <TableCell className="font-mono">{a.code}</TableCell>
            <TableCell>{a.name}</TableCell>
            <TableCell>
              <Badge variant="outline">{a.type ?? "—"}</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function BalanceTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["trial-balance"],
    queryFn: async () => {
      const res = await apiGet<Paginated<BalanceRow> | BalanceRow[]>("/finance/trial-balance");
      return res.data;
    },
  });
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await apiDownloadCsv("/finance/trial-balance", { format: "csv" });
    } finally {
      setExporting(false);
    }
  };

  if (isLoading) return <TableSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  const rows = extractList(data ?? []);

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={exporting}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Balance vide" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Compte</TableHead>
              <TableHead>Libellé</TableHead>
              <TableHead className="text-right">Débit</TableHead>
              <TableHead className="text-right">Crédit</TableHead>
              <TableHead className="text-right">Solde</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={`${r.account_code}-${i}`}>
                <TableCell className="font-mono">{r.account_code}</TableCell>
                <TableCell>{r.account_name}</TableCell>
                <TableCell className="text-right">{formatMoney(r.debit)}</TableCell>
                <TableCell className="text-right">{formatMoney(r.credit)}</TableCell>
                <TableCell className="text-right font-medium">{formatMoney(r.balance)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

export function FinancePage() {
  return (
    <div>
      <PageHeader title="Finance & Comptabilité" description="Écritures, plan comptable OHADA et balance." />
      <Tabs defaultValue="entries">
        <TabsList>
          <TabsTrigger value="entries">Journal</TabsTrigger>
          <TabsTrigger value="accounts">Plan comptable</TabsTrigger>
          <TabsTrigger value="balance">Balance</TabsTrigger>
        </TabsList>
        <TabsContent value="entries" className="mt-4">
          <EntriesTab />
        </TabsContent>
        <TabsContent value="accounts" className="mt-4">
          <AccountsTab />
        </TabsContent>
        <TabsContent value="balance" className="mt-4">
          <BalanceTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
