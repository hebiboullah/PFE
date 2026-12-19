import { kmlTextToBoxes, zoneFromFileName, zonesToGeoJSON, isKmlFile } from '../utils/kmlImport';

const KML = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Folder><name>CA3Z05</name>
  <Placemark><name>Zone</name><Polygon><outerBoundaryIs><LinearRing><coordinates>
    -15.96,18.03,0 -15.94,18.03,0 -15.94,18.05,0 -15.96,18.05,0 -15.96,18.03,0
  </coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>
  <Placemark><name>P-CA3Z05X1</name><Point><coordinates>-15.9537,18.0417,0</coordinates></Point></Placemark>
  <Placemark><name>P-CA3Z05X2</name>
    <ExtendedData><Data name="Pole Code"><value>OLT-1</value></Data></ExtendedData>
    <Point><coordinates>-15.9500,18.0400</coordinates></Point></Placemark>
  <Placemark><Point><coordinates>-15.95,18.04</coordinates></Point></Placemark>
</Folder></Document></kml>`;

test('lit les boîtiers et le contour d\u2019un KML', () => {
  const r = kmlTextToBoxes(KML, 'CA3Z05');
  expect(r.boxes).toHaveLength(2);
  expect(r.unnamed).toBe(1);
  expect(r.boxes[0].properties).toEqual({ Zone: 'CA3Z05', Name: 'P-CA3Z05X1' });
  expect(r.boxes[0].geometry.coordinates).toEqual([-15.9537, 18.0417]);
  expect(r.boxes[1].properties['Pole Code']).toBe('OLT-1');
  expect(r.extent).toEqual({ min_lon: -15.96, min_lat: 18.03, max_lon: -15.94, max_lat: 18.05 });
});

test('zone déduite du nom de fichier et renommable', () => {
  expect(isKmlFile('CA3Z05.KMZ')).toBe(true);
  expect(zoneFromFileName('CA3Z05.kmz')).toBe('CA3Z05');
  const r = kmlTextToBoxes(KML, 'CA3Z05');
  const geo = zonesToGeoJSON([{ ...r, zone: 'Zone5', detectedZone: 'CA3Z05' }]);
  expect(geo.features.map((f) => f.properties.Zone)).toEqual(['Zone5', 'Zone5']);
  expect(geo.features[0].properties.min_lon).toBe(-15.96);
});
