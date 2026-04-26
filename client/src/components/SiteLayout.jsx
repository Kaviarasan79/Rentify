import { Link, NavLink, Outlet } from 'react-router-dom';
import { Bell, Plus, Search, Menu, LogOut, LayoutDashboard, MessageSquare, Shield, UserCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const navLinkClass = ({ isActive }) =>
  [
    'rounded-full px-4 py-2 text-sm font-semibold transition',
    isActive ? 'bg-ink text-white shadow-soft' : 'text-slate-600 hover:bg-white hover:text-ink'
  ].join(' ');

export function SiteLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = useMemo(
    () => [
      { to: '/browse', label: 'Explore', icon: Search },
      { to: '/items/new', label: 'List Item', icon: Plus, auth: true },
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, auth: true },
      { to: '/messages', label: 'Messages', icon: MessageSquare, auth: true },
      { to: '/admin', label: 'Admin', icon: Shield, auth: true, admin: true }
    ],
    []
  );

  const visibleLinks = links.filter(link => {
    if (!link.auth) return true;
    if (!user) return false;
    if (link.admin) return user.role === 'admin';
    return true;
  });

  return (
    <div className="min-h-screen bg-hero-surface text-ink">
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-white shadow-soft">
              <span className="font-display text-xl">R</span>
            </div>
            <div>
              <div className="font-display text-xl">Rentify</div>
              <div className="text-xs text-slate-500">Borrow beautifully</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            {visibleLinks.map(link => {
              const Icon = link.icon;
              return (
                <NavLink key={link.to} to={link.to} className={navLinkClass}>
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {link.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-full border border-sand bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                >
                  <UserCircle2 className="h-4 w-4" />
                  {user.name}
                </Link>
                <button
                  onClick={logout}
                  className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-900"
                >
                  <span className="inline-flex items-center gap-2">
                    <LogOut className="h-4 w-4" />
                    Logout
                  </span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-soft"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(open => !open)}
            className="rounded-full border border-sand bg-white p-3 text-slate-700 shadow-sm md:hidden"
            aria-label="Toggle menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {mobileOpen ? (
          <div className="border-t border-sand bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {visibleLinks.map(link => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={navLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {link.label}
                    </span>
                  </NavLink>
                );
              })}
              {user ? (
                <button
                  onClick={logout}
                  className="mt-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white"
                >
                  Logout
                </button>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link to="/login" className="rounded-full border border-sand px-4 py-3 text-center text-sm font-semibold">
                    Login
                  </Link>
                  <Link to="/register" className="rounded-full bg-ink px-4 py-3 text-center text-sm font-semibold text-white">
                    Join
                  </Link>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="border-t border-white/70 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Rentify helps people share underused items instead of buying more.</p>
          <div className="flex items-center gap-4">
            <Link to="/browse" className="hover:text-ink">
              Browse
            </Link>
            <Link to="/dashboard" className="hover:text-ink">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
