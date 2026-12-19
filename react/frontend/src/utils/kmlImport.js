// Lecture des fichiers Google Earth (.kmz / .kml) pour l'import des zones.
//
// Un fichier = une zone (ex. CA3Z05.kmz -> zone « CA3Z05 », modifiable dans
// l'écran d'import). Chaque repère (Point) devient un boîtier : son nom est le
// code du boîtier. Les polygones éventuels (contour de la zone) servent à
// calculer l'emprise de la zone sur la carte.
import JSZip from 'jszip';
import { kml as kmlToGeoJSON } from '@tmcw/togeojson';

export const isKmlFile = (name = '') => /\.(kmz|kml)$/i.test(name);

export const zoneFromFileName = (name = '') =>
  name.replace(/\.(kmz|kml)$/i, '').replace(/[_\s]+/g, ' ').trim();

// Texte KML d'un fichier .kml ou .kmz (archive zip contenant doc.kml).
export async function readKmlText(file) {
  if (/\.kml$/i.test(file.name)) return file.text();
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const kmlFiles = Object.keys(zip.files).filter((n) => /\.kml$/i.test(n) && !zip.files[n].dir);
  if (!kmlFiles.length) throw new Error(`${file.name} : aucun fichier .kml dans l'archive`);
  const main = kmlFiles.find((n) => /(^|\/)doc\.kml$/i.test(n)) || kmlFiles[0];
  return zip.file(main).async('string');
}

const prop = (p, keys) => {
  for (const k of keys) {
    const v = p?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
  }
  return null;
};

// Points d'une géométrie (Point, MultiPoint, GeometryCollection).
const pointsOf = (g) => {
  if (!g) return [];
  if (g.type === 'Point') return [g.coordinates];
  if (g.type === 'MultiPoint') return g.coordinates;
  if (g.type === 'GeometryCollection') return g.geometries.flatMap(pointsOf);
  return [];
};

// Toutes les coordonnées des contours (Polygon, MultiPolygon, LineString…).
const outlineCoords = (g) => {
  if (!g) return [];
  switch (g.type) {
    case 'Polygon':
    case 'MultiLineString':
      return g.coordinates.flat();
    case 'MultiPolygon':
      return g.coordinates.flat(2);
    case 'LineString':
      return g.coordinates;
    case 'GeometryCollection':
      return g.geometries.flatMap(outlineCoords);
    default:
      return [];
  }
};

const validLonLat = (c) =>
  Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])
  && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90;

// Convertit un texte KML en boîtiers prêts pour import_subboxes_geojson.
export function kmlTextToBoxes(text, defaultZone) {
  const dom = new DOMParser().parseFromString(text, 'text/xml');
  if (dom.getElementsByTagName('parsererror').length) throw new Error('Fichier KML illisible');
  const gj = kmlToGeoJSON(dom);

  const outline = gj.features.flatMap((f) => outlineCoords(f.geometry)).filter(validLonLat);
  const extent = outline.length
    ? {
        min_lon: Math.min(...outline.map((c) => c[0])),
        min_lat: Math.min(...outline.map((c) => c[1])),
        max_lon: Math.max(...outline.map((c) => c[0])),
        max_lat: Math.max(...outline.map((c) => c[1])),
      }
    : null;

  const boxes = [];
  let unnamed = 0;
  gj.features.forEach((f) => {
    const p = f.properties || {};
    pointsOf(f.geometry).filter(validLonLat).forEach(([lon, lat]) => {
      const name = prop(p, ['name', 'Name', 'SUB', 'Code', 'code']);
      if (!name) { unnamed += 1; return; }
      const city = prop(p, ['City', 'city', 'Ville']);
      const area = prop(p, ['Area', 'area', 'Quartier']);
      const pole = prop(p, ['Pole Code', 'PoleCode', 'pole_code', 'MSAN/OLT', 'msan_olt']);
      boxes.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lon, lat] },
        properties: {
          Zone: prop(p, ['Zone', 'zone', 'ZONE']) || defaultZone,
          Name: name,
          ...(city ? { City: city } : {}),
          ...(area ? { Area: area } : {}),
          ...(pole ? { 'Pole Code': pole } : {}),
        },
      });
    });
  });

  return { boxes, extent, unnamed, polygons: outline.length > 0 };
}

export async function readKmlZone(file) {
  const zone = zoneFromFileName(file.name);
  const parsed = kmlTextToBoxes(await readKmlText(file), zone);
  return { fileName: file.name, zone, detectedZone: zone, ...parsed };
}

// Assemble les zones lues en une seule FeatureCollection à importer.
// La zone saisie dans l'écran remplace celle déduite du nom de fichier.
export function zonesToGeoJSON(zones) {
  const features = zones.flatMap((z) =>
    z.boxes.map((b) => ({
      ...b,
      properties: {
        ...b.properties,
        Zone: b.properties.Zone === z.detectedZone || !b.properties.Zone ? z.zone : b.properties.Zone,
        ...(z.extent || {}),
      },
    })),
  );
  return { type: 'FeatureCollection', name: 'SUB_BOX', features };
}
