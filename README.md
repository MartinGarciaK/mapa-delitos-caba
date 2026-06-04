# Mapa de delitos en CABA - 2016 a 2025

Dashboard interactivo hecho con React, Vite, TypeScript, Leaflet, Supercluster, Leaflet.heat y Recharts para analizar delitos geolocalizados en la Ciudad Autónoma de Buenos Aires entre 2016 y 2025.

Desarrollado por MartinGarciaK:

- LinkedIn: https://www.linkedin.com/in/martingarciak/
- GitHub: https://github.com/MartinGarciaK/

## Funcionalidades

- Mapa CARTO Voyager centrado en CABA.
- Clustering espacial por viewport para trabajar con más de 290.000 registros.
- Modo de visualización por puntos, mapa de calor y coropleta por comunas.
- Popups por incidente con tipo, subtipo, fecha, hora, barrio, comuna, uso de arma/moto e ID.
- Filtros por año, tipo, subtipo, barrio, comuna, búsqueda territorial, fecha y franja horaria.
- Control temporal mensual con reproducción automática.
- Tarjetas resumen con totales, incidentes visibles, registros sin coordenadas, rankings y variación del último año seleccionado contra el anterior.
- Gráficos por año, tipo, comuna, hora, evolución mensual, top barrios, top comunas y comparación interanual por tipo.
- Tabla filtrada con búsqueda y paginación.
- Exportación del resultado filtrado a CSV.
- Vista imprimible del reporte.
- Filtros persistentes y compartibles en la URL.
- Parseo de CSV en Web Worker para no bloquear la interfaz.
- Carga diferida de mapa, gráficos, tabla y comparador para mejorar el arranque.
- Los años arrancan destildados para evitar renderizar todos los datasets al ingresar.
- Manejo de carga, errores y estados sin resultados.

## Requisitos

- Node.js 18 o superior
- npm

## Cómo correr el proyecto

```bash
npm install
npm run dev
```

Luego abrí la URL que indique Vite, normalmente:

```text
http://localhost:5173
```

## Build de producción

```bash
npm run build
npm run preview
```

## Datos

La app carga los CSV desde:

```text
public/datasets.json
public/delitos_2016.csv
...
public/delitos_2025.csv
```

También usa el GeoJSON de comunas:

```text
public/comunas.geojson
```

El GeoJSON de comunas proviene de Buenos Aires Data, recurso "Comunas (GeoJSON)": https://data.buenosaires.gob.ar/dataset/comunas

Para sumar otro año, copiá el CSV en `public`, agregalo a `public/datasets.json` y mantené esta estructura:

- `id-mapa`
- `anio`
- `mes`
- `dia`
- `fecha`
- `franja`
- `tipo`
- `subtipo`
- `uso_arma`
- `uso_moto`
- `barrio`
- `comuna`
- `latitud`
- `longitud`
- `cantidad`

## Preparado para GitHub

Archivos incluidos:

- Código fuente en `src`.
- Assets institucionales en `public/assets`.
- Logos de LinkedIn y GitHub en `public/assets`.
- CSV y GeoJSON en `public`.
- Configuración Vite/TypeScript.
- `.gitignore` para excluir `node_modules`, `dist`, logs y artefactos de TypeScript.

Comandos sugeridos para publicar:

```bash
git init
git add .
git commit -m "Initial CABA crime dashboard"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
```
