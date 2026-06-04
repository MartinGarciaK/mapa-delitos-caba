import type { CrimeStats } from "../types";

interface StatsCardsProps {
  stats: CrimeStats;
}

function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    { label: "Total del dataset", value: stats.totalDataset.toLocaleString("es-AR"), note: "Registros cargados" },
    { label: "Visibles en mapa", value: stats.visibleOnMap.toLocaleString("es-AR"), note: "Con filtros y coordenadas" },
    {
      label: "Sin coordenadas",
      value: stats.missingCoordinates.toLocaleString("es-AR"),
      note: "Registros filtrados fuera del mapa",
    },
    { label: "Tipo más frecuente", value: stats.topType, note: "Según filtros activos" },
    { label: "Subtipo más frecuente", value: stats.topSubtype, note: "Según filtros activos" },
    { label: "Barrio con más casos", value: stats.topBarrio, note: "Según filtros activos" },
    { label: "Variación último año", value: formatVariation(stats.yearOverYearChange), note: "Contra el año anterior filtrado" },
  ];

  return (
    <section className="stats-grid" aria-label="Resumen del dataset">
      {cards.map((card) => (
        <article className="stat-card" key={card.label}>
          <span>{card.label}</span>
          <strong title={card.value}>{card.value}</strong>
          <p>{card.note}</p>
        </article>
      ))}
    </section>
  );
}

function formatVariation(value: number | null): string {
  if (value === null) {
    return "s/d";
  }

  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export default StatsCards;
