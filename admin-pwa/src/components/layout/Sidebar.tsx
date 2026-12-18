import { NavLink } from "react-router-dom";
import {
  Bell,
  Building2,
  Calculator,
  ClipboardList,
  FileBarChart,
  LayoutDashboard,
  Menu,
  Package,
  QrCode,
  ScrollText,
  ShoppingCart,
  Store,
  Users,
  Wallet,
  Warehouse,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/auth-context";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Tableau de bord", icon: LayoutDashboard, permission: "dashboard.view" },
  { to: "/pos", label: "Caisse (POS)", icon: ShoppingCart, permission: "pos.use" },
  { to: "/orders", label: "Commandes en ligne", icon: ClipboardList, permission: "orders.view" },
  { to: "/products", label: "Produits", icon: Package, permission: "products.view" },
  { to: "/inventory", label: "Inventaire", icon: Warehouse, permission: "inventory.view" },
  { to: "/qr", label: "Codes QR", icon: QrCode, permission: "inventory.view" },
  { to: "/customers", label: "Clients & Fournisseurs", icon: Users, permission: "customers.view" },
  { to: "/cash", label: "Caisse", icon: Wallet, permission: "cash.view" },
  { to: "/finance", label: "Finance", icon: Calculator, permission: "finance.view" },
  { to: "/reports", label: "Rapports", icon: FileBarChart, permission: "reports.view" },
  { to: "/branches", label: "Agences", icon: Building2, permission: "branches.manage" },
  { to: "/users", label: "Utilisateurs", icon: Users, permission: "users.manage" },
  { to: "/audit", label: "Audit", icon: ScrollText, permission: "audit.view" },
  { to: "/notifications", label: "Notifications", icon: Bell },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { hasPermission } = useAuth();
  const items = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <Store className="h-6 w-6 text-slate-900" />
        <div className="leading-tight">
          <p className="text-sm font-bold">CHIMACO</p>
          <p className="text-[11px] text-muted-foreground">Business Manager</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-64 bg-background shadow-xl">
        <button
          className="absolute right-2 top-2 rounded-md p-1 hover:bg-muted"
          onClick={onClose}
          aria-label="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
        <Sidebar onNavigate={onClose} />
      </div>
    </div>
  );
}

export function useMobileNav() {
  const [open, setOpen] = useState(false);
  return {
    open,
    openNav: () => setOpen(true),
    closeNav: () => setOpen(false),
  };
}
