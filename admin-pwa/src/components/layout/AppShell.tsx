import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar, MobileNav } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r bg-background lg:block">
        <Sidebar />
      </aside>

      <MobileNav open={navOpen} onClose={() => setNavOpen(false)} />

      <div className="flex min-h-screen flex-1 flex-col lg:pl-60">
        <Topbar onMenuClick={() => setNavOpen(true)} />
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
