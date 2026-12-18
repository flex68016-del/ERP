import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiGet, apiPost } from "@/lib/api";
import type { AppNotification, Paginated } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { useAuth } from "@/features/auth/auth-context";
import { useBranch } from "@/features/branches/branch-context";

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const { branches, currentBranch, setCurrentBranchId } = useBranch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: async () => {
      const res = await apiGet<Paginated<AppNotification> | AppNotification[]>(
        "/notifications",
        { per_page: 10 }
      );
      const payload = res.data;
      const list = Array.isArray(payload)
        ? payload
        : (payload as { data?: AppNotification[] })?.data ?? [];
      return list.filter((n) => !n.read_at).slice(0, 8);
    },
    refetchInterval: 60_000,
    retry: false,
  });

  const unreadCount = notifications?.length ?? 0;

  async function handleLogout() {
    await logout();
    toast.success("Déconnecté");
    navigate("/login", { replace: true });
  }

  async function markAllRead() {
    try {
      await apiPost("/notifications/read-all");
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    } catch {
      toast.error("Action impossible");
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
        aria-label="Ouvrir le menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="hidden items-center gap-2 sm:flex">
        <span className="text-xs text-muted-foreground">Agence :</span>
        <Select
          value={currentBranch ? String(currentBranch.id) : undefined}
          onValueChange={(v) => setCurrentBranchId(Number(v))}
          disabled={branches.length === 0}
        >
          <SelectTrigger className="h-8 w-48">
            <SelectValue placeholder="Toutes les agences" />
          </SelectTrigger>
          <SelectContent>
            {branches.map((b) => (
              <SelectItem key={b.id} value={String(b.id)}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              Notifications
              {unreadCount > 0 ? (
                <button
                  className="flex items-center gap-1 text-xs font-normal text-primary hover:underline"
                  onClick={markAllRead}
                >
                  <CheckCheck className="h-3 w-3" /> Tout marquer lu
                </button>
              ) : null}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {(notifications ?? []).length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                Aucune notification non lue.
              </p>
            ) : (
              notifications!.map((n) => (
                <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-0.5" asChild>
                  <Link to="/notifications" className="w-full">
                    <span className="text-sm font-medium">{n.title}</span>
                    {n.body ? (
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {n.body}
                      </span>
                    ) : null}
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(n.created_at)}
                    </span>
                  </Link>
                </DropdownMenuItem>
              ))
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/notifications" className="justify-center text-primary">
                Voir toutes les notifications
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2">
              <UserIcon className="h-4 w-4" />
              <span className="hidden max-w-32 truncate md:inline">
                {user?.name ?? "Utilisateur"}
              </span>
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="font-medium">{user?.name}</p>
              <p className="text-xs font-normal text-muted-foreground">
                {user?.email}
              </p>
              {user?.roles?.length ? (
                <p className="mt-1 text-xs font-normal text-primary">
                  {user.roles.join(", ")}
                </p>
              ) : null}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" /> Déconnexion
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
