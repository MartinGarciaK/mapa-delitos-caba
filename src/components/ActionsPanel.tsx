import type { CrimeFilters, CrimeIncident } from "../types";
import { toCsvRows } from "../utils/stats";

interface ActionsPanelProps {
  filters: CrimeFilters;
  incidents: CrimeIncident[];
}

function ActionsPanel({ filters, incidents }: ActionsPanelProps) {
  const exportFilteredCsv = () => {
    const csv = toCsvRows(incidents);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `delitos-caba-filtrados-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="actions-panel">
      <div>
        <h2>Acciones del reporte</h2>
        <p>{buildFilterSummary(filters)}</p>
      </div>
      <div className="actions-buttons">
        <button type="button" onClick={exportFilteredCsv} disabled={incidents.length === 0}>
          Exportar CSV
        </button>
        <button type="button" onClick={() => window.print()}>
          Imprimir reporte
        </button>
      </div>
    </section>
  );
}

function buildFilterSummary(filters: CrimeFilters): string {
  const parts = [
    filters.selectedYears.length ? `Años: ${filters.selectedYears.join(", ")}` : "Sin años seleccionados",
    filters.selectedTypes.length ? `Tipos: ${filters.selectedTypes.length}` : "Todos los tipos",
    filters.selectedSubtypes.length ? `Subtipos: ${filters.selectedSubtypes.length}` : "Todos los subtipos",
    filters.barrio ? `Barrio: ${filters.barrio}` : null,
    filters.comuna ? `Comuna: ${filters.comuna}` : null,
    filters.territorySearch ? `Búsqueda: ${filters.territorySearch}` : null,
    filters.dateFrom && filters.dateTo ? `${filters.dateFrom} a ${filters.dateTo}` : null,
    `Horas: ${filters.hourFrom}-${filters.hourTo}`,
  ].filter(Boolean);

  return parts.join(" | ");
}

export default ActionsPanel;
