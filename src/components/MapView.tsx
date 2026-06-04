import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import type { Feature, FeatureCollection, Point } from "geojson";
import Supercluster from "supercluster";
import "leaflet.heat";
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { CrimeIncident } from "../types";
import { hasValidCoordinates } from "../utils/csv";

interface MapViewProps {
  incidents: CrimeIncident[];
}

interface MappedIncident extends CrimeIncident {
  latitud: number;
  longitud: number;
}

interface ClusterProperties {
  cluster?: boolean;
  cluster_id?: number;
  point_count?: number;
  point_count_abbreviated?: string | number;
  incident?: MappedIncident;
}

type CrimeFeature = Feature<Point, ClusterProperties>;
type OverlayMode = "points" | "heat" | "comunas";

const CABA_CENTER: [number, number] = [-34.61, -58.38];
const CABA_BOUNDS: [number, number, number, number] = [-58.56, -34.72, -58.32, -34.52];
const iconCache = new Map<string, L.DivIcon>();
const BASE_MAP_URL = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const BASE_MAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

const typeColors: Record<string, string> = {
  Robo: "#f5b301",
  Hurto: "#0f7fbc",
  Homicidios: "#b91c1c",
  Lesiones: "#1d4ed8",
  "Hurto automotor": "#38bdf8",
  "Robo automotor": "#0b1220",
};

function MapView({ incidents }: MapViewProps) {
  const [bounds, setBounds] = useState<[number, number, number, number]>(CABA_BOUNDS);
  const [zoom, setZoom] = useState(12);
  const [overlayMode, setOverlayMode] = useState<OverlayMode>("points");
  const [comunasGeoJson, setComunasGeoJson] = useState<FeatureCollection | null>(null);

  const mappedIncidents = useMemo(
    () =>
      incidents.filter(hasValidCoordinates).map((incident) => ({
        ...incident,
        latitud: incident.latitud as number,
        longitud: incident.longitud as number,
      })),
    [incidents],
  );

  const points = useMemo<CrimeFeature[]>(
    () =>
      mappedIncidents.map((incident) => ({
        type: "Feature",
        properties: { incident },
        geometry: {
          type: "Point",
          coordinates: [incident.longitud, incident.latitud],
        },
      })),
    [mappedIncidents],
  );

  const clusterIndex = useMemo(
    () =>
      new Supercluster<ClusterProperties, ClusterProperties>({
        radius: 65,
        maxZoom: 17,
        minPoints: 4,
      }).load(points),
    [points],
  );

  const clusters = useMemo(() => clusterIndex.getClusters(bounds, zoom), [bounds, clusterIndex, zoom]);
  const comunaCounts = useMemo(() => countByComuna(mappedIncidents), [mappedIncidents]);

  useEffect(() => {
    fetch("/comunas.geojson")
      .then((response) => {
        if (!response.ok) {
          throw new Error("No se pudo cargar comunas.geojson");
        }

        return response.json() as Promise<FeatureCollection>;
      })
      .then(setComunasGeoJson)
      .catch(() => setComunasGeoJson(null));
  }, []);

  return (
    <div className="map-shell">
      <MapContainer center={CABA_CENTER} zoom={12} minZoom={10} maxZoom={20} scrollWheelZoom className="leaflet-map">
        <TileLayer attribution={BASE_MAP_ATTRIBUTION} maxZoom={20} subdomains="abcd" url={BASE_MAP_URL} />
        <ViewportTracker onChange={(nextBounds, nextZoom) => {
          setBounds(nextBounds);
          setZoom(nextZoom);
        }} />
        <FitMapToIncidents incidents={mappedIncidents} />
        {overlayMode === "heat" && <HeatLayer incidents={mappedIncidents} />}
        {overlayMode === "comunas" && comunasGeoJson && (
          <ComunasLayer counts={comunaCounts} geoJson={comunasGeoJson} />
        )}
        {overlayMode === "points" && clusters.map((cluster) => {
          const [longitude, latitude] = cluster.geometry.coordinates;
          const properties = cluster.properties;

          if (properties.cluster) {
            const count = properties.point_count ?? 0;
            return (
              <ClusterMarker
                key={`cluster-${properties.cluster_id}`}
                clusterId={properties.cluster_id ?? 0}
                count={count}
                index={clusterIndex}
                latitude={latitude}
                longitude={longitude}
              />
            );
          }

          const incident = properties.incident;
          if (!incident) {
            return null;
          }

          return (
            <Marker key={incident.id} position={[latitude, longitude]} icon={getCrimeIcon(incident.tipo)}>
              <CrimePopup incident={incident} />
            </Marker>
          );
        })}
      </MapContainer>
      <div className="map-overlay-control" aria-label="Visualizacion de datos">
        <button className={overlayMode === "points" ? "active" : ""} type="button" onClick={() => setOverlayMode("points")}>
          Puntos
        </button>
        <button className={overlayMode === "heat" ? "active" : ""} type="button" onClick={() => setOverlayMode("heat")}>
          Calor
        </button>
        <button
          className={overlayMode === "comunas" ? "active" : ""}
          type="button"
          onClick={() => setOverlayMode("comunas")}
        >
          Comunas
        </button>
      </div>
      {mappedIncidents.length === 0 && (
        <div className="empty-map-message">No hay incidentes geolocalizados para los filtros aplicados.</div>
      )}
    </div>
  );
}

