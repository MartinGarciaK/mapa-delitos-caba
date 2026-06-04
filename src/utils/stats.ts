import type { ChartDatum, CrimeIncident, CrimeStats, MonthlyTrendDatum, YearComparisonDatum } from "../types";
import { hasValidCoordinates } from "./csv";

export function calculateStats(allIncidents: CrimeIncident[], filteredIncidents: CrimeIncident[]): CrimeStats {
  return {
    totalDataset: sumQuantity(allIncidents),
    filteredTotal: sumQuantity(filteredIncidents),
    visibleOnMap: sumQuantity(filteredIncidents.filter(hasValidCoordinates)),
    missingCoordinates: sumQuantity(filteredIncidents.filter((incident) => !hasValidCoordinates(incident))),
    topType: getTopValue(filteredIncidents, (incident) => incident.tipo),
    topSubtype: getTopValue(filteredIncidents, (incident) => incident.subtipo),
    topBarrio: getTopValue(filteredIncidents, (incident) => incident.barrio),
    yearOverYearChange: calculateYearOverYearChange(filteredIncidents),
  };
}

export function createChartData(filteredIncidents: CrimeIncident[]) {
  const years = uniqueSorted(filteredIncidents.map((incident) => incident.anio));

  return {
    years,
    byType: countBy(filteredIncidents, (incident) => incident.tipo),
    byYear: countBy(filteredIncidents, (incident) => incident.anio, sortYears),
    byComuna: countBy(filteredIncidents, (incident) => incident.comuna, sortComunas),
    monthlyTrend: createMonthlyTrend(filteredIncidents, years),
    topBarrios: countBy(filteredIncidents, (incident) => incident.barrio).slice(0, 10),
    topComunas: countBy(filteredIncidents, (incident) => incident.comuna).slice(0, 10),
    comparisonByType: createYearComparison(filteredIncidents, years, (incident) => incident.tipo).slice(0, 8),
    byHour: countBy(
      filteredIncidents,
      (incident) =>
        incident.franjaHoraria === null ? "Sin dato" : `${incident.franjaHoraria.toString().padStart(2, "0")} h`,
      sortHours,
    ),
  };
}

export function toCsvRows(incidents: CrimeIncident[]): string {
  const headers = [
    "id",
    "anio",
    "mes",
    "dia",
    "fecha",
    "franjaHoraria",
    "tipo",
    "subtipo",
    "usoArma",
    "usoMoto",
    "barrio",
    "comuna",
    "latitud",
    "longitud",
    "cantidad",
    "fuente",
  ];

  const rows = incidents.map((incident) =>
    [
      incident.id,
      incident.anio,
      incident.mes,
      incident.dia,
      incident.fecha,
      incident.franjaHoraria,
      incident.tipo,
      incident.subtipo,
      incident.usoArma,
      incident.usoMoto,
      incident.barrio,
      incident.comuna,
      incident.latitud,
      incident.longitud,
      incident.cantidad,
      incident.fuente,
    ].map(formatCsvCell).join(","),
  );

  return [headers.join(","), ...rows].join("\n");
}

function getTopValue(incidents: CrimeIncident[], getter: (incident: CrimeIncident) => string | null): string {
  const values = countBy(incidents, getter);
  return values[0]?.name ?? "Sin datos";
}

function countBy(
  incidents: CrimeIncident[],
  getter: (incident: CrimeIncident) => string | null,
  sorter?: (values: ChartDatum[]) => ChartDatum[],
): ChartDatum[] {
  const counts = new Map<string, number>();

  incidents.forEach((incident) => {
    const key = getter(incident) ?? "Sin dato";
    counts.set(key, (counts.get(key) ?? 0) + incident.cantidad);
  });

  const data = Array.from(counts, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  return sorter ? sorter(data) : data;
}

function createMonthlyTrend(incidents: CrimeIncident[], years: string[]): MonthlyTrendDatum[] {
  const months = new Map<string, MonthlyTrendDatum>();

  incidents.forEach((incident) => {
    const month = incident.fecha.slice(5, 7);
    if (!/^\d{2}$/.test(month)) {
      return;
    }

    const current = months.get(month) ?? {
      month,
      monthLabel: MONTH_LABELS[Number.parseInt(month, 10) - 1] ?? month,
    };

    years.forEach((year) => {
      current[year] = typeof current[year] === "number" ? current[year] : 0;
    });

    if (incident.anio && years.includes(incident.anio)) {
      current[incident.anio] = Number(current[incident.anio] ?? 0) + incident.cantidad;
    }

    months.set(month, current);
  });

  return Array.from(months.values()).sort((a, b) => a.month.localeCompare(b.month));
}

function createYearComparison(
  incidents: CrimeIncident[],
  years: string[],
  getter: (incident: CrimeIncident) => string | null,
): YearComparisonDatum[] {
  const values = new Map<string, YearComparisonDatum>();

  incidents.forEach((incident) => {
    const key = getter(incident) ?? "Sin dato";
    const current = values.get(key) ?? {
      name: key,
      totals: Object.fromEntries(years.map((year) => [year, 0])),
      variation: null,
    };

    if (incident.anio && years.includes(incident.anio)) {
      current.totals[incident.anio] = (current.totals[incident.anio] ?? 0) + incident.cantidad;
      current.variation = calculateLatestVariation(current.totals, years);
    }

    values.set(key, current);
  });

  return Array.from(values.values()).sort((a, b) => sumRecord(b.totals) - sumRecord(a.totals));
}

function calculateYearOverYearChange(incidents: CrimeIncident[]): number | null {
  const byYear = countBy(incidents, (incident) => incident.anio);
  const years = sortYears(byYear).map((item) => item.name);

  if (years.length < 2) {
    return null;
  }

  const previous = byYear.find((item) => item.name === years[years.length - 2])?.value ?? 0;
  const current = byYear.find((item) => item.name === years[years.length - 1])?.value ?? 0;

  return calculateVariation(previous, current);
}

function calculateLatestVariation(totals: Record<string, number>, years: string[]): number | null {
  if (years.length < 2) {
    return null;
  }

  return calculateVariation(totals[years[years.length - 2]] ?? 0, totals[years[years.length - 1]] ?? 0);
}

function calculateVariation(previous: number, current: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return ((current - previous) / previous) * 100;
}

function sortComunas(values: ChartDatum[]): ChartDatum[] {
  return [...values].sort((a, b) => extractNumber(a.name) - extractNumber(b.name));
}

function sortHours(values: ChartDatum[]): ChartDatum[] {
  return [...values].sort((a, b) => extractNumber(a.name) - extractNumber(b.name));
}

function sortYears(values: ChartDatum[]): ChartDatum[] {
  return [...values].sort((a, b) => a.name.localeCompare(b.name));
}

function sumQuantity(incidents: CrimeIncident[]): number {
  return incidents.reduce((total, incident) => total + incident.cantidad, 0);
}

function sumRecord(values: Record<string, number>): number {
  return Object.values(values).reduce((total, value) => total + value, 0);
}

function uniqueSorted(values: Array<string | null>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort((a, b) =>
    a.localeCompare(b, "es"),
  );
}

function formatCsvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function extractNumber(value: string): number {
  const match = value.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
}

const MONTH_LABELS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
