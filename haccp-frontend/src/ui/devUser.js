// src/ui/devUser.js
// Lexo DEV user id nga .env ose nga localStorage (opsionale)
export function getDevUserId() {
  return (
    (import.meta.env.VITE_DEV_USER_ID && String(import.meta.env.VITE_DEV_USER_ID)) ||
    localStorage.getItem("devUserId") ||
    ""
  );
}

export function setDevUserId(id) {
  if (id == null || id === "") localStorage.removeItem("devUserId");
  else localStorage.setItem("devUserId", String(id));
}

// Shton devUserId si query param dhe SIGURON që URL shkon te API hosti (7053), jo te 5176.
export function withDev(url) {
  const dev = getDevUserId();
  if (!dev) return url;

  // Bazë e sigurt për të rezolvuar rrugët relative
  const baseApi =
    (import.meta.env.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, "")
      : (import.meta.env.VITE_API_URL
          ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, "")}/api`
          : "https://localhost:7053/api"));

  try {
    // Nëse url është relative p.sh. "/company", rezolvohet ndaj baseApi
    const u = new URL(url, baseApi);
    u.searchParams.set("devUserId", String(dev));
    return u.toString();
  } catch {
    // Në rast gabimi mos e prek
    return url;
  }
}
