import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Printer, ScanLine } from "lucide-react";
import QRCode from "qrcode";
import { Scanner } from "@yudiel/react-qr-scanner";

import { apiGet } from "@/lib/api";
import type { Paginated, Product } from "@/lib/types";
import { PageHeader, EmptyState } from "@/components/common";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function extractList<T>(payload: Paginated<T> | T[]): T[] {
  if (Array.isArray(payload)) return payload;
  const inner = (payload as { data?: T[] })?.data;
  return Array.isArray(inner) ? inner : [];
}

interface LabelItem {
  product: Product;
  qty: number;
  qrDataUrl: string;
}

export function QrPage() {
  return (
    <div>
      <PageHeader
        title="Codes QR"
        description="Scan de produits et génération d'étiquettes"
      />
      <Tabs defaultValue="scan">
        <TabsList className="mb-4">
          <TabsTrigger value="scan">
            <ScanLine className="mr-2 h-4 w-4" /> Scanner
          </TabsTrigger>
          <TabsTrigger value="labels">Générer des étiquettes</TabsTrigger>
        </TabsList>
        <TabsContent value="scan">
          <ScannerTab />
        </TabsContent>
        <TabsContent value="labels">
          <LabelsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ScannerTab() {
  const [result, setResult] = useState<Product | null>(null);
  const [lastCode, setLastCode] = useState("");

  const lookup = useMutation({
    mutationFn: async (code: string) => {
      // Le backend expose /api/v1/products/scan?code= (QR → produit)
      const res = await apiGet<Product>("/products/scan", { code });
      return res.data;
    },
    onSuccess: (p) => {
      setResult(p);
      toast.success(`Produit : ${p.name}`);
    },
    onError: () => {
      toast.error("Code non reconnu");
      setResult(null);
    },
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Scanner un code</CardTitle>
          <CardDescription>
            Pointez la caméra sur le QR d'un produit ou d'une unité.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg">
            <Scanner
              onScan={(codes) => {
                const raw = codes[0]?.rawValue;
                if (raw && raw !== lastCode) {
                  setLastCode(raw);
                  lookup.mutate(raw);
                }
              }}
              onError={() => {
                /* caméra indisponible : on ignore */
              }}
              styles={{ container: { width: "100%" } }}
            />
          </div>
          <div className="mt-3 flex gap-2">
            <Input
              placeholder="Ou saisir le code manuellement"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const v = e.currentTarget.value.trim();
                  if (v) {
                    setLastCode(v);
                    lookup.mutate(v);
                  }
                }
              }}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Résultat</CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Nom</dt>
                <dd className="font-medium">{result.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">SKU</dt>
                <dd className="font-mono text-xs">{result.sku}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Marque</dt>
                <dd>{result.brand ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Prix vente</dt>
                <dd className="font-semibold">{formatMoney(result.sale_price)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Statut</dt>
                <dd>
                  <Badge variant={result.is_active ? "success" : "secondary"}>
                    {result.is_active ? "Actif" : "Inactif"}
                  </Badge>
                </dd>
              </div>
            </dl>
          ) : (
            <EmptyState
              title="Aucun scan"
              description="Le produit scanné apparaîtra ici."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function LabelsTab() {
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [labels, setLabels] = useState<LabelItem[]>([]);
  const [generating, setGenerating] = useState(false);

  const productsQuery = useQuery({
    queryKey: ["products", "qr-labels"],
    queryFn: async () => {
      const res = await apiGet<Paginated<Product> | Product[]>("/products", {
        per_page: 200,
      });
      return extractList(res.data).filter((p) => p.is_active);
    },
  });
  const products = productsQuery.data ?? [];

  const selectedIds = Object.keys(selected)
    .map(Number)
    .filter((id) => (selected[id] ?? 0) > 0);

  async function generate() {
    setGenerating(true);
    const items: LabelItem[] = [];
    for (const id of selectedIds) {
      const p = products.find((x) => x.id === id);
      if (!p) continue;
      const qty = selected[id] ?? 1;
      // QR encode l'URL canonique produit (scan → /products/scan)
      const payload = `${window.location.origin}/p/${p.sku}`;
      const dataUrl = await QRCode.toDataURL(payload, { width: 200, margin: 1 });
      for (let i = 0; i < qty; i++) {
        items.push({ product: p, qty, qrDataUrl: dataUrl });
      }
    }
    setLabels(items);
    setGenerating(false);
    if (items.length === 0) toast.info("Aucune étiquette à générer");
  }

  function printLabels() {
    window.print();
  }

  const previewMemo = useMemo(() => labels.slice(0, 12), [labels]);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Sélection des produits</CardTitle>
          <CardDescription>Quantité d'étiquettes par produit.</CardDescription>
        </CardHeader>
        <CardContent className="max-h-[60vh] space-y-2 overflow-y-auto">
          {products.length === 0 ? (
            <EmptyState title="Aucun produit" />
          ) : (
            products.map((p) => (
              <div key={p.id} className="flex items-center gap-2 text-sm">
                <span className="flex-1 truncate">
                  {p.sku} — {p.name}
                </span>
                <Input
                  type="number"
                  min="0"
                  className="h-8 w-16"
                  value={selected[p.id] ?? 0}
                  onChange={(e) =>
                    setSelected((prev) => ({
                      ...prev,
                      [p.id]: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
              </div>
            ))
          )}
          <div className="flex gap-2 pt-3">
            <Button onClick={generate} disabled={selectedIds.length === 0 || generating}>
              Générer
            </Button>
            <Button
              variant="outline"
              onClick={printLabels}
              disabled={labels.length === 0}
            >
              <Printer className="mr-2 h-4 w-4" /> Imprimer
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Aperçu des étiquettes</CardTitle>
          <CardDescription>
            {labels.length} étiquette(s) — format 50×30 mm, imprimante thermique
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div id="print-area">
            <div className="label-sheet">
              {(labels.length > 0 ? labels : previewMemo).map((item, i) => (
                <div key={i} className="label">
                  <img src={item.qrDataUrl} alt={`QR ${item.product.sku}`} />
                  <p style={{ fontWeight: 700, fontSize: "10px" }}>
                    {item.product.name}
                  </p>
                  <p style={{ fontSize: "9px" }}>{item.product.sku}</p>
                  <p style={{ fontSize: "9px" }}>{formatMoney(item.product.sale_price)}</p>
                </div>
              ))}
              {labels.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Sélectionnez des produits puis cliquez sur « Générer ».
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
