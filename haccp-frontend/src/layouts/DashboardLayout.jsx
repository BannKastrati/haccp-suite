// src/layouts/DashboardLayout.jsx
import React, { useMemo, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Menu, X, LayoutDashboard, ShieldAlert, PlusCircle, Building2,
  ClipboardList, FileText, Search, LogOut, Users, // 👈 added Users
} from "lucide-react";
import { logout } from "../services/authService.js";
import NotificationBell from "../ui/NotificationBell.jsx"; // 🔔

export default function DashboardLayout() {
  const [open, setOpen] = useState(true);
  const nav = useNavigate();

  const me = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("me") || "{}"); }
    catch { return {}; }
  }, []);

  const roleLabel =
    Array.isArray(me.roles) && me.roles.length
      ? me.roles[0]
      : typeof me.roleLevel === "number"
        ? (me.roleLevel === 2 ? "Admin" : me.roleLevel === 1 ? "Verifier" : "Operator")
        : "";

  const rolesLower =
    Array.isArray(me.roles) && me.roles.length
      ? me.roles.map((r) => String(r).toLowerCase())
      : typeof me.roleLevel === "number"
        ? [me.roleLevel === 2 ? "admin" : me.roleLevel === 1 ? "verifier" : "operator"]
        : [];

  const canViewCompanies = rolesLower.includes("admin") || rolesLower.includes("verifier");
  const canViewSuppliers = rolesLower.includes("admin") || rolesLower.includes("verifier");
  const canViewPeople =
    rolesLower.includes("companyadmin") || rolesLower.includes("admin") || rolesLower.includes("verifier");

  // 🔑 nxjerr userId për NotificationBell
  const userId =
    (typeof me?.id === "number" && me.id) ||
    (typeof me?.userId === "number" && me.userId) ||
    (typeof me?.appUserId === "number" && me.appUserId) ||
    1; // fallback dev

  function signOut() {
    logout();
    nav("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--text)] flex">
      {/* Sidebar */}
      <aside
        className={`${open ? "w-64" : "w-16"} hidden md:flex flex-col transition-all duration-200 ease-in-out`}
        style={{ background: "linear-gradient(180deg, var(--sidebar-from, #13293D) 0%, var(--sidebar-to, #006494) 100%)" }}
      >
        {/* Brand */}
        <div className="h-14 flex items-center gap-2 px-4 border-b border-white/10 text-white">
          <div
            className="w-8 h-8 rounded-lg"
            style={{ background: "linear-gradient(135deg, #247BA0, #1B98E0)" }}
            title="HACCP Suite"
          />
          {open && <span className="font-semibold">HACCP Suite</span>}
        </div>

        {/* Nav */}
        <nav className="p-2 space-y-1 overflow-y-auto min-h-0">
          <SidebarLink to="/dashboard" open={open} icon={LayoutDashboard}>
            Dashboard
          </SidebarLink>

          <div className="px-2 pt-3 text-xs font-semibold uppercase tracking-wide text-white/60">
            Operations
          </div>
          <SidebarLink to="/hazards" open={open} icon={ShieldAlert}>
            Hazards
          </SidebarLink>
          <SidebarLink to="/hazards/new" open={open} icon={PlusCircle}>
            Add Hazard
          </SidebarLink>
          <SidebarLink to="/inventory" open={open} icon={ClipboardList}>
            Inventory
          </SidebarLink>

          {canViewCompanies && (
            <>
              <SidebarLink to="/companies" open={open} icon={Building2}>
                Companies
              </SidebarLink>
              <SidebarLink to="/companies/new" open={open} icon={PlusCircle}>
                Add Company
              </SidebarLink>
            </>
          )}

          {canViewSuppliers && (
            <SidebarLink to="/suppliers" open={open} icon={Building2}>
              Suppliers
            </SidebarLink>
          )}

          {/* People section */}
          {canViewPeople && (
            <>
              <div className="px-2 pt-3 text-xs font-semibold uppercase tracking-wide text-white/60">
                People
              </div>
              <SidebarLink to="/people" open={open} icon={Users}>
                People
              </SidebarLink>
              {(rolesLower.includes("companyadmin") || rolesLower.includes("admin")) && (
                <SidebarLink to="/people/new" open={open} icon={PlusCircle}>
                  Add Person
                </SidebarLink>
              )}
            </>
          )}

          <SidebarLink to="/ccp" open={open} icon={ClipboardList}>
            CCPs
          </SidebarLink>

          <div className="px-2 pt-3 text-xs font-semibold uppercase tracking-wide text-white/60">
            Monitoring
          </div>
          <SidebarLink to="/tasks/today" open={open} icon={ClipboardList}>
            Tasks (Today)
          </SidebarLink>
          <SidebarLink to="/templates" open={open} icon={FileText}>
            Templates
          </SidebarLink>
          <SidebarLink to="/checks/playground" open={open} icon={ClipboardList}>
            Checklist Playground
          </SidebarLink>
          <SidebarLink to="/checks/recent" open={open} icon={ClipboardList}>
            Checks (Recent)
          </SidebarLink>

          {/* Sign out */}
          <div className="pt-3 border-t border-white/10 mt-2" />
          {open && (
            <div className="px-2 pt-3 text-xs font-semibold uppercase tracking-wide text-white/60">
              Account
            </div>
          )}
          <button
            type="button"
            onClick={signOut}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm
              bg-red-600 hover:bg-red-700 text-white shadow-sm ring-1 ring-white/10 transition-colors
              ${open ? "" : "justify-center"}`}
            title="Sign out"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {open && <span className="truncate">Sign out</span>}
          </button>
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur shadow-sm">
          <div className="h-14 px-3 md:px-6 flex items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setOpen((v) => !v)}
                className="inline-flex md:hidden p-2 rounded-lg border bg-white hover:bg-[var(--brand-50)]"
                aria-label="Toggle sidebar"
                title="Toggle sidebar"
              >
                {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <span className="hidden md:inline text-sm text-[var(--muted)]">Dashboard</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2 rounded-xl ring-1 ring-black/5 bg-white px-3 py-2">
                <Search className="w-4 h-4 text-[var(--muted)]" />
                <input
                  id="siteSearch"
                  name="q"
                  autoComplete="off"
                  placeholder="Search hazards, CCPs, companies…"
                  className="outline-none text-sm w-56"
                />
              </div>

              {/* 🔔 Notifications dropdown */}
              <NotificationBell/>

              {/* tiny user badge */}
              <div className="hidden sm:flex items-center gap-2 rounded-xl bg-[var(--card)] px-3 py-2 ring-1 ring-black/5 shadow-sm">
                <div className="text-sm">
                  <span className="font-medium">{me.displayName || me.email || "User"}</span>
                  {roleLabel && <span className="text-[var(--muted)] ml-2 text-xs">{roleLabel}</span>}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Routed content */}
        <main className="flex-1 px-3 md:px-6 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarLink({ to, icon: Icon, open, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
          isActive ? "bg-white/10 text-white" : "text-white/80 hover:bg-white/5"
        } ${open ? "" : "justify-center"}`
      }
      end
    >
      <Icon className="w-4 h-4 shrink-0" />
      {open && <span className="truncate">{children}</span>}
    </NavLink>
  );
}
