import { useEffect, useMemo, useState } from "react";
import type { CrimeFilters, FilterOptions } from "../types";

interface FiltersPanelProps {
  disabled: boolean;
  filters: CrimeFilters;
  options: FilterOptions;
  onChange: (filters: Partial<CrimeFilters>) => void;
  onClear: () => void;
}

function FiltersPanel({ disabled, filters, options, onChange, onClear }: FiltersPanelProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const months = useMemo(() => createMonthOptions(options.minDate, options.maxDate), [options.maxDate, options.minDate]);

  useEffect(() => {
    if (!isPlaying || months.length === 0) {
      return;
    }

    const interval = window.setInterval(() => {
      const currentIndex = months.findIndex((month) => month.from === filters.dateFrom && month.to === filters.dateTo);
      const nextMonth = months[(currentIndex + 1) % months.length];
      onChange({ dateFrom: nextMonth.from, dateTo: nextMonth.to });
    }, 1400);

    return () => window.clearInterval(interval);
  }, [filters.dateFrom, filters.dateTo, isPlaying, months, onChange]);

  const toggleListValue = (key: ListFilterKey, value: string) => {
    const currentValues = filters[key];
    const nextValues = currentValues.includes(value)
      ? currentValues.filter((currentValue) => currentValue !== value)
      : [...currentValues, value];

    onChange({ [key]: nextValues });
  };

  const setHourFrom = (value: number) => {
    onChange({ hourFrom: Math.min(value, filters.hourTo) });
  };

  const setHourTo = (value: number) => {
    onChange({ hourTo: Math.max(value, filters.hourFrom) });
  };

  return (
    <section className="panel filters-panel">
      <div className="panel-header">
        <div>
          <h2>Filtros</h2>
          <p>Actualizan el mapa y las metricas en tiempo real.</p>
        </div>
        <button className="secondary-button" type="button" onClick={onClear} disabled={disabled}>
          Limpiar
        </button>
      </div>

      <fieldset className="filter-group" disabled={disabled}>
        <legend>Año</legend>
        <p className="filter-hint">Seleccioná al menos un año para cargar datos.</p>
        <div className="pill-list">
          {options.years.map((year) => (
            <label className="pill-check" key={year}>
              <input
                checked={filters.selectedYears.includes(year)}
                onChange={() => toggleListValue("selectedYears", year)}
                type="checkbox"
              />
              <span>{year}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="filter-group" disabled={disabled}>
        <legend>Tipo de delito</legend>
        <p className="filter-hint">Sin selección equivale a todos los tipos cargados.</p>
        <div className="checkbox-list">
          {options.types.map((type) => (
            <label className="check-row" key={type}>
              <input
                checked={filters.selectedTypes.includes(type)}
                onChange={() => toggleListValue("selectedTypes", type)}
                type="checkbox"
              />
              <span>{type}</span>
            </label>
          ))}
        </div>
        <button
          className="text-button"
          type="button"
          onClick={() => onChange({ selectedTypes: options.types })}
          disabled={disabled}
        >
          Seleccionar todos
        </button>
      </fieldset>

      <fieldset className="filter-group" disabled={disabled}>
        <legend>Subtipo</legend>
        <p className="filter-hint">Sin selección equivale a todos los subtipos.</p>
        <div className="subtype-box">
          {options.subtypes.map((subtype) => (
            <label className="check-row compact" key={subtype}>
              <input
                checked={filters.selectedSubtypes.includes(subtype)}
                onChange={() => toggleListValue("selectedSubtypes", subtype)}
                type="checkbox"
              />
              <span>{subtype}</span>
            </label>
          ))}
        </div>
        <button
          className="text-button"
          type="button"
          onClick={() => onChange({ selectedSubtypes: [] })}
          disabled={disabled}
        >
          Todos los subtipos
        </button>
      </fieldset>

      <label className="field">
        <span>Búsqueda territorial</span>
        <input
          type="search"
          value={filters.territorySearch}
          placeholder="Ej: Palermo, Comuna 14..."
          onChange={(event) => onChange({ territorySearch: event.target.value })}
          disabled={disabled}
        />
      </label>

      <label className="field">
        <span>Barrio</span>
        <select value={filters.barrio} onChange={(event) => onChange({ barrio: event.target.value })} disabled={disabled}>
          <option value="">Todos los barrios</option>
          {options.barrios.map((barrio) => (
            <option key={barrio} value={barrio}>
              {barrio}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Comuna</span>
        <select value={filters.comuna} onChange={(event) => onChange({ comuna: event.target.value })} disabled={disabled}>
          <option value="">Todas las comunas</option>
          {options.comunas.map((comuna) => (
            <option key={comuna} value={comuna}>
              {comuna}
            </option>
          ))}
        </select>
      </label>

      <div className="two-column-fields">
        <label className="field">
          <span>Fecha desde</span>
          <input
            type="date"
            value={filters.dateFrom}
            min={options.minDate}
            max={filters.dateTo || options.maxDate}
            onChange={(event) => onChange({ dateFrom: event.target.value })}
            disabled={disabled}
          />
        </label>
        <label className="field">
          <span>Fecha hasta</span>
          <input
            type="date"
            value={filters.dateTo}
            min={filters.dateFrom || options.minDate}
            max={options.maxDate}
            onChange={(event) => onChange({ dateTo: event.target.value })}
            disabled={disabled}
          />
        </label>
      </div>

      <div className="temporal-filter">
        <div className="filter-label-row">
          <span>Exploración mensual</span>
          <button className="text-button" type="button" onClick={() => setIsPlaying((current) => !current)} disabled={disabled}>
            {isPlaying ? "Pausar" : "Animar"}
          </button>
        </div>
        <div className="month-chip-list">
          {months.map((month) => (
            <button
              className={filters.dateFrom === month.from && filters.dateTo === month.to ? "active" : ""}
              key={month.from}
              type="button"
              onClick={() => onChange({ dateFrom: month.from, dateTo: month.to })}
              disabled={disabled}
            >
              {month.label}
            </button>
          ))}
        </div>
      </div>

      <div className="hour-filter">
        <div className="filter-label-row">
          <span>Franja horaria</span>
          <strong>
            {filters.hourFrom}:00 - {filters.hourTo}:00
          </strong>
        </div>
        <div className="two-column-fields">
          <label className="field">
            <span>Desde</span>
            <input
              type="number"
              min={0}
              max={23}
              value={filters.hourFrom}
              onChange={(event) => setHourFrom(Number(event.target.value))}
              disabled={disabled}
            />
          </label>
          <label className="field">
            <span>Hasta</span>
            <input
              type="number"
              min={0}
              max={23}
              value={filters.hourTo}
              onChange={(event) => setHourTo(Number(event.target.value))}
              disabled={disabled}
            />
          </label>
        </div>
      </div>
    </section>
  );
}

type ListFilterKey = "selectedYears" | "selectedTypes" | "selectedSubtypes";

interface MonthOption {
  label: string;
  from: string;
  to: string;
}

function createMonthOptions(minDate: string, maxDate: string): MonthOption[] {
  if (!minDate || !maxDate) {
    return [];
  }

  const months: MonthOption[] = [];
  const cursor = new Date(`${minDate.slice(0, 7)}-01T00:00:00`);
  const end = new Date(`${maxDate.slice(0, 7)}-01T00:00:00`);

  while (cursor <= end) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const monthNumber = String(month + 1).padStart(2, "0");
    const from = `${year}-${monthNumber}-01`;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const to = `${year}-${monthNumber}-${String(lastDay).padStart(2, "0")}`;

    months.push({
      label: `${MONTH_LABELS[month]} ${year}`,
      from,
      to,
    });

    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

const MONTH_LABELS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export default FiltersPanel;
