import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CommissionSummary, DailySeriesPoint } from '../../types/transaction';
import { formatCompactIDR, formatIDR } from '../../utils/commission';

interface ShiftComparisonChartProps {
  summary: CommissionSummary;
  isDark: boolean;
}

interface ComparisonRow {
  name: string;
  key: 'pagi' | 'malam';
  commission: number;
  patients: number;
  hours: string;
}

interface ComparisonTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ComparisonRow }>;
}

function ComparisonTooltip({ active, payload }: ComparisonTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-black/[0.08] bg-white/95 px-3 py-2 text-[12px] shadow-lg backdrop-blur-md dark:border-white/[0.12] dark:bg-[#242426]/95">
      <p className="font-semibold text-slate-900 dark:text-white">{row.name}</p>
      <p className="text-[11px] text-slate-500 dark:text-[#98989D]">{row.hours}</p>
      <p className="tabular-nums mt-1 text-[14px] font-bold text-emerald-600 dark:text-emerald-400">
        {formatIDR(row.commission)}
      </p>
      <p className="tabular-nums text-[11.5px] text-slate-600 dark:text-[#D1D1D6]">
        {row.patients} pasien
      </p>
    </div>
  );
}

export function ShiftComparisonChart({ summary, isDark }: ShiftComparisonChartProps) {
  const rows: ComparisonRow[] = [
    {
      name: 'Shift Pagi',
      key: 'pagi',
      commission: summary.morningCommission,
      patients: summary.morningPatients,
      hours: '09:00–16:59 · Rp100 rb',
    },
    {
      name: 'Shift Malam',
      key: 'malam',
      commission: summary.eveningCommission,
      patients: summary.eveningPatients,
      hours: '17:00–21:00 · Rp150 rb',
    },
  ];

  const total = summary.totalCommission;
  const morningPct = total > 0 ? Math.round((summary.morningCommission / total) * 100) : 0;
  const eveningPct = total > 0 ? 100 - morningPct : 0;

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)';
  const axisTickColor = isDark ? '#8E8E93' : '#64748B';
  const morningColor = isDark ? '#FBBF24' : '#D97706';
  const eveningColor = isDark ? '#38BDF8' : '#0284C7';

  return (
    <div className="space-y-4">
      {/* Proportion Split Bar */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-[12px]">
          <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-[#E5E5EA]">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400" />
            Pagi <span className="tabular-nums text-slate-500 dark:text-[#98989D]">({morningPct}%)</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-[#E5E5EA]">
            <span className="tabular-nums text-slate-500 dark:text-[#98989D]">({eveningPct}%)</span> Malam
            <span className="h-2.5 w-2.5 rounded-full bg-sky-600 dark:bg-sky-400" />
          </span>
        </div>

        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
          {total > 0 && (
            <>
              <div
                className="h-full bg-amber-500 transition-all duration-300 dark:bg-amber-400"
                style={{ width: `${morningPct}%` }}
              />
              <div
                className="h-full bg-sky-600 transition-all duration-300 dark:bg-sky-400"
                style={{ width: `${eveningPct}%` }}
              />
            </>
          )}
        </div>
      </div>

      {/* Bar Chart */}
      <div className="h-[185px] w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={rows} margin={{ top: 8, right: 14, left: -10, bottom: 0 }} barCategoryGap="36%">
            <CartesianGrid vertical={false} stroke={gridStroke} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisTickColor, fontSize: 12, fontWeight: 600 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: axisTickColor, fontSize: 10.5 }}
              tickFormatter={(v: number) => (v === 0 ? '0' : formatCompactIDR(v))}
              width={50}
              domain={total > 0 ? [0, 'auto'] : [0, 300000]}
            />
            <Tooltip
              content={<ComparisonTooltip />}
              cursor={{
                fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
                radius: 8,
              }}
            />
            <Bar dataKey="commission" radius={[10, 10, 4, 4]} maxBarSize={68} isAnimationActive={false}>
              {rows.map((entry) => (
                <Cell
                  key={entry.key}
                  fill={entry.key === 'pagi' ? morningColor : eveningColor}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface PeriodTrendChartProps {
  data: DailySeriesPoint[];
  isDark: boolean;
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailySeriesPoint }>;
}

function TrendTooltip({ active, payload }: TrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-black/[0.08] bg-white/95 px-3 py-2 text-[12px] shadow-lg backdrop-blur-md dark:border-white/[0.12] dark:bg-[#242426]/95">
      <p className="tabular-nums font-semibold text-slate-900 dark:text-white">{p.displayDate}</p>
      <p className="tabular-nums mt-0.5 text-[13.5px] font-bold text-emerald-600 dark:text-emerald-400">
        {formatIDR(p.totalCommission)}
      </p>
      <p className="tabular-nums text-[11px] text-slate-500 dark:text-[#98989D]">
        Pagi: {p.morningPatients} · Malam: {p.eveningPatients}
      </p>
    </div>
  );
}

export function PeriodTrendChart({ data, isDark }: PeriodTrendChartProps) {
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)';
  const axisTickColor = isDark ? '#8E8E93' : '#64748B';
  const morningColor = isDark ? '#FBBF24' : '#D97706';
  const eveningColor = isDark ? '#38BDF8' : '#0284C7';
  const hasAny = data.some((d) => d.totalCommission > 0);
  const tickInterval = data.length > 14 ? Math.ceil(data.length / 6) - 1 : 0;

  return (
    <div className="h-[175px] w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={gridStroke} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            interval={tickInterval}
            tick={{ fill: axisTickColor, fontSize: 10.5 }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: axisTickColor, fontSize: 10.5 }}
            tickFormatter={(v: number) => (v === 0 ? '0' : formatCompactIDR(v))}
            width={50}
            domain={hasAny ? [0, 'auto'] : [0, 300000]}
          />
          <Tooltip
            content={<TrendTooltip />}
            cursor={{
              fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
            }}
          />
          <Bar
            dataKey="morningCommission"
            stackId="shift"
            fill={morningColor}
            radius={[0, 0, 2, 2]}
            maxBarSize={24}
            isAnimationActive={false}
          />
          <Bar
            dataKey="eveningCommission"
            stackId="shift"
            fill={eveningColor}
            radius={[5, 5, 0, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
