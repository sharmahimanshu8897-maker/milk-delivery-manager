"use client";

import { useEffect, useState } from "react";

import PageHeader from "@/components/PageHeader";
import { fetchJson } from "@/lib/fetchJson";

type DeliveryRow = {
  customerId: string;
  customerName: string;
  phone?: string;
  quantity: number;
  pricePerUnit: number;
  amount: number;
  hasOverride: boolean;
  overrideNote?: string;
};

type DeliveriesResponse = {
  date: string;
  deliveries: DeliveryRow[];
  totalMilk: number;
  totalRevenue: number;
};

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

export default function DeliveriesPage() {
  const [date, setDate] = useState(todayYmd());
  const [data, setData] = useState<DeliveriesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editQty, setEditQty] = useState<Record<string, string>>({});
  const [editNote, setEditNote] = useState<Record<string, string>>({});

  async function load(d: string) {
    setLoading(true);
    setError(null);

    try {
      const json = await fetchJson<DeliveriesResponse>(`/api/deliveries?date=${d}`, {
        cache: "no-store",
      });
      setData(json);

      const qty: Record<string, string> = {};
      const note: Record<string, string> = {};
      for (const row of json.deliveries) {
        qty[row.customerId] = String(row.quantity);
        note[row.customerId] = row.overrideNote || "";
      }
      setEditQty(qty);
      setEditNote(note);
    } catch (err) {
      setData(null);
      setEditQty({});
      setEditNote({});
      setError(err instanceof Error ? err.message : "Failed to load deliveries");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(date);
  }, [date]);

  async function saveOverride(customerId: string) {
    const quantity = Number(editQty[customerId] || 0);
    const note = editNote[customerId] || "";

    const res = await fetch("/api/deliveries/override", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId, date, quantity, note }),
    });

    if (!res.ok) {
      alert("Failed to save override");
      return;
    }

    await load(date);
  }

  return (
    <div>
      <PageHeader
        title="Daily Milk Tracking"
        description="See daily deliveries and adjust quantities if needed."
        right={
          <div className="flex items-center gap-2">
            <label className="text-sm text-zinc-900">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border-2 border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
            />
          </div>
        }
      />

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-zinc-900">Total milk</div>
          <div className="mt-2 text-2xl font-bold text-zinc-900">{data ? data.totalMilk : "—"} L</div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-zinc-900">Total revenue</div>
          <div className="mt-2 text-2xl font-semibold text-zinc-900">₹ {data ? data.totalRevenue : "—"}</div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-zinc-900">Customers delivered</div>
          <div className="mt-2 text-2xl font-semibold text-zinc-900">{data ? data.deliveries.length : "—"}</div>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-semibold text-zinc-900">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Qty (L)</th>
              <th className="px-4 py-3">Note</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-4 text-zinc-900">
                  Loading...
                </td>
              </tr>
            ) : null}

            {!loading && error ? (
              <tr>
                <td colSpan={5} className="px-4 py-4 text-red-700">
                  {error}
                </td>
              </tr>
            ) : null}

            {!loading && !error && data?.deliveries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-4 text-zinc-900">
                  No deliveries for this date.
                </td>
              </tr>
            ) : null}

            {data?.deliveries.map((row) => (
              <tr key={row.customerId} className="hover:bg-zinc-50">
                <td className="px-4 py-3">
                  <div className="font-medium text-zinc-900">{row.customerName}</div>
                  <div className="text-xs text-zinc-900">{row.phone || ""}</div>
                  {row.hasOverride ? (
                    <div className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                      adjusted
                    </div>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={editQty[row.customerId] ?? String(row.quantity)}
                    onChange={(e) =>
                      setEditQty((m) => ({ ...m, [row.customerId]: e.target.value }))
                    }
                    className="w-28 rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    value={editNote[row.customerId] ?? row.overrideNote ?? ""}
                    onChange={(e) =>
                      setEditNote((m) => ({ ...m, [row.customerId]: e.target.value }))
                    }
                    className="w-full max-w-xs rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                    placeholder="Optional note"
                  />
                </td>
                <td className="px-4 py-3 font-medium text-zinc-900">₹ {row.amount}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <button
                      onClick={() => saveOverride(row.customerId)}
                      className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                    >
                      Save
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
