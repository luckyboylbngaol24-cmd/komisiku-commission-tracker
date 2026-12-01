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
import type { DailySeriesPoint } from '../../types/transaction';
import { formatCompactIDR, formatIDR } from '../../utils/commission';

interface WeeklyRevenueChartProps {
  data: DailySeriesPoint[];
  todayDate: string;
  isDark: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailySeriesPoint }>;
}

function RevenueTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-black/[0.08] bg-white/95 px-3 py-2.5 text-[12px] shadow-lg backdrop-blur-md dark:border-white/[0.12] dark:bg-[#242426]/95">
      <p className="tabular-nums font-semibold text-slate-900 dark:text-white">
        {point.displayDate}
      </p>
      <p className="tabular-nums mt-1 text-[14px] font-bold text-emerald-600 dark:text-emerald-400">
        {formatIDR(point.totalCommission)}
      </p>
      <div className="mt-1.5 space-y-0.5 border-t border-black/[0.06] pt-1.5 text-[11.5px] text-slate-500 dark:border-white/[0.08] dark:text-[#98989D]">
        <div className="flex items-center justify-between gap-4">
          <span>Pagi ({point.morningPatients})</span>
          <span className="tabular-nums font-medium text-slate-700 dark:text-[#E5E5EA]">
            {formatIDR(point.morningCommission)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>Malam ({point.eveningPatients})</span>
          <span className="tabular-nums font-medium text-slate-700 dark:text-[#E5E5EA]">
            {formatIDR(point.eveningCommission)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function WeeklyRevenueChart({ data, todayDate, isDark }: WeeklyRevenueChartProps) {
  const hasAnyData = data.some((d) => d.totalCommission > 0);
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)';
  const axisTickColor = isDark ? '#8E8E93' : '#64748B';
  const activeFill = isDark ? '#34D399' : '#059669';
  const normalFill = isDark ? 'rgba(52, 211, 153, 0.45)' : 'rgba(16, 185, 129, 0.45)';
  const emptyFill = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)';

  return (
    <div className="h-[195px] w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 8, right: 6, left: -12, bottom: 0 }} barCategoryGap="24%">
          <CartesianGrid vertical={false} stroke={gridStroke} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: axisTickColor, fontSize: 11, fontWeight: 500 }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: axisTickColor, fontSize: 10.5 }}
            tickFormatter={(v: number) => (v === 0 ? '0' : formatCompactIDR(v))}
            width={50}
            domain={hasAnyData ? [0, 'auto'] : [0, 300000]}
          />
          <Tooltip
            content={<RevenueTooltip />}
            cursor={{
              fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)',
              radius: 8,
            }}
          />
          <Bar
            dataKey="totalCommission"
            radius={[7, 7, 3, 3]}
            maxBarSize={34}
            isAnimationActive={false}
          >
            {data.map((entry) => (
              <Cell
                key={entry.date}
                fill={
                  entry.totalCommission === 0
                    ? emptyFill
                    : entry.date === todayDate
                      ? activeFill
                      : normalFill
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
