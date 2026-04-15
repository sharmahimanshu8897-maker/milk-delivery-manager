"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import KpiCard from "@/components/KpiCard";
import PageHeader from "@/components/PageHeader";
import { fetchJson } from "@/lib/fetchJson";

type DashboardData = {
  todayYmd: string;
  totalMilkToday: number;
  totalRevenueToday: number;
  activeCustomersCount: number;
  totalPendingPayments: number;
  last7Days: { date: string; milk: number; revenue: number }[];
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      if (!cancelled) setError(null);

      try {
        const json = await fetchJson<DashboardData>("/api/dashboard", {
          cache: "no-store",
        });
        if (!cancelled) setData(json);
      } catch (err) {
        if (!cancelled) {
          setData(null);
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const chartData = useMemo(() => {
    if (!data) return [];
    return data.last7Days.map((d) => ({
      ...d,
      day: d.date.slice(5), // MM-DD
    }));
  }, [data]);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Today’s sales summary and quick stats."
      />

      {loading ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-900">
          Loading...
        </div>
      ) : null}

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              title="Milk sold today"
              value={`${data.totalMilkToday} L`}
              subtext={`Date: ${data.todayYmd}`}
            />
            <KpiCard
              title="Revenue today"
              value={`₹ ${data.totalRevenueToday}`}
            />
            <KpiCard
              title="Active customers"
              value={`${data.activeCustomersCount}`}
            />
            <KpiCard
              title="Pending payments"
              value={`₹ ${data.totalPendingPayments}`}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="mb-4">
                <div className="text-sm font-semibold text-zinc-900">
                  Last 7 days revenue
                </div>
                <div className="text-xs text-zinc-900">
                  Based on daily delivered milk × price.
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ left: 10, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke="#18181b"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
