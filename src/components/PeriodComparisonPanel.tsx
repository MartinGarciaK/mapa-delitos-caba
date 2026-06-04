import { useEffect, useMemo, useState } from "react";
import type { CrimeIncident } from "../types";
import { calculateStats } from "../utils/stats";

interface PeriodComparisonPanelProps {
  incidents: CrimeIncident[];
  minDate: string;
  maxDate: string;
}

interface PeriodRange {
  id: string;
  label: string;
  from: string;
  to: string;
}

function PeriodComparisonPanel({ incidents, minDate, maxDate }: PeriodComparisonPanelProps) {
  const [periods, setPeriods] = useState<PeriodRange[]>([]);

  useEffect(() => {
    if (periods.length === 0 && minDate && maxDate) {
      setPeriods(createDefaultPeriods(minDate, maxDate));
    }
  }, [maxDate, minDate, periods.length]);

  const rows = useMemo(
    () =>
      periods.map((period) => {
        const periodIncidents = incidents.filter((incident) => incident.fecha >= period.from && incident.fecha <= period.to);
        const stats = calculateStats(periodIncidents, periodIncidents);

        return {
          ...period,
          total: stats.filteredTotal,
          topType: stats.topType,
          topBarrio: stats.topBarrio,
        };
      }),
    [incidents, periods],
  );

  const updatePeriod = (id: string, patch: Partial<PeriodRange>) => {
    setPeriods((currentPeriods) =>
      currentPeriods.map((period) => (period.id === id ? normalizePeriod({ ...period, ...patch }) : period)),
    );
  };

  const addPeriod = () => {
    setPeriods((currentPeriods) => [
      ...currentPeriods,
      {
        id: crypto.randomUUID(),
        label: `Período ${currentPeriods.length + 1}`,
        from: minDate,
        to: maxDate,
      },
    ]);
  };

  const removePeriod = (id: string) => {
    setPeriods((currentPeriods) => currentPeriods.filter((period) => period.id !== id));
  };

  return (
    <section className="panel period-panel">
      <div className="panel-header">
        <div>
          <h2>Comparador de períodos</h2>
          <p>Armá rangos de fechas como en un calendario de viaje y compará volumen, tipo y barrio dominante.</p>
        </div>
        <button className="secondary-button" type="button" onClick={addPeriod} disabled={!minDate || !maxDate}>
          Agregar período
        </button>
      </div>

      <div className="period-grid">
        {periods.map((period) => {
          const row = rows.find((item) => item.id === period.id);

          return (
            <article className="period-card" key={period.id}>
              <div className="period-card-header">
                <input
                  aria-label="Nombre del período"
                  value={period.label}
                  onChange={(event) => updatePeriod(period.id, { label: event.target.value })}
                />
                {periods.length > 1 && (
                  <button type="button" onClick={() => removePeriod(period.id)}>
                    Quitar
                  </button>
                )}
              </div>
              <div className="period-dates">
                <label>
                  <span>Desde</span>
                  <input
                    max={period.to || maxDate}
                    min={minDate}
                    type="date"
                    value={period.from}
                    onChange={(event) => updatePeriod(period.id, { from: event.target.value })}
                  />
                </label>
                <label>
                  <span>Hasta</span>
                  <input
                    max={maxDate}
                    min={period.from || minDate}
                    type="date"
                    value={period.to}
                    onChange={(event) => updatePeriod(period.id, { to: event.target.value })}
                  />
                </label>
              </div>
              <div className="period-result">
                <strong>{(row?.total ?? 0).toLocaleString("es-AR")}</strong>
                <span>incidentes</span>
              </div>
              <dl>
                <div>
                  <dt>Tipo dominante</dt>
                  <dd>{row?.topType ?? "Sin datos"}</dd>
                </div>
                <div>
                  <dt>Barrio dominante</dt>
                  <dd>{row?.topBarrio ?? "Sin datos"}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function createDefaultPeriods(minDate: string, maxDate: string): PeriodRange[] {
  const minYear = minDate.slice(0, 4);
  const maxYear = maxDate.slice(0, 4);

  if (minYear !== maxYear) {
    return [
      { id: crypto.randomUUID(), label: minYear, from: `${minYear}-01-01`, to: `${minYear}-12-31` },
      { id: crypto.randomUUID(), label: maxYear, from: `${maxYear}-01-01`, to: `${maxYear}-12-31` },
    ];
  }

  return [
    { id: crypto.randomUUID(), label: "Primer semestre", from: `${minYear}-01-01`, to: `${minYear}-06-30` },
    { id: crypto.randomUUID(), label: "Segundo semestre", from: `${minYear}-07-01`, to: `${minYear}-12-31` },
  ];
}

function normalizePeriod(period: PeriodRange): PeriodRange {
  if (period.from && period.to && period.from > period.to) {
    return { ...period, to: period.from };
  }

  return period;
}

export default PeriodComparisonPanel;