function ComunasLayer({
  counts,
  geoJson,
}: {
  counts: Map<string, number>;
  geoJson: FeatureCollection;
}) {
  const maxCount = Math.max(...Array.from(counts.values()), 1);

  return (
    <GeoJSON
      key={Array.from(counts.entries()).map(([key, value]) => `${key}:${value}`).join("|")}
      data={geoJson}
      style={(feature) => {
        const comuna = normalizeComunaName(feature?.properties?.comuna);
        const count = counts.get(comuna) ?? 0;
        const intensity = count / maxCount;

        return {
          color: "#082f49",
          fillColor: getChoroplethColor(intensity),
          fillOpacity: count === 0 ? 0.08 : 0.28 + intensity * 0.52,
          opacity: 0.78,
          weight: 1.3,
        };
      }}
      onEachFeature={(feature, layer) => {
        const comuna = normalizeComunaName(feature.properties?.comuna);
        const count = counts.get(comuna) ?? 0;
        layer.bindTooltip(`${comuna}: ${count.toLocaleString("es-AR")} incidentes`, {
          sticky: true,
        });
      }}
    />
  );
}

function countByComuna(incidents: MappedIncident[]): Map<string, number> {
  const counts = new Map<string, number>();

  incidents.forEach((incident) => {
    if (incident.comuna) {
      counts.set(incident.comuna, (counts.get(incident.comuna) ?? 0) + incident.cantidad);
    }
  });

  return counts;
}

function normalizeComunaName(value: unknown): string {
  const number = Number.parseInt(String(value ?? "").replace(/\D/g, ""), 10);
  return Number.isFinite(number) ? `COMUNA ${number}` : "Sin dato";
}

function getChoroplethColor(intensity: number): string {
  if (intensity > 0.8) return "#b91c1c";
  if (intensity > 0.6) return "#f97316";
  if (intensity > 0.4) return "#f5b301";
  if (intensity > 0.2) return "#38bdf8";
  return "#0f7fbc";
}

function HeatLayer({ incidents }: { incidents: MappedIncident[] }) {
  const map = useMap();

  useEffect(() => {
    const heatPoints = incidents.map(
      (incident) => [incident.latitud, incident.longitud, Math.min(incident.cantidad, 10)] as L.HeatLatLngTuple,
    );
    const layer = L.heatLayer(heatPoints, {
      radius: 24,
      blur: 20,
      maxZoom: 17,
      minOpacity: 0.22,
      gradient: {
        0.2: "#0f7fbc",
        0.45: "#38bdf8",
        0.7: "#f5b301",
        1: "#b91c1c",
      },
    });

    layer.addTo(map);

    return () => {
      layer.remove();
    };
  }, [incidents, map]);

  return null;
}

