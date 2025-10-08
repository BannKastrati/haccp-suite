// src/services/companiesService.js
import { withDev } from "../ui/devUser.js";

const BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "https://localhost:7053/api");

const URL = `${BASE}/companies`;

const asJson = async (res) => {
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
};

const qs = (obj = {}) =>
  new URLSearchParams(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== "")
  ).toString();

/* -------- CRUD -------- */

export async function getCompanies() {
  const res = await fetch(withDev(URL));
  return asJson(res);
}

export async function getCompany(id) {
  const res = await fetch(withDev(`${URL}/${id}`));
  return asJson(res);
}

export async function createCompany(dto) {
  const res = await fetch(withDev(URL), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  return asJson(res);
}

export async function updateCompany(id, dto) {
  const res = await fetch(withDev(`${URL}/${id}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    // id in body is fine even if backend doesn't require it
    body: JSON.stringify({ id: Number(id), ...dto }),
  });
  return asJson(res);
}

export async function deleteCompany(id) {
  const res = await fetch(withDev(`${URL}/${id}`), { method: "DELETE" });
  return asJson(res); // 204 -> null
}

/* -------- Extras -------- */

export async function getCompanyTypes() {
  const res = await fetch(withDev(`${URL}/types`));
  return asJson(res);
}

export async function getCompaniesPaged(query = {}) {
  const search = qs(query);
  const res = await fetch(withDev(`${URL}/paged${search ? `?${search}` : ""}`));
  return asJson(res); // expected PagedResult<CompanyListItemDto>
}

/* -------- NEW: select-list për dropdown -------- */
/**
 * Merr një listë të thjeshtë kompanish për dropdown.
 * Përdor /company/paged (page=1, pageSize=1000) dhe si fallback /company.
 * Kthen gjithmonë [{ id, name }].
 *
 * @param {{ onlyActive?: boolean, pageSize?: number, search?: string }} opts
 */
export async function getCompaniesSelect(opts = {}) {
  const { onlyActive = true, pageSize = 1000, search = "" } = opts;

  // Provo te paged
  try {
    const paged = await getCompaniesPaged({ page: 1, pageSize, search, onlyActive });
    const arr = paged?.items ?? paged?.Items ?? [];
    if (Array.isArray(arr) && arr.length) {
      return arr.map((c) => ({
        id: c.id ?? c.Id,
        name: c.name ?? c.Name,
      }));
    }
  } catch (e) {
    // do fallback
  }

  // Fallback: /company (mund të kthejë shumë fusha—i reduktojmë)
  try {
    const all = await getCompanies();
    const list = Array.isArray(all) ? all : [];
    return list.map((c) => ({
      id: c.id ?? c.Id,
      name: c.name ?? c.Name,
    }));
  } catch {
    return [];
  }
}
