import Papa from "papaparse";
import type { CrimeIncident } from "../types";

type RawCrimeRow = Record<string, unknown>;

const NULLISH_VALUES = new Set(["", "null", "undefined", "nan", "s/d", "sd"]);

export function parseCrimeCsv(csvText: string, fuente = "CSV"): CrimeIncident[] {
  const parsed = Papa.parse<RawCrimeRow>(csvText, {
    header: true,
    skipEmptyLines: true,
    delimiter: "",
    transformHeader: (header) => header.trim().replace(/^\uFEFF/, ""),
  });

  if (parsed.errors.length > 0) {
    const firstError = parsed.errors[0];
    throw new Error(`Error al parsear CSV en fila ${firstError.row}: ${firstError.message}`);
  }

  return parsed.data
    .map((row, index) => normalizeCrimeRow(row, index, fuente))
    .filter((incident): incident is CrimeIncident => incident !== null);
}

export function hasValidCoordinates(incident: CrimeIncident): boolean {
  return isValidCabaCoordinate(incident.latitud, incident.longitud);
}

function normalizeCrimeRow(row: RawCrimeRow, index: number, fuente: string): CrimeIncident | null {
  const id = getText(row, "#", "id-mapa", "id") ?? `${fuente}-fila-${index + 1}`;
  const rawFecha = getText(row, "Fecha", "fecha");
  const fecha = normalizeDate(rawFecha);
  const tipo = getText(row, "Tipo", "tipo");

  if (!fecha || !tipo) {
    return null;
  }

  return {
    id,
    anio: getText(row, "anio") ?? fecha.slice(0, 4),
    mes: getText(row, "mes"),
    dia: getText(row, "dia"),
    fecha,
    franjaHoraria: parseHour(getText(row, "Franja Horaria", "franja")),
    tipo,
    subtipo: getText(row, "subtipo"),
    usoArma: getText(row, "uso_arma"),
    usoMoto: getText(row, "uso_moto"),
    latitud: parseCoordinate(getText(row, "Latitud", "latitud")),
    longitud: parseCoordinate(getText(row, "Longitud", "longitud")),
    barrio: getText(row, "Barrio", "barrio"),
    comuna: normalizeComuna(getText(row, "Comuna", "comuna")),
    cantidad: parseQuantity(getText(row, "cantidad")),
    fuente,
  };
}

function getText(row: RawCrimeRow, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key];
    const normalized = normalizeText(value);

    if (normalized) {
      return normalized;
    }
  }

  return null;
}

function normalizeText(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const text = String(value).trim();
  return NULLISH_VALUES.has(text.toLowerCase()) ? null : text;
}

function parseHour(value: unknown): number | null {
  const text = normalizeText(value);
  if (!text) {
    return null;
  }

  const hour = Number.parseInt(text, 10);
  return Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : null;
}

function parseCoordinate(value: unknown): number | null {
  const text = normalizeText(value);
  if (!text) {
    return null;
  }

  const normalized = text.replace(",", ".");
  const dotCount = (normalized.match(/\./g) ?? []).length;

  if (dotCount > 1) {
    const sign = normalized.trim().startsWith("-") ? "-" : "";
    const digits = normalized.replace(/[^\d]/g, "");

    if (digits.length > 2) {
      const coordinate = Number.parseFloat(`${sign}${digits.slice(0, 2)}.${digits.slice(2)}`);
      return Number.isFinite(coordinate) ? coordinate : null;
    }
  }

  const coordinate = Number.parseFloat(normalized);
  return Number.isFinite(coordinate) ? coordinate : null;
}

function parseQuantity(value: unknown): number {
  const text = normalizeText(value);
  const quantity = text ? Number.parseInt(text, 10) : 1;
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
}

function normalizeDate(value: unknown): string | null {
  const text = normalizeText(value);
  if (!text) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const slashMatch = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, day, month, year] = slashMatch;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  return text;
}

function normalizeComuna(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const match = value.match(/\d+/);
  if (!match) {
    return value;
  }

  return `COMUNA ${Number.parseInt(match[0], 10)}`;
}

function isValidCabaCoordinate(latitud: number | null, longitud: number | null): latitud is number {
  if (latitud === null || longitud === null) {
    return false;
  }

  const latitudeLooksLikeCaba = latitud >= -35 && latitud <= -34;
  const longitudeLooksLikeCaba = longitud >= -59.2 && longitud <= -57.8;

  return latitudeLooksLikeCaba && longitudeLooksLikeCaba;
}