function FitMapToIncidents({ incidents }: { incidents: MappedIncident[] }) {
  const map = useMap();

  useEffect(() => {
    if (incidents.length === 0) {
      return;
    }

    const bounds = incidents.reduce(
      (currentBounds, incident) => ({
        south: Math.min(currentBounds.south, incident.latitud),
        north: Math.max(currentBounds.north, incident.latitud),
        west: Math.min(currentBounds.west, incident.longitud),
        east: Math.max(currentBounds.east, incident.longitud),
      }),
      { south: Infinity, north: -Infinity, west: Infinity, east: -Infinity },
    );

    if (bounds.south === bounds.north && bounds.west === bounds.east) {
      map.setView([bounds.south, bounds.west], 15);
      return;
    }

    map.fitBounds(
      [
        [bounds.south, bounds.west],
        [bounds.north, bounds.east],
      ],
      { animate: false, maxZoom: 15, padding: [32, 32] },
    );
  }, [incidents, map]);

  return null;
}

function ViewportTracker({
  onChange,
}: {
  onChange: (bounds: [number, number, number, number], zoom: number) => void;
}) {
  const map = useMap();

  const emitViewport = () => {
    const mapBounds = map.getBounds();
    onChange(
      [
        mapBounds.getWest(),
        mapBounds.getSouth(),
        mapBounds.getEast(),
        mapBounds.getNorth(),
      ],
      Math.round(map.getZoom()),
    );
  };

  useEffect(() => {
    emitViewport();
  }, []);

  useMapEvents({
    moveend: emitViewport,
    zoomend: emitViewport,
  });

  return null;
}

function ClusterMarker({
  clusterId,
  count,
  index,
  latitude,
  longitude,
}: {
  clusterId: number;
  count: number;
  index: Supercluster<ClusterProperties, ClusterProperties>;
  latitude: number;
  longitude: number;
}) {
  const map = useMap();

  return (
    <Marker
      position={[latitude, longitude]}
      icon={getClusterIcon(count)}
      eventHandlers={{
        click: () => {
          const expansionZoom = Math.min(index.getClusterExpansionZoom(clusterId), 20);
          map.setView([latitude, longitude], expansionZoom, { animate: true });
        },
      }}
    />
  );
}

function CrimePopup({ incident }: { incident: MappedIncident }) {
  return (
    <Popup>
      <div className="popup-content">
        <strong>{incident.tipo}</strong>
        <span>ID: {incident.id}</span>
        <span>Año: {incident.anio ?? "Sin dato"}</span>
        <span>Fecha: {incident.fecha}</span>
        <span>
          Franja horaria: {incident.franjaHoraria === null ? "Sin dato" : `${incident.franjaHoraria}:00`}
        </span>
        <span>Subtipo: {incident.subtipo ?? "Sin dato"}</span>
        <span>Uso de arma: {incident.usoArma ?? "Sin dato"}</span>
        <span>Uso de moto: {incident.usoMoto ?? "Sin dato"}</span>
        <span>Barrio: {incident.barrio ?? "Sin dato"}</span>
        <span>Comuna: {incident.comuna ?? "Sin dato"}</span>
        <span>Cantidad: {incident.cantidad.toLocaleString("es-AR")}</span>
      </div>
    </Popup>
  );
}

function getCrimeIcon(type: string): L.DivIcon {
  const color = typeColors[type] ?? "#334155";
  const cacheKey = `${type}-${color}`;
  const cachedIcon = iconCache.get(cacheKey);

  if (cachedIcon) {
    return cachedIcon;
  }

  const icon = L.divIcon({
    className: "crime-marker",
    html: `<span style="background:${color}"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

  iconCache.set(cacheKey, icon);
  return icon;
}

function getClusterIcon(count: number): L.DivIcon {
  const size = count < 100 ? 34 : count < 1000 ? 42 : 52;
  const label = count > 999 ? `${Math.round(count / 100) / 10}k` : count.toString();
  const cacheKey = `cluster-${size}-${label}`;
  const cachedIcon = iconCache.get(cacheKey);

  if (cachedIcon) {
    return cachedIcon;
  }

  const icon = L.divIcon({
    className: "cluster-marker",
    html: `<span style="width:${size}px;height:${size}px">${label}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

  iconCache.set(cacheKey, icon);
  return icon;
}

export default MapView;
