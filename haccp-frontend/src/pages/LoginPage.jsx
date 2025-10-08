import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, setAuth } from "../services/authService.js";

export default function LoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPwd] = useState("");
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      setErr("");
      const data = await login(email, password);  // { token, user }
      setAuth(data.token, data.user);
      nav("/dashboard", { replace: true });
    } catch (ex) {
      setErr(typeof ex?.message === "string" ? ex.message : "Login failed");
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-gray-100">
      <form onSubmit={submit} className="bg-white p-6 rounded-2xl shadow w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold text-center">Sign in</h1>
        <input
          className="w-full border rounded px-3 py-2"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="w-full border rounded px-3 py-2"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPwd(e.target.value)}
          required
        />
        {err && <p className="text-red-600 text-sm">{err}</p>}
        <button className="w-full rounded-2xl shadow px-4 py-2 bg-black text-white">Login</button>
      </form>
    </div>
  );
}
