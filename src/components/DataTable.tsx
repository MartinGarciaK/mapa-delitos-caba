import { useDeferredValue, useMemo, useState } from "react";
import type { CrimeIncident } from "../types";

interface DataTableProps {
  incidents: CrimeIncident[];
}

const PAGE_SIZE = 15;

function DataTable({ incidents }: DataTableProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search);

  const searchedIncidents = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();

    if (!query) {
      return incidents;
    }

    return incidents.filter((incident) =>
      [
        incident.id,
        incident.anio,
        incident.fecha,
        incident.tipo,
        incident.subtipo,
        incident.barrio,
        incident.comuna,
        incident.franjaHoraria?.toString(),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [deferredSearch, incidents]);

  const pageCount = Math.max(1, Math.ceil(searchedIncidents.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paginatedIncidents = searchedIncidents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const updateSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <section className="panel table-panel">
      <div className="table-toolbar">
        <div>
          <h2>Tabla de datos</h2>
          <p>{incidents.length.toLocaleString("es-AR")} registros filtrados.</p>
        </div>
        <label className="search-field">
          <span>Buscar</span>
          <input
            type="search"
            value={search}
            placeholder="Tipo, barrio, comuna, fecha..."
            onChange={(event) => updateSearch(event.target.value)}
          />
        </label>
      </div>

      {searchedIncidents.length === 0 ? (
        <p className="empty-state">No hay resultados para los filtros o la búsqueda aplicada.</p>
      ) : (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Año</th>
                  <th>Franja horaria</th>
                  <th>Tipo</th>
                  <th>Subtipo</th>
                  <th>Barrio</th>
                  <th>Comuna</th>
                  <th>Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {paginatedIncidents.map((incident) => (
                  <tr key={incident.id}>
                    <td>{incident.fecha}</td>
                    <td>{incident.anio ?? "Sin dato"}</td>
                    <td>{incident.franjaHoraria === null ? "Sin dato" : `${incident.franjaHoraria}:00`}</td>
                    <td>{incident.tipo}</td>
                    <td>{incident.subtipo ?? "Sin dato"}</td>
                    <td>{incident.barrio ?? "Sin dato"}</td>
                    <td>{incident.comuna ?? "Sin dato"}</td>
                    <td>{incident.cantidad.toLocaleString("es-AR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>
              Anterior
            </button>
            <span>
              Página {safePage} de {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              disabled={safePage === pageCount}
            >
              Siguiente
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default DataTable;
