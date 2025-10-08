// src/components/DashboardTrendCard.jsx
import React, { useEffect, useState } from "react";
import { getTrend } from "../services/dashboardService.js";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";

const HAZARDS_COLOR = "#3b82f6"; // blue-500
const CCPS_COLOR    = "#f97316"; // orange-500

function rangeLabel(r) {
  return r === "last_30" ? "Last 30 days" : r === "ytd" ? "Year to date" : "Last 90 days";
}

export default function DashboardTrendCard({ range = "last_90", subtitle }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const rows = await getTrend(range);
        if (!cancelled) setData(rows);
      } catch (e) {
        console.error(e);
        if (!cancelled) setErr("Failed to load trend.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [range]);

  return (
    <div className="bg-white rounded-2xl shadow p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base md:text-lg font-semibold">Hazards &amp; CCPs by Month</h2>
          <div className="text-xs text-[var(--muted)]">{subtitle ?? rangeLabel(range)}</div>
        </div>
        {/* No dropdown here — range is controlled by the page */}
      </div>

      {loading && <div className="text-sm text-gray-500">Loading…</div>}
      {err && <div className="text-sm text-red-600">{err}</div>}

      {!loading && !err && (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="hazards"
                name="hazards"
                stroke={HAZARDS_COLOR}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="ccps"
                name="ccps"
                stroke={CCPS_COLOR}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {!loading && !err && data.length === 0 && (
        <div className="text-sm text-gray-500">No data for this range.</div>
      )}
    </div>
  );
}
