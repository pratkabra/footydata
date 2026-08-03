import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RadarPoint, TrendPoint } from "@/lib/bsd-types";

export const SERIES_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
];

const tooltipStyle = {
  backgroundColor: "var(--color-surface-lowest)",
  border: "1px solid var(--color-outline-variant)",
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  textTransform: "uppercase" as const,
};

export function AttributeRadar({
  series,
  height = 300,
}: {
  series: { name: string; data: RadarPoint[] }[];
  height?: number;
}) {
  const axes = series[0]?.data.map((p) => p.axis) ?? [];
  // Recharts treats dots in dataKey as nested paths, so use index-based keys.
  const merged = axes.map((axis) => {
    const row: Record<string, string | number> = { axis };
    series.forEach((s, i) => {
      row[`s${i}`] = s.data.find((p) => p.axis === axis)?.value ?? 0;
    });
    return row;
  });

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={merged} outerRadius="72%">
        <PolarGrid stroke="var(--color-outline-variant)" />
        <PolarAngleAxis
          dataKey="axis"
          tick={{ fill: "var(--color-on-surface-variant)", fontSize: 10, fontFamily: "var(--font-mono)" }}
        />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        {series.map((s, i) => (
          <Radar
            key={s.name}
            name={s.name}
            dataKey={`s${i}`}
            stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
            fill={SERIES_COLORS[i % SERIES_COLORS.length]}
            fillOpacity={0.22}
            strokeWidth={2}
            isAnimationActive={false}
          />
        ))}
        <Tooltip contentStyle={tooltipStyle} />
        {series.length > 1 ? (
          <Legend wrapperStyle={{ fontFamily: "var(--font-mono)", fontSize: 10 }} />
        ) : null}
      </RadarChart>
    </ResponsiveContainer>
  );
}

export type TrendMetric = "rating" | "xa" | "passAcc";

export function TrendChart({ data, metric }: { data: TrendPoint[]; metric: TrendMetric }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--color-outline-variant)" strokeDasharray="3 3" opacity={0.5} />
        <XAxis
          dataKey="label"
          tick={{ fill: "var(--color-on-surface-variant)", fontSize: 10, fontFamily: "var(--font-mono)" }}
          stroke="var(--color-outline-variant)"
        />
        <YAxis
          tick={{ fill: "var(--color-on-surface-variant)", fontSize: 10, fontFamily: "var(--font-mono)" }}
          stroke="var(--color-outline-variant)"
          domain={metric === "rating" ? [0, 10] : ["auto", "auto"]}
        />
        <Tooltip contentStyle={tooltipStyle} />
        <Line
          type="monotone"
          dataKey={metric}
          stroke="var(--color-chart-1)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-chart-1)" }}
          activeDot={{ r: 5 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
