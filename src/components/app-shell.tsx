import { Link, useRouterState } from "@tanstack/react-router";
import { Activity, Bell, BarChart3, GitCompareArrows, Search, Settings, User } from "lucide-react";
import type { ReactNode } from "react";

const navItems = [
  { to: "/", label: "DASHBOARD", icon: Activity },
  { to: "/compare", label: "COMPARE", icon: GitCompareArrows },
];

export function TopNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="sticky top-0 z-50 border-b border-outline-variant/30 bg-surface-lowest/80 backdrop-blur-md">
      <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-gutter py-md">
        <div className="flex min-w-0 items-center gap-xl">
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" aria-hidden />
            <span className="truncate font-mono text-xl font-bold uppercase tracking-tighter">
              Analyst<span className="text-primary">Pro</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-lg md:flex">
            {navItems.map(({ to, label }) => {
              const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={
                    active
                      ? "border-b border-primary py-1 font-mono text-sm tracking-widest text-primary"
                      : "px-2 py-1 font-mono text-sm tracking-widest text-on-surface-variant/70 transition-colors hover:text-on-surface"
                  }
                >
                  {label}
                </Link>
              );
            })}
            <span className="cursor-not-allowed px-2 py-1 font-mono text-sm tracking-widest text-on-surface-variant/30">
              MATCHES
            </span>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-md">
          <Bell className="hidden h-5 w-5 text-on-surface-variant transition-colors hover:text-primary sm:block" />
          <Settings className="hidden h-5 w-5 text-on-surface-variant transition-colors hover:text-primary sm:block" />
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/30 bg-primary-container/20">
            <User className="h-4 w-4 text-primary" />
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const items = [
    { to: "/", label: "DASH", icon: Activity },
    { to: "/compare", label: "CMPR", icon: GitCompareArrows },
  ];

  return (
    <nav className="sticky bottom-0 z-40 flex border-t border-outline-variant/40 bg-surface-lowest/95 backdrop-blur-md md:hidden">
      {items.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
        return (
          <Link
            key={to}
            to={to}
            className={`flex flex-1 flex-col items-center gap-1 py-3 font-mono text-[10px] tracking-widest ${
              active ? "text-primary" : "text-on-surface-variant/60"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
      <span className="flex flex-1 flex-col items-center gap-1 py-3 font-mono text-[10px] tracking-widest text-on-surface-variant/30">
        <Search className="h-4 w-4" />
        SCOUT
      </span>
    </nav>
  );
}

export function AppShell({ children, grid = false }: { children: ReactNode; grid?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopNav />
      <main
        className={`relative flex-1 overflow-hidden ${grid ? "grid-bg" : "data-viz-bg"}`}
      >
        <div className="scanline" aria-hidden />
        {children}
      </main>
      <SiteFooter />
      <MobileTabBar />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-outline-variant/30 bg-surface-lowest">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-gutter py-lg font-mono text-[10px] uppercase tracking-widest text-on-surface-variant/40 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-on-surface-variant/70">ANALYST_PRO // CORE_SYSTEM</p>
          <p>© 2026 PRECISION_DATA_CORP. [ALL_RIGHTS_RESERVED]</p>
        </div>
        <div className="flex flex-wrap gap-lg">
          <span>PRIVACY_PROT</span>
          <span>TERMS_EXEC</span>
          <span>API_ENDPOINTS</span>
          <span>SYSTEM_SUPPORT</span>
        </div>
      </div>
    </footer>
  );
}
