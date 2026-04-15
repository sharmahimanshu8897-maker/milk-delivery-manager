"use client";

import { useCallback, useEffect, useState } from "react";

import PageHeader from "@/components/PageHeader";
import { fetchJson } from "@/lib/fetchJson";

type DailyReport = {
  date: string;
  totalMilk: number;
  totalRevenue: number;
  deliveries: {
    customerId: string;
    customerName: string;
    quantity: number;
    amount: number;
  }[];
};

type MonthlyReport =
  | {
      month: string;
      startYmd: string;
      endYmd: string;
      isFinal: true;
      totalRevenue: number;
      totalPaid: number;
      pending: number;
      invoiceCount: number;
    }
  | {
      month: string;
      startYmd: string;
      endYmd: string;
      isFinal: false;
      throughYmd: string;
      estimatedRevenue: number;
    };

type PendingReport = {
  totalPending: number;
  invoices: unknown[];
};

type CustomerSummaryRow =
  | {
      customerId: string;
      name: string;
      totalAmount: number;
      amountPaid: number;
      pending: number;
      status: string;
    }
  | {
      customerId: string;
      name: string;
      quantityDelivered: number;
      totalAmount: number;
    };

type CustomerSummary = {
  startYmd: string;
  endYmd: string;
  throughYmd?: string;
  rows: CustomerSummaryRow[];
};

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

function thisMonth() {
  return new Date().toISOString().slice(0, 7);
}

export default function ReportsPage() {
  const [dailyDate, setDailyDate] = useState(todayYmd());
  const [month, setMonth] = useState(thisMonth());

  const [daily, setDaily] = useState<DailyReport | null>(null);
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [pending, setPending] = useState<PendingReport | null>(null);
  const [summary, setSummary] = useState<CustomerSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDaily = useCallback(async () => {
    try {
      const json = await fetchJson<DailyReport>(`/api/reports/daily?date=${dailyDate}`, {
        cache: "no-store",
      });
      setDaily(json);
    } catch (err) {
      setDaily(null);
      setError(err instanceof Error ? err.message : "Failed to load daily report");
    }
  }, [dailyDate]);

  const loadMonthly = useCallback(async () => {
    try {
      const json = await fetchJson<MonthlyReport>(`/api/reports/monthly?month=${month}`, {
        cache: "no-store",
      });
      setMonthly(json);
    } catch (err) {
      setMonthly(null);
      setError(err instanceof Error ? err.message : "Failed to load monthly report");
    }
  }, [month]);

  const loadPending = useCallback(async () => {
    try {
      const json = await fetchJson<PendingReport>("/api/reports/pending", {
        cache: "no-store",
      });
      setPending(json);
    } catch (err) {
      setPending(null);
      setError(err instanceof Error ? err.message : "Failed to load pending report");
    }
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const json = await fetchJson<CustomerSummary>("/api/reports/customer-summary", {
        cache: "no-store",
      });
      setSummary(json);
    } catch (err) {
      setSummary(null);
      setError(err instanceof Error ? err.message : "Failed to load customer summary");
    }
  }, []);

  useEffect(() => {
    setError(null);
    void loadDaily();
    void loadMonthly();
    void loadPending();
    void loadSummary();
  }, [loadDaily, loadMonthly, loadPending, loadSummary]);

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Daily, monthly, pending payments, and customer summary reports."
      />

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4">
        <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="text-sm font-semibold text-zinc-900">Daily milk report</div>
              <div className="text-xs text-zinc-900">Total milk and revenue for a selected date.</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dailyDate}
                onChange={(e) => setDailyDate(e.target.value)}
                className="rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              />
              <button
                onClick={loadDaily}
                className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Load
              </button>
            </div>
          </div>

          {daily ? (
            <div className="mt-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                  <div className="text-xs text-zinc-900">Total milk</div>
                  <div className="text-lg font-semibold text-zinc-900">{daily.totalMilk} L</div>
                </div>
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                  <div className="text-xs text-zinc-900">Total revenue</div>
                  <div className="text-lg font-semibold text-zinc-900">₹ {daily.totalRevenue}</div>
                </div>
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                  <div className="text-xs text-zinc-900">Customers</div>
                  <div className="text-lg font-semibold text-zinc-900">{daily.deliveries.length}</div>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="text-sm font-semibold text-zinc-900">Monthly revenue report</div>
              <div className="text-xs text-zinc-900">Final (closed) or estimated (open) month revenue.</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
              />
              <button
                onClick={loadMonthly}
                className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Load
              </button>
            </div>
          </div>

          {monthly ? (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-4">
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <div className="text-xs text-zinc-900">Period</div>
                <div className="text-sm font-semibold text-zinc-900">
                  {monthly.startYmd} → {monthly.endYmd}
                </div>
              </div>
              {monthly.isFinal ? (
                <>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                    <div className="text-xs text-zinc-900">Revenue</div>
                    <div className="text-lg font-semibold text-zinc-900">₹ {monthly.totalRevenue}</div>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                    <div className="text-xs text-zinc-900">Paid</div>
                    <div className="text-lg font-semibold text-zinc-900">₹ {monthly.totalPaid}</div>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                    <div className="text-xs text-zinc-900">Pending</div>
                    <div className="text-lg font-semibold text-zinc-900">₹ {monthly.pending}</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 md:col-span-3">
                    <div className="text-xs text-zinc-900">
                      Estimated revenue (through {monthly.throughYmd})
                    </div>
                    <div className="text-lg font-semibold text-zinc-900">₹ {monthly.estimatedRevenue}</div>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-zinc-900">Pending payments</div>
              <div className="text-xs text-zinc-900">Invoices not fully paid.</div>
            </div>
            <button
              onClick={loadPending}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
            >
              Refresh
            </button>
          </div>

          {pending ? (
            <div className="mt-4">
              <div className="text-sm font-semibold text-zinc-900">Total pending: ₹ {pending.totalPending}</div>
              <div className="mt-2 text-xs text-zinc-900">Rows: {pending.invoices.length}</div>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-zinc-900">Customer summary</div>
              <div className="text-xs text-zinc-900">Per-customer totals for the current month.</div>
            </div>
            <button
              onClick={loadSummary}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
            >
              Refresh
            </button>
          </div>

          {summary ? (
            <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 text-xs font-semibold text-zinc-900">
                  <tr>
                    <th className="px-3 py-2">Customer</th>
                    <th className="px-3 py-2">Total / Est.</th>
                    <th className="px-3 py-2">Paid</th>
                    <th className="px-3 py-2">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {summary.rows.map((r) => (
                    <tr key={r.customerId}>
                      <td className="px-3 py-2 font-medium text-zinc-900">{r.name}</td>
                      <td className="px-3 py-2 text-zinc-900">₹ {r.totalAmount}</td>
                      <td className="px-3 py-2 text-zinc-900">₹ {"amountPaid" in r ? r.amountPaid : "—"}</td>
                      <td className="px-3 py-2 text-zinc-900">₹ {"pending" in r ? r.pending : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
