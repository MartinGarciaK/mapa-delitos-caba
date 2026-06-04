import type { CrimeFilters, FilterOptions } from "../types";
import { createInitialFilters } from "./filters";

const ARRAY_SEPARATOR = ",";
const NONE_TOKEN = "__none";

export function readFiltersFromUrl(options: FilterOptions): CrimeFilters {
  const params = new URLSearchParams(window.location.search);
  const fallback = createInitialFilters(options);

  return {
    selectedYears: readArray(params, "years", options.years, fallback.selectedYears),
    selectedTypes: readArray(params, "types", options.types, fallback.selectedTypes),
    selectedSubtypes: readArray(params, "subtypes", options.subtypes, fallback.selectedSubtypes),
    barrio: readOption(params, "barrio", options.barrios, fallback.barrio),
    comuna: readOption(params, "comuna", options.comunas, fallback.comuna),
    territorySearch: params.get("q") ?? fallback.territorySearch,
    dateFrom: readDate(params, "from", options.minDate, options.maxDate, fallback.dateFrom),
    dateTo: readDate(params, "to", options.minDate, options.maxDate, fallback.dateTo),
    hourFrom: readHour(params, "hourFrom", fallback.hourFrom),
    hourTo: readHour(params, "hourTo", fallback.hourTo),
  };
}

export function writeFiltersToUrl(filters: CrimeFilters, options: FilterOptions): void {
  const params = new URLSearchParams();

  writeArray(params, "years", filters.selectedYears, options.years);
  writeArray(params, "types", filters.selectedTypes, options.types);
  writeArray(params, "subtypes", filters.selectedSubtypes, []);
  writeValue(params, "barrio", filters.barrio);
  writeValue(params, "comuna", filters.comuna);
  writeValue(params, "q", filters.territorySearch);
  writeValue(params, "from", filters.dateFrom === options.minDate ? "" : filters.dateFrom);
  writeValue(params, "to", filters.dateTo === options.maxDate ? "" : filters.dateTo);
  writeValue(params, "hourFrom", filters.hourFrom === 0 ? "" : String(filters.hourFrom));
  writeValue(params, "hourTo", filters.hourTo === 23 ? "" : String(filters.hourTo));

  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}`;
  window.history.replaceState(null, "", nextUrl);
}

function readArray(
  params: URLSearchParams,
  key: string,
  allowedValues: string[],
  fallback: string[],
): string[] {
  const value = params.get(key);
  if (!value) {
    return fallback;
  }

  if (value === NONE_TOKEN) {
    return [];
  }

  const selected = value
    .split(ARRAY_SEPARATOR)
    .map((item) => item.trim())
    .filter(Boolean);

  if (allowedValues.length === 0) {
    return selected;
  }

  return selected.filter((item) => allowedValues.includes(item));
}

function readOption(params: URLSearchParams, key: string, allowedValues: string[], fallback: string): string {
  const value = params.get(key);
  return value && allowedValues.includes(value) ? value : fallback;
}

function readDate(params: URLSearchParams, key: string, minDate: string, maxDate: string, fallback: string): string {
  const value = params.get(key);

  if (!value || value < minDate || value > maxDate) {
    return fallback;
  }

  return value;
}

function readHour(params: URLSearchParams, key: string, fallback: number): number {
  const value = Number.parseInt(params.get(key) ?? "", 10);
  return Number.isInteger(value) && value >= 0 && value <= 23 ? value : fallback;
}

function writeArray(params: URLSearchParams, key: string, selectedValues: string[], defaultValues: string[]): void {
  if (selectedValues.length === 0) {
    if (defaultValues.length > 0) {
      params.set(key, NONE_TOKEN);
    }
    return;
  }

  if (defaultValues.length > 0 && selectedValues.length === defaultValues.length) {
    return;
  }

  params.set(key, selectedValues.join(ARRAY_SEPARATOR));
}

function writeValue(params: URLSearchParams, key: string, value: string): void {
  if (value) {
    params.set(key, value);
  }
}
