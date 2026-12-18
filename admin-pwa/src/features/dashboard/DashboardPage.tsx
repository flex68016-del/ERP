import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  ClipboardList,
  PackageX,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { apiGet } from "@/lib/api";
import type { DashboardData } from "@/lib/types";
import { formatMoney } from "@/lib/utils";
import { PageHeader, KpiCard, EmptyState, ErrorState } from "@/components/common";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export function DashboardPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await apiGet<DashboardData>("/dashboard");
      return res.data;
    },
    retry: false,
  });

  const chartData = data?.sales_chart ?? [];
  const alerts = data?.alerts ?? [];

  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        description="Vue d'ensemble de l'activité"
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : isError || !data ? (
        <ErrorState
          message="Impossible de charger le tableau de bord. L'API est-elle démarrée ?"
          onRetry={() => refetch()}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Ventes du jour"
              value={formatMoney(data.sales_today ?? 0)}
              hint={`${data.sales_today_count ?? 0} vente(s)`}
              icon={<TrendingUp className="h-5 w-5" />}
            />
            <KpiCard
              label="Stock bas"
              value={data.low_stock_count ?? 0}
              tone={(data.low_stock_count ?? 0) > 0 ? "warning" : "default"}
              icon={<PackageX className="h-5 w-5" />}
            />
            <KpiCard
              label="Commandes en attente"
              value={data.pending_orders_count ?? 0}
              tone={(data.pending_orders_count ?? 0) > 0 ? "danger" : "default"}
              icon={<ClipboardList className="h-5 w-5" />}
            />
            <KpiCard
              label="Solde caisse"
              value={formatMoney(data.cash_balance ?? 0)}
              icon={<Banknote className="h-5 w-5" />}
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Ventes récentes</CardTitle>
                <CardDescription>Montant des ventes par jour</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                {chartData.length === 0 ? (
                  <EmptyState title="Aucune vente" description="Pas encore de données." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip
                        formatter={(v) => formatMoney(Number(v))}
                      />
                      <Bar dataKey="total" fill="#0f172a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Alertes
                </CardTitle>
              </CardHeader>
              <CardContent>
                {alerts.length === 0 ? (
                  <EmptyState
                    title="Aucune alerte"
                    description="Stock et commandes sous contrôle."
                  />
                ) : (
                  <ul className="space-y-3">
                    {alerts.map((a) => (
                      <li key={a.id} className="rounded-md border p-3 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="warning">{a.type}</Badge>
                          {a.created_at ? (
                            <span className="text-xs text-muted-foreground">
                              {formatDate(a.created_at)}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1">{a.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
