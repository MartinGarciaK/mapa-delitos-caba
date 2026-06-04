import type { CrimeFilters, CrimeIncident, FilterOptions } from "../types";

export const DEFAULT_FILTERS: CrimeFilters = {
  selectedYears: [],
  selectedTypes: [],
  selectedSubtypes: [],
  barrio: "",
  comuna: "",
  territorySearch: "",
  dateFrom: "",
  dateTo: "",
  hourFrom: 0,
  hourTo: 23,
};

export function applyFilters(incidents: CrimeIncident[], filters: CrimeFilters): CrimeIncident[] {
  if (filters.selectedYears.length === 0) {
    return [];
  }

  return incidents.filter((incident) => {
    if (filters.selectedYears.length > 0 && (!incident.anio || !filters.selectedYears.includes(incident.anio))) {
      return false;
    }

    if (filters.selectedTypes.length > 0 && !filters.selectedTypes.includes(incident.tipo)) {
      return false;
    }

    if (
      filters.selectedSubtypes.length > 0 &&
      (!incident.subtipo || !filters.selectedSubtypes.includes(incident.subtipo))
    ) {
      return false;
    }

    if (filters.barrio && incident.barrio !== filters.barrio) {
      return false;
    }

    if (filters.comuna && incident.comuna !== filters.comuna) {
      return false;
    }

    if (filters.territorySearch) {
      const query = filters.territorySearch.trim().toLowerCase();
      const territoryText = [incident.barrio, incident.comuna].filter(Boolean).join(" ").toLowerCase();

      if (query && !territoryText.includes(query)) {
        return false;
      }
    }

    if (filters.dateFrom && incident.fecha < filters.dateFrom) {
      return false;
    }

    if (filters.dateTo && incident.fecha > filters.dateTo) {
      return false;
    }

    if (incident.franjaHoraria === null) {
      return filters.hourFrom === 0 && filters.hourTo === 23;
    }

    return incident.franjaHoraria >= filters.hourFrom && incident.franjaHoraria <= filters.hourTo;
  });
}

export function getFilterOptions(incidents: CrimeIncident[]): FilterOptions {
  const dates = incidents.map((incident) => incident.fecha).filter(Boolean).sort();

  return {
    years: uniqueSorted(incidents.map((incident) => incident.anio)),
    types: uniqueSorted(incidents.map((incident) => incident.tipo)),
    subtypes: uniqueSorted(incidents.map((incident) => incident.subtipo)),
    barrios: uniqueSorted(incidents.map((incident) => incident.barrio)),
    comunas: sortComunas(uniqueSorted(incidents.map((incident) => incident.comuna))),
    minDate: dates[0] ?? "",
    maxDate: dates[dates.length - 1] ?? "",
  };
}

export function createInitialFilters(options: FilterOptions): CrimeFilters {
  return {
    selectedYears: [],
    selectedTypes: [],
    selectedSubtypes: [],
    barrio: "",
    comuna: "",
    territorySearch: "",
    dateFrom: "",
    dateTo: "",
    hourFrom: 0,
    hourTo: 23,
  };
}

function uniqueSorted(values: Array<string | null>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort((a, b) =>
    a.localeCompare(b, "es"),
  );
}

function sortComunas(comunas: string[]): string[] {
  return [...comunas].sort((a, b) => extractNumber(a) - extractNumber(b));
}

function extractNumber(value: string): number {
  const match = value.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
}
