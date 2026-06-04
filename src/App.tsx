import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import ActionsPanel from "./components/ActionsPanel";
import FiltersPanel from "./components/FiltersPanel";
import StatsCards from "./components/StatsCards";
import type { CrimeFilters, CrimeIncident, DatasetFile, FilterOptions } from "./types";
import { readFiltersFromUrl, writeFiltersToUrl } from "./utils/filterUrl";
import { applyFilters, createInitialFilters, DEFAULT_FILTERS, getFilterOptions } from "./utils/filters";
import { calculateStats, createChartData } from "./utils/stats";

const ChartsPanel = lazy(() => import("./components/ChartsPanel"));
const DataTable = lazy(() => import("./components/DataTable"));
const MapView = lazy(() => import("./components/MapView"));
const PeriodComparisonPanel = lazy(() => import("./components/PeriodComparisonPanel"));

function App() {
  const [datasets, setDatasets] = useState<DatasetFile[]>([]);
  const [incidents, setIncidents] = useState<CrimeIncident[]>([]);
  const [loadedYears, setLoadedYears] = useState<Set<string>>(() => new Set());
  const [filters, setFilters] = useState<CrimeFilters>(DEFAULT_FILTERS);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [loadingYears, setLoadingYears] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadDatasetCatalog() {
      try {
        const response = await fetch("/datasets.json");

        if (!response.ok) {
          throw new Error(`No se pudo cargar /datasets.json. Estado HTTP: ${response.status}`);
        }

        const datasetCatalog = (await response.json()) as DatasetFile[];
        const sortedCatalog = [...datasetCatalog].sort((a, b) => a.year.localeCompare(b.year));
        const options = createOptionsFromDatasets(sortedCatalog, []);

        if (isMounted) {
          setDatasets(sortedCatalog);
          setFilters(readFiltersFromUrl(options));
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : "Ocurrió un error al cargar datasets.json.");
        }
      } finally {
        if (isMounted) {
          setIsCatalogLoading(false);
        }
      }
    }

    loadDatasetCatalog();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const missingYears = filters.selectedYears.filter((year) => !loadedYears.has(year));
    const filesToLoad = datasets.filter((dataset) => missingYears.includes(dataset.year));

    if (filesToLoad.length === 0) {
      return;
    }

    let isMounted = true;
    const worker = new Worker(new URL("./workers/csvWorker.ts", import.meta.url), { type: "module" });

    setLoadingYears(filesToLoad.map((file) => file.year));

    worker.onmessage = (
      event: MessageEvent<{ type: "success"; incidents: CrimeIncident[] } | { type: "error"; message: string }>,
    ) => {
      if (!isMounted) {
        return;
      }

      if (event.data.type === "error") {
        setError(event.data.message);
        setLoadingYears([]);
        return;
      }

      const loadedIncidents = event.data.incidents;
      setIncidents((currentIncidents) => [...currentIncidents, ...loadedIncidents]);
      setLoadedYears((currentYears) => {
        const nextYears = new Set(currentYears);
        filesToLoad.forEach((file) => nextYears.add(file.year));
        return nextYears;
      });
      setLoadingYears([]);
    };

    worker.onerror = (event) => {
      if (isMounted) {
        setError(event.message || "Ocurrió un error al cargar los CSV.");
        setLoadingYears([]);
      }
    };

    worker.postMessage({ files: filesToLoad });

    return () => {
      isMounted = false;
      worker.terminate();
    };
  }, [datasets, filters.selectedYears, loadedYears]);

  const filterOptions = useMemo(() => createOptionsFromDatasets(datasets, incidents), [datasets, incidents]);
  const filteredIncidents = useMemo(() => applyFilters(incidents, filters), [incidents, filters]);
  const periodBaseIncidents = useMemo(
    () => applyFilters(incidents, { ...filters, dateFrom: "", dateTo: "" }),
    [filters, incidents],
  );
  const stats = useMemo(() => calculateStats(incidents, filteredIncidents), [incidents, filteredIncidents]);
  const chartData = useMemo(() => createChartData(filteredIncidents), [filteredIncidents]);
  const selectedButNotLoaded = filters.selectedYears.filter((year) => !loadedYears.has(year));
  const isDataLoading = loadingYears.length > 0 || selectedButNotLoaded.length > 0;

  useEffect(() => {
    if (!isCatalogLoading && datasets.length > 0) {
      writeFiltersToUrl(filters, filterOptions);
    }
  }, [datasets.length, filterOptions, filters, isCatalogLoading]);

  const updateFilters = useCallback((nextFilters: Partial<CrimeFilters>) => {
    setFilters((currentFilters) => ({ ...currentFilters, ...nextFilters }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(createInitialFilters(filterOptions));
  }, [filterOptions]);

  return (
    <div className="app-shell">
      <div className="top-credit">
        Hecho por{" "}
        <a href="https://github.com/MartinGarciaK/" rel="noreferrer" target="_blank">
          MartinGarciaK
        </a>
      </div>

      <header className="hero">
        <div className="brand-lockup">
          <div className="brand-logo-card">
            <img src="/assets/policia-ciudad-escudo.png" alt="Escudo Policía de la Ciudad" />
          </div>
          <div>
            <p className="eyebrow">Policía de la Ciudad - Análisis urbano</p>
            <h1>Mapa de delitos en CABA - 2016 a 2025</h1>
            <p className="subtitle">
              Tablero operativo para explorar incidentes geolocalizados, patrones por zona y evolución temporal.
            </p>
          </div>
        </div>
        <div className="hero-side">
          <p className="eyebrow">CABA - Datos abiertos</p>
          <div className="hero-badge">
            <img src="/assets/buenos-aires-escudo.jpg" alt="Escudo Ciudad de Buenos Aires" />
            <div>
              <span>Series anuales</span>
              <strong>2016-2025</strong>
            </div>
          </div>
        </div>
      </header>

      {isCatalogLoading && (
        <section className="state-panel" aria-live="polite">
          <div className="loader" />
          <p>Cargando catálogo de datasets...</p>
        </section>
      )}

      {error && (
        <section className="state-panel error-panel" role="alert">
          <strong>No se pudo iniciar el dashboard.</strong>
          <p>{error}</p>
          <p>
            Verificá que los CSV y <code>datasets.json</code> estén en <code>public</code>.
          </p>
        </section>
      )}

      {!isCatalogLoading && !error && (
        <main className="dashboard-grid">
          <aside className="filters-column">
            <FiltersPanel
              disabled={false}
              filters={filters}
              options={filterOptions}
              onChange={updateFilters}
              onClear={clearFilters}
            />
          </aside>

          <section className="content-column">
            <ActionsPanel filters={filters} incidents={filteredIncidents} />

            {filters.selectedYears.length === 0 && (
              <section className="state-panel empty-dashboard-state">
                <strong>Seleccioná uno o más años para iniciar el análisis.</strong>
                <p>Los filtros arrancan destildados para evitar cargar y dibujar todos los datasets de golpe.</p>
              </section>
            )}

            {filters.selectedYears.length > 0 && isDataLoading && (
              <section className="state-panel" aria-live="polite">
                <div className="loader" />
                <p>Cargando datasets: {selectedButNotLoaded.join(", ") || loadingYears.join(", ")}...</p>
              </section>
            )}

            {filters.selectedYears.length > 0 && !isDataLoading && (
              <>
                <StatsCards stats={stats} />

                <section className="map-card">
                  <div className="section-heading">
                    <div>
                      <h2>Mapa interactivo</h2>
                      <p>
                        {stats.visibleOnMap.toLocaleString("es-AR")} puntos en el mapa de{" "}
                        {stats.filteredTotal.toLocaleString("es-AR")} registros filtrados.
                      </p>
                    </div>
                  </div>
                  <Suspense fallback={<InlineLoading label="Cargando mapa..." />}>
                    <MapView incidents={filteredIncidents} />
                  </Suspense>
                </section>

                <Suspense fallback={<InlineLoading label="Cargando comparador..." />}>
                  <PeriodComparisonPanel
                    incidents={periodBaseIncidents}
                    maxDate={filterOptions.maxDate}
                    minDate={filterOptions.minDate}
                  />
                </Suspense>
                <Suspense fallback={<InlineLoading label="Cargando gráficos..." />}>
                  <ChartsPanel data={chartData} />
                </Suspense>
                <Suspense fallback={<InlineLoading label="Cargando tabla..." />}>
                  <DataTable incidents={filteredIncidents} />
                </Suspense>
              </>
            )}
          </section>
        </main>
      )}

      <footer className="site-footer">
        <div>
          <strong>Créditos</strong>
          <span>Dashboard desarrollado por MartinGarciaK.</span>
        </div>
        <nav aria-label="Perfiles de MartinGarciaK">
          <a href="https://www.linkedin.com/in/martingarciak/" rel="noreferrer" target="_blank">
            <img src="/assets/linkedin-logo.png" alt="" aria-hidden="true" />
            LinkedIn
          </a>
          <a href="https://github.com/MartinGarciaK/" rel="noreferrer" target="_blank">
            <img src="/assets/github-logo.png" alt="" aria-hidden="true" />
            GitHub
          </a>
        </nav>
      </footer>
    </div>
  );
}

function InlineLoading({ label }: { label: string }) {
  return (
    <section className="state-panel compact-state" aria-live="polite">
      <div className="loader" />
      <p>{label}</p>
    </section>
  );
}

function createOptionsFromDatasets(datasets: DatasetFile[], incidents: CrimeIncident[]): FilterOptions {
  const incidentOptions = getFilterOptions(incidents);
  const years = datasets.map((dataset) => dataset.year);

  return {
    ...incidentOptions,
    years,
    minDate: incidentOptions.minDate || (years[0] ? `${years[0]}-01-01` : ""),
    maxDate: incidentOptions.maxDate || (years[years.length - 1] ? `${years[years.length - 1]}-12-31` : ""),
  };
}

export default App;
