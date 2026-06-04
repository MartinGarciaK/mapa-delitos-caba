import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartDatum, MonthlyTrendDatum, YearComparisonDatum } from "../types";

interface ChartsPanelProps {
  data: {
    years: string[];
    byType: ChartDatum[];
    byYear: ChartDatum[];
    byComuna: ChartDatum[];
    byHour: ChartDatum[];
    monthlyTrend: MonthlyTrendDatum[];
    topBarrios: ChartDatum[];
    topComunas: ChartDatum[];
    comparisonByType: YearComparisonDatum[];
  };
}

const SERIES_COLORS = ["#0f7fbc", "#f5b301", "#1d4ed8", "#b91c1c", "#38bdf8", "#111827", "#f97316", "#22c55e"];

function ChartsPanel({ data }: ChartsPanelProps) {
  return (
    <section className="charts-section">
      <div className="section-heading">
        <div>
          <h2>Visualizaciones</h2>
          <p>Distribuciones calculadas sobre los registros filtrados.</p>
        </div>
      </div>
      <div className="charts-grid">
        <TrendCard title="Evolución mensual por año" data={data.monthlyTrend} years={data.years} />
        <ComparisonCard title="Comparación interanual por tipo" data={data.comparisonByType} years={data.years} />
        <ChartCard title="Delitos por año" data={data.byYear} color="#111827" />
        <ChartCard title="Delitos por tipo" data={data.byType} color="#0f7fbc" />
        <ChartCard title="Delitos por comuna" data={data.byComuna} color="#1d4ed8" />
        <ChartCard title="Distribución horaria" data={data.byHour} color="#f5b301" />
        <ChartCard title="Top 10 barrios" data={data.topBarrios} color="#0f7fbc" />
        <ChartCard title="Top 10 comunas" data={data.topComunas} color="#111827" />
      </div>
    </section>
  );
}

function ChartCard({ title, data, color }: { title: string; data: ChartDatum[]; color: string }) {
  return (
    <article className="chart-card">
      <h3>{title}</h3>
      {data.length === 0 ? (
        <p className="empty-state">No hay datos para graficar.</p>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 38, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" angle={-35} textAnchor="end" height={64} tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={44} />
            <Tooltip formatter={(value) => (typeof value === "number" ? value.toLocaleString("es-AR") : value)} />
            <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </article>
  );
}

function TrendCard({ title, data, years }: { title: string; data: MonthlyTrendDatum[]; years: string[] }) {
  return (
    <article className="chart-card wide-chart">
      <h3>{title}</h3>
      {data.length === 0 ? (
        <p className="empty-state">No hay datos para graficar.</p>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 8, right: 18, bottom: 12, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={52} />
            <Tooltip formatter={(value) => (typeof value === "number" ? value.toLocaleString("es-AR") : value)} />
            <Legend />
            {years.map((year, index) => (
              <Line
                dataKey={year}
                dot={false}
                key={year}
                stroke={SERIES_COLORS[index % SERIES_COLORS.length]}
                strokeWidth={3}
                type="monotone"
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </article>
  );
}

function ComparisonCard({ title, data, years }: { title: string; data: YearComparisonDatum[]; years: string[] }) {
  return (
    <article className="chart-card comparison-card">
      <h3>{title}</h3>
      {data.length === 0 ? (
        <p className="empty-state">No hay datos para comparar.</p>
      ) : (
        <div className="comparison-list">
          {data.map((item) => (
            <div className="comparison-row" key={item.name}>
              <span>{item.name}</span>
              <strong>{formatVariation(item.variation)}</strong>
              <small>
                {years.map((year) => `${year}: ${(item.totals[year] ?? 0).toLocaleString("es-AR")}`).join(" | ")}
              </small>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function formatVariation(value: number | null): string {
  if (value === null) {
    return "s/d";
  }

  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export default ChartsPanel;
