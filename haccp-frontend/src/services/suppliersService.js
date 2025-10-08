// src/services/suppliersService.js
const BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "https://localhost:7053/api");

const SUPPLIERS_URL = `${BASE}/suppliers`;

async function asJson(res) {
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
}

export const getSupplier = (id) =>
  fetch(`${SUPPLIERS_URL}/${id}`).then(asJson);

export const getSuppliers = () =>
  fetch(`${SUPPLIERS_URL}`).then(asJson);

// ⬇️ KY është i rëndësishëm: shtojmë devUserId në query që backend-i ta marrë si UserId
export const setSupplierStatus = (id, nextStatus, userId) =>
  fetch(`${SUPPLIERS_URL}/${id}/status?devUserId=${encodeURIComponent(userId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: nextStatus })
  }).then(asJson);
