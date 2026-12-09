import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  ChevronRight,
  CreditCard,
  FolderKanban,
  HardHat,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users,
  X,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  icon: 'dashboard' | 'customers' | 'projects' | 'payments' | 'profile';
}

interface AppShellProps {
  role: 'staff' | 'customer';
  userName: string;
  userSubtitle: string;
  navItems: NavItem[];
  activeNavId: string;
  breadcrumbs: { label: string; onClick?: () => void }[];
  onSelectNav: (id: string) => void;
  onLogout: () => void;
  onSwitchPortal: () => void;
  topAction?: React.ReactNode;
  children: React.ReactNode;
}

function NavIcon({ icon, className }: { icon: NavItem['icon']; className?: string }) {
  switch (icon) {
    case 'dashboard':
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case 'customers':
      return <Users className={className} aria-hidden="true" />;
    case 'projects':
      return <FolderKanban className={className} aria-hidden="true" />;
    case 'payments':
      return <CreditCard className={className} aria-hidden="true" />;
    case 'profile':
      return <UserCircle className={className} aria-hidden="true" />;
  }
}

export function AppShell({
  role,
  userName,
  userSubtitle,
  navItems,
  activeNavId,
  breadcrumbs,
  onSelectNav,
  onLogout,
  onSwitchPortal,
  topAction,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F2942] text-slate-100">
      {/* Brand Lockup */}
      <div className="border-b border-white/10 px-4 py-4">
        <div className="flex items-start justify-between gap-2">
          <div className="w-full space-y-2">
            {!logoError ? (
              <div className="rounded-xl bg-white px-3 py-2 flex items-center justify-center shadow-sm">
                <img
                  src="/assets/aistudio/logo_1ab7d765.png"
                  alt="World Wide Engineering & Constructions"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="h-12 w-auto object-contain"
                />
              </div>
            ) : (
              <div className="flex items-center gap-3 px-1">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white border border-white/15">
                  {role === 'staff' ? (
                    <HardHat className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div className="font-display text-sm font-bold tracking-tight text-white truncate">
                  WWEC Construction
                </div>
              </div>
            )}
            <div className="text-center text-[11px] font-medium text-slate-300">
              {role === 'staff' ? 'Staff Management Portal' : 'Customer Portal'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden shrink-0"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Primary navigation">
        {navItems.map((item) => {
          const isActive = item.id === activeNavId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectNav(item.id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white text-[#0F2942]'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <NavIcon
                icon={item.icon}
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0F2942]' : 'text-slate-300'}`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
          >
            <LogOut className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      {/* Company Footer */}
      <div className="border-t border-white/10 px-5 py-4">
        <p className="text-xs font-medium text-slate-200 truncate">
          World Wide Engineering
        </p>
        <p className="text-[11px] text-slate-400 truncate">
          & Constructions (Pvt) Ltd
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-slate-200">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0 overflow-hidden">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && (
                      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                    )}
                    {crumb.onClick && !isLast ? (
                      <button
                        type="button"
                        onClick={crumb.onClick}
                        className="font-medium text-slate-500 hover:text-[#0F2942] transition-colors truncate whitespace-nowrap"
                      >
                        {crumb.label}
                      </button>
                    ) : (
                      <span
                        className={`truncate whitespace-nowrap ${
                          isLast ? 'font-semibold text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {topAction}

            <button
              type="button"
              onClick={onSwitchPortal}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0F2942] transition-colors whitespace-nowrap shrink-0"
              title="Switch between Staff and Customer portal views"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Switch Portal</span>
            </button>

            <div className="hidden md:flex flex-col items-end pl-2 border-l border-slate-200">
              <span className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                {userName}
              </span>
              <span className="text-[11px] text-slate-500 whitespace-nowrap">
                {userSubtitle}
              </span>
            </div>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
