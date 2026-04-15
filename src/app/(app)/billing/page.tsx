"use client";

import { useEffect, useMemo, useState } from "react";

import Modal from "@/components/Modal";
import PageHeader from "@/components/PageHeader";
import { fetchJson } from "@/lib/fetchJson";

type Period = {
  _id: string;
  startYmd: string;
  endYmd: string;
  isClosed: boolean;
  closedAt?: string;
};

type CustomerRef = {
  _id: string;
  name: string;
  phone?: string;
};

type Invoice = {
  _id: string;
  billingPeriodId: Period | string;
  customerId: CustomerRef | string;
  totalAmount: number;
  amountPaid: number;
  status: "unpaid" | "partial" | "paid";
};

function getCustomer(invoice: Invoice | null): CustomerRef | null {
  if (!invoice) return null;
  return typeof invoice.customerId === "string" ? null : invoice.customerId;
}

type Payment = {
  _id: string;
  amount: number;
  paidAt: string;
  method?: string;
  note?: string;
};

export default function BillingPage() {
  const [period, setPeriod] = useState<Period | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [payForm, setPayForm] = useState({ amount: "", method: "Cash", note: "" });

  const totalPending = useMemo(() => {
    return invoices.reduce(
      (s, i) => s + Math.max(0, (i.totalAmount || 0) - (i.amountPaid || 0)),
      0,
    );
  }, [invoices]);

  async function loadPeriodAndInvoices() {
    setLoading(true);
    setError(null);

    try {
      const pJson = await fetchJson<{ period: Period }>("/api/billing/period/current", {
        cache: "no-store",
      });
      setPeriod(pJson.period);

      const invJson = await fetchJson<{ invoices: Invoice[] }>(
        `/api/invoices?periodId=${pJson.period._id}`,
        {
          cache: "no-store",
        },
      );
      setInvoices(invJson.invoices);
    } catch (err) {
      setPeriod(null);
      setInvoices([]);
      setError(err instanceof Error ? err.message : "Failed to load billing data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPeriodAndInvoices();
  }, []);

  async function closeMonth() {
    if (!period) return;
    const ok = confirm(
      `Close billing period ${period.startYmd} to ${period.endYmd}? This will finalize invoices for the month.`,
    );
    if (!ok) return;

    const res = await fetch(`/api/billing/period/${period._id}/close`, { method: "POST" });
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: string } | null;
      alert(err?.error || "Failed to close billing period");
      return;
    }

    await loadPeriodAndInvoices();
  }

  async function openPayment(i: Invoice) {
    setPaymentInvoice(i);
    setPayForm({ amount: "", method: "Cash", note: "" });
    setPaymentModalOpen(true);

    try {
      const json = await fetchJson<{ payments: Payment[] }>(
        `/api/invoices/${i._id}/payments`,
        {
          cache: "no-store",
        },
      );
      setPayments(json.payments);
    } catch (err) {
      setPayments([]);
      setError(err instanceof Error ? err.message : "Failed to load payments");
    }
  }

  async function addPayment() {
    if (!paymentInvoice) return;

    const amount = Number(payForm.amount);
    if (!amount || amount <= 0) {
      alert("Enter a valid amount");
      return;
    }

    const res = await fetch(`/api/invoices/${paymentInvoice._id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, method: payForm.method, note: payForm.note }),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: string } | null;
      alert(err?.error || "Failed to add payment");
      return;
    }

    await loadPeriodAndInvoices();
    await openPayment(paymentInvoice);
  }

  return (
    <div>
      <PageHeader
        title="Billing & Payments"
        description="Monthly invoices, payment tracking, and closing the billing period."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadPeriodAndInvoices}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
            >
              Refresh
            </button>
            <button
              onClick={closeMonth}
              disabled={!period || period.isClosed}
              className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {period?.isClosed ? "Closed" : "Close Month"}
            </button>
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
          <div className="text-sm text-zinc-900">Billing period</div>
          <div className="mt-2 text-sm font-semibold text-zinc-900">
            {period ? `${period.startYmd} → ${period.endYmd}` : "—"}
          </div>
          <div className="mt-1 text-xs text-zinc-900">
            Status: {period ? (period.isClosed ? "closed" : "open") : "—"}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-zinc-900">Invoices</div>
          <div className="mt-2 text-2xl font-semibold text-zinc-900">{invoices.length}</div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="text-sm text-zinc-900">Total pending</div>
          <div className="mt-2 text-2xl font-semibold text-zinc-900">₹ {Math.round(totalPending * 100) / 100}</div>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-semibold text-zinc-900">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Paid</th>
              <th className="px-4 py-3">Pending</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-4 text-zinc-900">
                  Loading...
                </td>
              </tr>
            ) : null}

            {!loading && invoices.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-4 text-zinc-900">
                  No invoices yet. Click “Refresh” to generate to-date invoices, or “Close Month” to finalize.
                </td>
              </tr>
            ) : null}

            {invoices.map((i) => {
              const customer = getCustomer(i);
              const pending = Math.max(0, (i.totalAmount || 0) - (i.amountPaid || 0));
              return (
                <tr key={i._id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-zinc-900">{customer?.name || "—"}</div>
                    <div className="text-xs text-zinc-900">{customer?.phone || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-zinc-900">₹ {i.totalAmount}</td>
                  <td className="px-4 py-3 text-zinc-900">₹ {i.amountPaid}</td>
                  <td className="px-4 py-3 font-medium text-zinc-900">₹ {Math.round(pending * 100) / 100}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        "rounded-full px-2 py-1 text-xs font-medium " +
                        (i.status === "paid"
                          ? "bg-green-50 text-green-700"
                          : i.status === "partial"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-zinc-100 text-zinc-700")
                      }
                    >
                      {i.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => window.location.href = `/customers`}
                        className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => openPayment(i)}
                        className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                      >
                        Payments
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={paymentModalOpen}
        title={paymentInvoice ? "Payments" : "Payments"}
        onClose={() => setPaymentModalOpen(false)}
      >
        {paymentInvoice ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm">
              <div className="font-medium">
                {getCustomer(paymentInvoice)?.name || "Customer"}
              </div>
              <div className="mt-1 text-xs text-zinc-900">
                Total: ₹ {paymentInvoice.totalAmount} • Paid: ₹ {paymentInvoice.amountPaid}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="text-sm font-medium text-zinc-900">Amount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={payForm.amount}
                  onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
                  className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-zinc-900">Method</label>
                <input
                  value={payForm.method}
                  onChange={(e) => setPayForm((f) => ({ ...f, method: e.target.value }))}
                  className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-zinc-900">Note</label>
                <input
                  value={payForm.note}
                  onChange={(e) => setPayForm((f) => ({ ...f, note: e.target.value }))}
                  className="mt-1 w-full rounded-lg border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={addPayment}
                className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Add payment
              </button>
            </div>

            <div>
              <div className="text-sm font-semibold text-zinc-900">Payment history</div>
              <div className="mt-2 overflow-hidden rounded-lg border border-zinc-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-50 text-xs font-semibold text-zinc-900">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Amount</th>
                      <th className="px-3 py-2">Method</th>
                      <th className="px-3 py-2">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-3 text-zinc-900">
                          No payments yet.
                        </td>
                      </tr>
                    ) : null}
                    {payments.map((p) => (
                      <tr key={p._id}>
                        <td className="px-3 py-2 text-zinc-900">
                          {new Date(p.paidAt).toLocaleString()}
                        </td>
                        <td className="px-3 py-2 font-medium text-zinc-900">₹ {p.amount}</td>
                        <td className="px-3 py-2 text-zinc-900">{p.method || "—"}</td>
                        <td className="px-3 py-2 text-zinc-900">{p.note || ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
