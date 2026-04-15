"use client";

import { useEffect, useMemo, useState } from "react";

import Modal from "@/components/Modal";
import PageHeader from "@/components/PageHeader";
import { fetchJson } from "@/lib/fetchJson";

type Customer = {
  _id: string;
  name: string;
  phone?: string;
  address?: string;
  milkQuantityPerDay: number;
  pricePerUnit: number;
  startDate: string;
  status: "active" | "inactive";
};

function toYmd(value: string | Date) {
  const d = new Date(value);
  return d.toISOString().slice(0, 10);
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    milkQuantityPerDay: "1",
    pricePerUnit: "60",
    startDate: toYmd(new Date()),
    status: "active" as "active" | "inactive",
  });

  const modalTitle = useMemo(
    () => (editing ? `Edit: ${editing.name}` : "Add Customer"),
    [editing],
  );

  async function load() {
    setLoading(true);
    setError(null);

    try {
      const json = await fetchJson<{ customers: Customer[] }>("/api/customers", {
        cache: "no-store",
      });
      setCustomers(json.customers);
    } catch (err) {
      setCustomers([]);
      setError(err instanceof Error ? err.message : "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm({
      name: "",
      phone: "",
      address: "",
      milkQuantityPerDay: "1",
      pricePerUnit: "60",
      startDate: toYmd(new Date()),
      status: "active",
    });
    setModalOpen(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setForm({
      name: c.name,
      phone: c.phone || "",
      address: c.address || "",
      milkQuantityPerDay: String(c.milkQuantityPerDay),
      pricePerUnit: String(c.pricePerUnit),
      startDate: toYmd(c.startDate),
      status: c.status,
    });
    setModalOpen(true);
  }

  async function save() {
    const payload = {
      name: form.name,
      phone: form.phone,
      address: form.address,
      milkQuantityPerDay: Number(form.milkQuantityPerDay),
      pricePerUnit: Number(form.pricePerUnit),
      startDate: form.startDate,
      status: form.status,
    };

    const res = await fetch(editing ? `/api/customers/${editing._id}` : "/api/customers", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: string } | null;
      alert(err?.error || "Failed to save customer");
      return;
    }

    setModalOpen(false);
    await load();
  }

  async function remove(c: Customer) {
    const ok = confirm(`Delete customer "${c.name}"?`);
    if (!ok) return;

    const res = await fetch(`/api/customers/${c._id}`, { method: "DELETE" });
    if (!res.ok) {
      alert("Failed to delete customer");
      return;
    }

    await load();
  }

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Add, edit, and manage your milk customers."
        right={
          <button
            onClick={openAdd}
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            + Add Customer
          </button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-semibold text-zinc-900">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Qty/day</th>
              <th className="px-4 py-3">Price/L</th>
              <th className="px-4 py-3">Start</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {loading ? (
              <tr>
                <td className="px-4 py-4 text-zinc-900" colSpan={7}>
                  Loading...
                </td>
              </tr>
            ) : null}

            {!loading && error ? (
              <tr>
                <td className="px-4 py-4 text-red-700" colSpan={7}>
                  {error}
                </td>
              </tr>
            ) : null}

            {!loading && !error && customers.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-zinc-900" colSpan={7}>
                  No customers yet. Click “Add Customer”.
                </td>
              </tr>
            ) : null}

            {customers.map((c) => (
              <tr key={c._id} className="hover:bg-zinc-50">
                <td className="px-4 py-3 font-medium text-zinc-900">{c.name}</td>
                <td className="px-4 py-3 text-zinc-900">{c.phone || "—"}</td>
                <td className="px-4 py-3 text-zinc-900">{c.milkQuantityPerDay}</td>
                <td className="px-4 py-3 text-zinc-900">₹ {c.pricePerUnit}</td>
                <td className="px-4 py-3 text-zinc-900">{toYmd(c.startDate)}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      "rounded-full px-2 py-1 text-xs font-medium " +
                      (c.status === "active"
                        ? "bg-green-50 text-green-700"
                        : "bg-zinc-100 text-zinc-700")
                    }
                  >
                    {c.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => openEdit(c)}
                      className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => remove(c)}
                      className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title={modalTitle} onClose={() => setModalOpen(false)}>
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="text-sm font-medium text-zinc-900">Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              placeholder="Customer name"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-zinc-900">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              placeholder="Phone number"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-zinc-900">Address</label>
            <textarea
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              placeholder="Address"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-zinc-900">Milk qty/day (L)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.milkQuantityPerDay}
                onChange={(e) =>
                  setForm((f) => ({ ...f, milkQuantityPerDay: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-zinc-900">Price per liter</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.pricePerUnit}
                onChange={(e) => setForm((f) => ({ ...f, pricePerUnit: e.target.value }))}
                className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-zinc-900">Start date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-zinc-900">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as "active" | "inactive",
                  }))
                }
                className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </div>
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <button
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900"
            >
              Cancel
            </button>
            <button
              onClick={save}
              className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              Save
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
