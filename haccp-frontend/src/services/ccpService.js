// src/services/ccpService.js
import { withDev } from "../ui/devUser.js";

const BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "https://localhost:7053/api");

// Prefero pluralin, por mbaj edhe singularin për kompatibilitet
const URL_PLUR = `${BASE}/ccps`;
const URL_SING = `${BASE}/ccp`;

const asJson = async (res) => {
  if (!res || !res.ok) {
    const msg = res ? await res.text().catch(() => "Request failed") : "Network error";
    throw new Error(msg || "Request failed");
  }
  return res.status === 204 ? null : res.json();
};

const qs = (obj = {}) =>
  new URLSearchParams(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== "")
  ).toString();

// Provo URL-t me radhë derisa të marrësh 2xx
async function firstOk(urls, init) {
  for (const u of urls) {
    try {
      const r = await fetch(withDev(u), init);
      if (r.ok) return r;
    } catch {
      /* vazhdo te tjetra */
    }
  }
  return null;
}

/* -------- Queries -------- */

export async function getCcps(filter = {}) {
  const search = qs(filter);
  const urls = [
    `${URL_PLUR}${search ? `?${search}` : ""}`,
    `${URL_SING}${search ? `?${search}` : ""}`,
  ];
  const res = await firstOk(urls);
  return asJson(res);
}

export async function getCcp(id) {
  const res = await firstOk([`${URL_PLUR}/${id}`, `${URL_SING}/${id}`]);
  return asJson(res);
}

export async function getCcpsByCompany(companyId) {
  const res = await firstOk([
    `${URL_PLUR}/company/${companyId}`,
    `${URL_SING}/company/${companyId}`,
  ]);
  return asJson(res);
}

/* -------- Commands -------- */

export async function createCcp(dto) {
  const init = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  };
  const res = await firstOk([URL_PLUR, URL_SING], init);
  return asJson(res);
}

export async function updateCcp(id, dto) {
  const init = {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    // disa API kërkojnë që ID në body të përputhet me {id} e routes
    body: JSON.stringify({ id: Number(id), ...dto }),
  };
  const res = await firstOk([`${URL_PLUR}/${id}`, `${URL_SING}/${id}`], init);
  return asJson(res);
}

export async function deleteCcp(id) {
  const init = { method: "DELETE" };
  const res = await firstOk([`${URL_PLUR}/${id}`, `${URL_SING}/${id}`], init);
  return asJson(res); // 204 -> null
}
