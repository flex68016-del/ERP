import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";

import { apiDownloadCsv, apiGet } from "@/lib/api";
import type { ReportRow } from "@/lib/types";
import { PageHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/common";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const REPORTS = [
  { value: "sales", label: "Ventes par période" },
  { value: "sales-by-branch", label: "Ventes par agence" },
  { value: "sales-by-employee", label: "Ventes par employé" },
  { value: "top-products", label: "Produits les plus vendus" },
  { value: "slow-products", label: "Produits dormants" },
  { value: "inventory-valuation", label: "Valorisation du stock" },
  { value: "margins", label: "Marges commerciales" },
  { value: "receivables", label: "Créances clients" },
  { value: "payables", label: "Dettes fournisseurs" },
] as const;

type ReportKey = (typeof REPORTS)[number]["value"];

export function ReportsPage() {
  const [report, setReport] = useState<ReportKey>("sales");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [branchId, setBranchId] = useState<string>("all");

  const params: Record<string, string | number> = {};
  if (from) params.from = from;
  if (to) params.to = to;
  if (branchId !== "all") params.branch_id = branchId;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["report", report, params],
    queryFn: async () => {
      const res = await apiGet<ReportRow[]>(`/reports/${report}`, params);
      return res.data;
    },
  });

  const exportCsv = async () => {
    await apiDownloadCsv(`/reports/${report}`, params);
  };

  const rows = Array.isArray(data) ? data : [];
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  const isMoneyCol = (col: string) =>
    /total|amount|price|cost|margin|balance|revenue|value|solde|montant/i.test(col);

  return (
    <div>
      <PageHeader
        title="Rapports & Analytique"
        description="Statistiques commerciales et financières, exportables en CSV."
        actions={
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="report">Rapport</Label>
          <Select value={report} onValueChange={(v) => setReport(v as ReportKey)}>
            <SelectTrigger id="report">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPORTS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="from">Du</Label>
          <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">Au</Label>
          <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="branch">Agence</Label>
          <Input
            id="branch"
            type="number"
            placeholder="ID agence (optionnel)"
            value={branchId === "all" ? "" : branchId}
            onChange={(e) => setBranchId(e.target.value || "all")}
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="Aucune donnée" description="Ajustez les filtres ou la période." />
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((c) => (
                  <TableHead key={c}>{c.replace(/_/g, " ")}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, i) => (
                <TableRow key={i}>
                  {columns.map((c) => {
                    const v = row[c];
                    const numeric = typeof v === "number" || (typeof v === "string" && !isNaN(Number(v)) && v !== "");
                    return (
                      <TableCell key={c} className={isMoneyCol(c) ? "text-right" : ""}>
                        {v == null
                          ? "—"
                          : isMoneyCol(c) && numeric
                            ? formatMoney(v)
                            : String(v)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
