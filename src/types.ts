export type CrimeType = "Robo" | "Hurto" | "Hurto automotor" | "Robo automotor" | string;

export interface CrimeIncident {
  id: string;
  anio: string | null;
  mes: string | null;
  dia: string | null;
  fecha: string;
  franjaHoraria: number | null;
  tipo: CrimeType;
  subtipo: string | null;
  usoArma: string | null;
  usoMoto: string | null;
  latitud: number | null;
  longitud: number | null;
  barrio: string | null;
  comuna: string | null;
  cantidad: number;
  fuente: string;
}

export interface DatasetFile {
  year: string;
  path: string;
  label: string;
}

export interface CrimeFilters {
  selectedYears: string[];
  selectedTypes: string[];
  selectedSubtypes: string[];
  barrio: string;
  comuna: string;
  territorySearch: string;
  dateFrom: string;
  dateTo: string;
  hourFrom: number;
  hourTo: number;
}

export interface FilterOptions {
  years: string[];
  types: string[];
  subtypes: string[];
  barrios: string[];
  comunas: string[];
  minDate: string;
  maxDate: string;
}

export interface CrimeStats {
  totalDataset: number;
  visibleOnMap: number;
  filteredTotal: number;
  missingCoordinates: number;
  topType: string;
  topSubtype: string;
  topBarrio: string;
  yearOverYearChange: number | null;
}

export interface ChartDatum {
  name: string;
  value: number;
}

export interface MonthlyTrendDatum {
  month: string;
  monthLabel: string;
  [year: string]: string | number;
}

export interface YearComparisonDatum {
  name: string;
  totals: Record<string, number>;
  variation: number | null;
}
