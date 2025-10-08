// src/pages/InventoryEditPage.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { apiFetch } from "../services/authService.js";
// import toast from 'react-hot-toast'; // zhblloko nëse përdor react-hot-toast

export default function InventoryEditPage() {
  const { id } = useParams();
  const nav = useNavigate();

  const [form, setForm] = useState({
    productName: "",
    batchNumber: "",
    quantity: "",
    location: "",
    expirationDate: "",
    dateReceived: "",
    dateShipped: "",
  });

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await apiFetch(`/inventory/${id}`);
        setForm(res);
      } catch (e) {
        console.error(e);
        setErr("Failed to load item");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr || isNaN(new Date(dateStr).getTime())) return "";
    return new Date(dateStr).toISOString().slice(0, 16);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      await apiFetch(`/inventory/${id}`, {
        method: "PUT",
        body: form,
      });
      // toast.success("Inventory item updated successfully!");
      nav("/inventory");
    } catch (e) {
      console.error(e);
      setErr("Failed to update item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-10 px-4">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-500 mb-2">
        <Link to="/inventory" className="hover:underline text-blue-600">
          Inventory
        </Link>{" "}
        / <span className="text-gray-700">Edit Item</span>
      </nav>

      {/* Title */}
      <h1 className="text-2xl font-bold mb-6">Edit Inventory Item</h1>

      {/* Card wrapper */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {["productName", "batchNumber", "quantity", "location", "expirationDate", "dateReceived", "dateShipped"].map(
            (field) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.charAt(0).toUpperCase() + field.slice(1)}
                </label>
                <input
                  required
                  type={
                    field === "quantity"
                      ? "number"
                      : field.includes("Date") || field.includes("date")
                      ? field === "expirationDate"
                        ? "date"
                        : "datetime-local"
                      : "text"
                  }
                  name={field}
                  value={
                    field.includes("Date") || field.includes("date")
                      ? formatDateTime(form[field])
                      : form[field] || ""
                  }
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>
            )
          )}

          {/* Error message */}
          {err && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded">
              ⚠️ {err}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
            >
              {loading ? "Saving..." : "Update Item"}
            </button>

            <button
              type="button"
              onClick={() => nav("/inventory")}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
