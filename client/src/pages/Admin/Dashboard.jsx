import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import axiosAPI from "@/api/axiosAPI";

const formatLKR = (amount) =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));

const formatCompactLKR = (amount) =>
  new Intl.NumberFormat("en-LK", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(amount ?? 0));

const chartColors = {
  income: "#3182f6",
  expense: "#f5a623",
  profit: "#20a879",
  grid: "#e5edf8",
};

function DashboardSkeleton() {
  return (
    <main className="min-h-screen px-4 pb-6 pt-2 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading executive overview">
      <div className="mx-auto max-w-[1440px] animate-pulse">
        <header className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="w-full">
            <div className="mb-3 h-3 w-36 rounded bg-blue-100" />
            <div className="h-8 w-64 max-w-full rounded bg-slate-200" />
            <div className="mt-3 h-3 w-full max-w-2xl rounded bg-slate-100" />
          </div>
          <div className="min-w-[230px] rounded-lg border border-blue-100 bg-white px-5 py-4 shadow-sm">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
            <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
          </div>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="h-3 w-24 rounded bg-slate-100" />
                  <div className="mt-3 h-6 w-32 rounded bg-slate-200" />
                </div>
                <div className="h-10 w-10 rounded-lg bg-blue-50" />
              </div>
              <div className="mt-4 h-3 w-40 max-w-full rounded bg-slate-100" />
            </div>
          ))}
        </section>

        <div className="grid gap-5 xl:grid-cols-2">
          {[0, 1, 2].map((index) => (
            <section
              key={index}
              className={`min-w-0 rounded-xl border border-blue-100 bg-white p-5 shadow-sm ${index === 2 ? "xl:col-span-2" : ""}`}
            >
              <div className="mb-4">
                <div className="h-5 w-56 max-w-full rounded bg-slate-200" />
                <div className="mt-2 h-3 w-full max-w-md rounded bg-slate-100" />
              </div>
              <div className="flex h-[280px] items-end justify-around gap-3 px-4 pb-8">
                {Array.from({ length: 8 }).map((_, barIndex) => (
                  <div
                    key={barIndex}
                    className="w-full max-w-10 rounded-t bg-blue-50"
                    style={{ height: `${30 + ((barIndex * 17) % 55)}%` }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-blue-100 bg-white px-3 py-2 shadow-lg">
      <p className="mb-1.5 text-xs font-semibold text-slate-800">{label}</p>
      <div className="space-y-1">
        {payload.map((item) => (
          <div
            className="flex items-center justify-between gap-5 text-xs"
            key={item.dataKey}
          >
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">
              {formatLKR(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon, tone, helper }) {
  const tones = {
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    violet: "bg-violet-50 text-violet-700 ring-violet-100",
  };
  const dots = {
    amber: "bg-amber-500",
    blue: "bg-blue-600",
    green: "bg-emerald-600",
    violet: "bg-violet-600",
  };

  return (
    <div className="rounded-xl border border-blue-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-xl font-bold tracking-tight text-slate-900">
            {formatLKR(value)}
          </p>
        </div>
        <span className={`rounded-lg p-2.5 ring-1 ${tones[tone]}`}>
          {icon}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-[11px] leading-4 text-slate-500">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dots[tone]}`} />
        {helper}
      </div>
    </div>
  );
}

function ChartPanel({ title, subtitle, children, wide = false }) {
  return (
    <section
      className="min-w-0 rounded-xl border border-blue-100 bg-white p-5 shadow-sm"
      style={wide ? { gridColumn: "1 / -1" } : undefined}
    >
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</p>
      </div>
      <div className="w-full" style={{ height: 280 }}>{children}</div>
    </section>
  );
}

const axisTick = { fill: "#64748b", fontSize: 10 };
const tooltipCursor = { fill: "#eff6ff", opacity: 0.8 };

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    axiosAPI
      .get("/admin/financial-dashboard/summary")
      .then(({ data }) => {
        if (!data || !Array.isArray(data.monthlyData)) {
          throw new Error("The dashboard response was incomplete.");
        }
        if (active) setDashboard(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load financial dashboard data.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="mx-auto mt-10 flex max-w-2xl items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
        <AlertTriangle className="mt-0.5 shrink-0" size={20} />
        <div>
          <h1 className="font-semibold">Dashboard data could not be loaded</h1>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const monthlyData = dashboard.monthlyData;
  const periodLabel = `${formatDate(dashboard.fiscalPeriodStart)} – ${formatDate(dashboard.fiscalPeriodEnd)}`;
  const totalIncome = Number(dashboard.totalIncome ?? 0);
  const averageMonthlyIncome = monthlyData.length > 0
    ? totalIncome / monthlyData.length
    : 0;

  return (
    <main className="min-h-screen px-4 pb-6 pt-2 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">
              <ChartNoAxesCombined size={15} />
              Executive overview
            </div>
            <h1 className="text-2xl mt-1.5 font-bold tracking-tight text-slate-950 md:text-[28px]">
              Financial dashboard
            </h1>
            <p className="mt-1.5 text-xs text-slate-500">
              Income reflects approved-loan document charges and interest; expenses include approved administrative expenses.
            </p>
          </div>
          <div className="min-w-[230px] rounded-lg border border-blue-100 bg-white px-5 py-4 text-xs shadow-sm">
            <p className="font-semibold text-slate-800">Financial year</p>
            <p className="mt-0.5 text-slate-600">{periodLabel}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Figures through {formatDate(dashboard.asOfDate)}
            </p>
          </div>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Total income"
            value={dashboard.totalIncome}
            icon={<Banknote size={18} strokeWidth={2} />}
            tone="blue"
            helper="Document charges + loan interest"
          />
          <MetricCard
            title="Total expenses"
            value={dashboard.totalExpense}
            icon={<Wallet size={18} strokeWidth={2} />}
            tone="amber"
            helper="Approved expenses this financial year"
          />
          <MetricCard
            title="Net profit"
            value={dashboard.netProfit}
            icon={<ChartNoAxesCombined size={18} strokeWidth={2} />}
            tone="green"
            helper="Income less approved expenses"
          />
          <MetricCard
            title="Net worth"
            value={dashboard.netWorth}
            icon={<BriefcaseBusiness size={18} strokeWidth={2} />}
            tone="violet"
            helper="Total Assets - Total Liabilities"
          />
        </section>

        <div className="grid gap-5 xl:grid-cols-2">
          <ChartPanel
            title="Monthly financial performance"
            subtitle="Compare LKR income, approved expenses, and net profit month by month"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                  width={72}
                  tickFormatter={formatCompactLKR}
                />
                <Tooltip content={<CurrencyTooltip />} cursor={tooltipCursor} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <Bar dataKey="income" name="Income" fill={chartColors.income} radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill={chartColors.expense} radius={[4, 4, 0, 0]} />
                <Bar dataKey="netProfit" name="Net profit" fill={chartColors.profit} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>

          <ChartPanel
            title="Cumulative financial-year trend"
            subtitle="See how income, expenses, and retained profit build through the financial year"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                  width={72}
                  tickFormatter={formatCompactLKR}
                />
                <Tooltip content={<CurrencyTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <Line
                  type="monotone"
                  dataKey="cumulativeIncome"
                  name="Income"
                  stroke={chartColors.income}
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: chartColors.income }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="cumulativeExpense"
                  name="Expenses"
                  stroke={chartColors.expense}
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: chartColors.expense }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="cumulativeNetProfit"
                  name="Net profit"
                  stroke={chartColors.profit}
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: chartColors.profit }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>

          <ChartPanel
            title="Monthly income through today"
            subtitle="Approved-loan document charges plus interest by approval month; current month is partial"
            wide
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                <defs>
                  <linearGradient id="monthlyIncomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartColors.income} stopOpacity={0.22} />
                    <stop offset="95%" stopColor={chartColors.income} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                  width={72}
                  tickFormatter={formatCompactLKR}
                />
                <ReferenceLine
                  y={averageMonthlyIncome}
                  stroke="#91a6c1"
                  strokeDasharray="5 5"
                  label={{
                    value: "Average per displayed month",
                    position: "insideTopRight",
                    fill: "#64748b",
                    fontSize: 10,
                  }}
                />
                <Tooltip content={<CurrencyTooltip />} />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Monthly income"
                  stroke={chartColors.income}
                  strokeWidth={2.5}
                  fill="url(#monthlyIncomeFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartPanel>
        </div>
      </div>
    </main>
  );
}
