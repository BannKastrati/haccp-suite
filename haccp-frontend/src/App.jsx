// src/App.jsx
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { ToasterProvider } from "./ui/Toaster.jsx";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProtectedRoute from "./ui/ProtectedRoute.jsx";

import HazardsListPage from "./pages/HazardsListPage.jsx";
import HazardCreatePage from "./pages/HazardCreatePage.jsx";
import HazardEditPage from "./pages/HazardEditPage.jsx";

import CompaniesListPage from "./pages/CompaniesListPage.jsx";
import CompanyCreatePage from "./pages/CompanyCreatePage.jsx";
import CompanyDetailsPage from "./pages/CompanyDetailsPage.jsx";
import CompanyEditPage from "./pages/CompanyEditPage.jsx";

import CcpsListPage from "./pages/CcpsListPage.jsx";
import CcpEditPage from "./pages/CcpEditPage.jsx";
import CcpDetailsPage from "./pages/CcpDetailsPage.jsx";

import TasksTodayPage from "./pages/TasksTodayPage.jsx";
import TemplatesListPage from "./pages/TemplatesListPage.jsx";
import TemplateEditPage from "./pages/TemplateEditPage.jsx";

import AdminUsersPage from "./pages/AdminUsersPage.jsx";

import SuppliersListPage from "./pages/SuppliersListPage.jsx";
import SupplierCreatePage from "./pages/SupplierCreatePage.jsx";
import SupplierEditPage from "./pages/SupplierEditPage.jsx";
import SupplierDetailsPage from "./pages/SupplierDetailsPage.jsx";

import InventoryListPage from "./pages/InventoryListPage.jsx";
import InventoryCreatePage from "./pages/InventoryCreatePage.jsx";
import InventoryEditPage from "./pages/InventoryEditPage.jsx";

import ChecklistRunPlaygroundPage from "./pages/ChecklistRunPlaygroundPage.jsx";
import ChecksRecentPage from "./pages/ChecksRecentPage.jsx";
import CheckRunDetailsPage from "./pages/CheckRunDetailsPage.jsx";

import PeopleListPage from "./pages/PeopleListPage.jsx";
import PeopleCreatePage from "./pages/PeopleCreatePage.jsx";


// ✅ NEW: Dev exports page
import ExportsDev from "./pages/ExportsDev.jsx";

/* ---------------- Role guard (JWT-based) ---------------- */

function getRoleNames() {
  const meRaw = localStorage.getItem("me");
  if (!meRaw) return [];
  try {
    const me = JSON.parse(meRaw);
    if (Array.isArray(me.roles) && me.roles.length) {
      return me.roles.map((r) => String(r).toLowerCase());
    }
    if (typeof me.roleLevel === "number") {
      if (me.roleLevel === 2) return ["admin"];
      if (me.roleLevel === 1) return ["verifier"];
      return ["operator"];
    }
  } catch {
    // ignore parse errors
  }
  return [];
}

function Guard({ allow, children }) {
  const roles = getRoleNames();
  const allowed = roles.some((r) => allow.includes(r));
  if (!allowed) return <Navigate to="/dashboard" replace />;
  return children;
}

/* ------------------------------------------------------- */

export default function App() {
  return (
    <ToasterProvider>
      <Routes>
        {/* Public route */}
        <Route path="/login" element={<LoginPage />} />

        {/* Everything else renders inside the protected dashboard shell */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<DashboardPage />} />

          {/* Hazards */}
          <Route path="hazards" element={<HazardsListPage />} />
          <Route path="hazards/new" element={<HazardCreatePage />} />
          <Route path="hazards/:id/edit" element={<HazardEditPage />} />

          {/* Companies */}
          <Route
            path="companies"
            element={
              <Guard allow={["admin", "verifier"]}>
                <CompaniesListPage />
              </Guard>
            }
          />
          <Route
            path="companies/new"
            element={
              <Guard allow={["admin", "verifier"]}>
                <CompanyCreatePage />
              </Guard>
            }
          />
          <Route
            path="companies/:id"
            element={
              <Guard allow={["admin", "verifier"]}>
                <CompanyDetailsPage />
              </Guard>
            }
          />
          <Route
            path="companies/:id/edit"
            element={
              <Guard allow={["admin", "verifier"]}>
                <CompanyEditPage />
              </Guard>
            }
          />

          {/* CCPs */}
          <Route path="ccp" element={<CcpsListPage />} />
          <Route path="ccp/new" element={<CcpEditPage />} />
          <Route path="ccp/:id/edit" element={<CcpEditPage />} />
          <Route path="ccp/:id" element={<CcpDetailsPage />} />

          {/* Monitoring */}
          <Route path="tasks/today" element={<TasksTodayPage />} />

          {/* Templates */}
          <Route path="templates" element={<TemplatesListPage />} />
          <Route path="templates/new" element={<TemplateEditPage />} />
          <Route path="templates/:id/edit" element={<TemplateEditPage />} />

          {/* Suppliers */}
          <Route
            path="suppliers"
            element={
              <Guard allow={["admin", "verifier"]}>
                <SuppliersListPage />
              </Guard>
            }
          />
          <Route
            path="suppliers/new"
            element={
              <Guard allow={["admin"]}>
                <SupplierCreatePage />
              </Guard>
            }
          />
          <Route
            path="suppliers/:id"
            element={
              <Guard allow={["admin", "verifier"]}>
                <SupplierDetailsPage />
              </Guard>
            }
          />
          <Route
            path="suppliers/:id/edit"
            element={
              <Guard allow={["admin"]}>
                <SupplierEditPage />
              </Guard>
            }
          />

          {/* Inventory */}
          <Route
            path="inventory"
            element={
              <Guard allow={["admin", "verifier", "companyadmin", "operator"]}>
                <InventoryListPage />
              </Guard>
            }
          />
          <Route
            path="inventory/new"
            element={
              <Guard allow={["admin", "companyadmin"]}>
                <InventoryCreatePage />
              </Guard>
            }
          />
          <Route
            path="inventory/:id/edit"
            element={
              <Guard allow={["admin", "companyadmin"]}>
                <InventoryEditPage />
              </Guard>
            }
          />

          {/* Checklist Run Playground */}
          <Route path="checks/playground" element={<ChecklistRunPlaygroundPage />} />
          <Route path="checks/recent" element={<ChecksRecentPage />} />
          <Route path="checks/:id" element={<CheckRunDetailsPage />} />

          {/* Admin only */}
          <Route
            path="admin/users"
            element={
              <Guard allow={["admin"]}>
                <AdminUsersPage />
              </Guard>
            }
          />

          {/* People (CompanyAdmin & Admin mund të krijojnë; Verifier vetëm listë) */}
          <Route
            path="people"
            element={
              <Guard allow={["companyadmin", "admin", "verifier"]}>
                <PeopleListPage />
              </Guard>
            }
          />
          <Route
            path="people/new"
            element={
              <Guard allow={["companyadmin", "admin"]}>
                <PeopleCreatePage />
              </Guard>
            }
          />


          {/* ✅ NEW: Dev exports route (visible to any logged-in role) */}
          <Route path="exports-dev" element={<ExportsDev />} />

          {/* Fallback inside layout */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>

        {/* Fallback outside layout */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </ToasterProvider>
  );
}
