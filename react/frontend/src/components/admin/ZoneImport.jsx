import React, { useState, useRef } from 'react';
import { Upload, MapPin, CheckCircle, AlertCircle, FileText, Download } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../supabaseClient';
import * as XLSX from 'xlsx';
import { isKmlFile, readKmlZone, zonesToGeoJSON } from '../../utils/kmlImport';

const ZoneImport = () => {
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [geojsonData, setGeojsonData] = useState(null);
  const [manualInput, setManualInput] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const fileInputRef = useRef(null);
  // Fichiers Google Earth lus (un fichier = une zone)
  const [kmlZones, setKmlZones] = useState([]);
  const [readingKml, setReadingKml] = useState(false);

  const handleKmlFiles = async (files) => {
    setReadingKml(true);
    setImportResult(null);
    const zones = [];
    const errors = [];
    for (const f of files) {
      try {
        zones.push(await readKmlZone(f));
      } catch (e) {
        errors.push(`${f.name} : ${e.message || 'lecture impossible'}`);
      }
    }
    setKmlZones(zones);
    const geo = zonesToGeoJSON(zones);
    setGeojsonData(geo.features.length ? geo : null);
    setFile({ name: files.length === 1 ? files[0].name : `${files.length} fichiers Google Earth` });
    if (errors.length || !geo.features.length) {
      setImportResult({
        success: false,
        message: geo.features.length ? 'Certains fichiers n\'ont pas pu être lus' : 'Aucun boîtier (repère nommé) trouvé dans ces fichiers',
        errors,
      });
    }
    setReadingKml(false);
  };

  const renameKmlZone = (index, zone) => {
    const next = kmlZones.map((z, i) => (i === index ? { ...z, zone } : z));
    setKmlZones(next);
    setGeojsonData(zonesToGeoJSON(next));
  };

  // Exemple de GeoJSON pour aider l'utilisateur
  const exampleGeoJSON = {
    "type": "FeatureCollection",
    "features": [
      {
        "type": "Feature",
        "geometry": {
          "type": "Polygon",
          "coordinates": [
            [
              [-15.9300, 18.1200],
              [-15.9400, 18.1150],
              [-15.9450, 18.1250],
              [-15.9350, 18.1300],
              [-15.9250, 18.1250],
              [-15.9300, 18.1200]
            ]
          ]
        },
        "properties": {
          "name": "NOUVELLE_ZONE",
          "zone": "NZ01",
          "visibility": true,
          "open": "1",
          "fill": "#4caf50",
          "fill-opacity": 0.6
        }
      },
      {
        "type": "Feature",
        "geometry": {
          "type": "Point",
          "coordinates": [-15.9320, 18.1220]
        },
        "properties": {
          "zone": "NZ01",
          "name": "NZ01-001"
        }
      }
    ]
  };

  const handleFileSelect = (event) => {
    const allFiles = Array.from(event.target.files || []);
    const kmlFiles = allFiles.filter((f) => isKmlFile(f.name));
    if (kmlFiles.length) {
      handleKmlFiles(kmlFiles);
      return;
    }
    setKmlZones([]);
    const selectedFile = allFiles[0];
    if (selectedFile) {
      if (
        selectedFile.type === 'application/json' ||
        selectedFile.name.endsWith('.geojson') ||
        selectedFile.name.endsWith('.json')
      ) {
        setFile(selectedFile);
        
        // Lire le contenu du fichier
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const jsonData = JSON.parse(e.target.result);
            setGeojsonData(jsonData);
            setImportResult(null);
          } catch (error) {
            setImportResult({
              success: false,
              message: 'Erreur de lecture du fichier JSON'
            });
          }
        };
        reader.readAsText(selectedFile);
      } else if (selectedFile.name.endsWith('.xlsx')) {
        setFile(selectedFile);
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames?.[0];
            if (!firstSheetName) {
              setImportResult({
                success: false,
                message: 'Fichier Excel vide (aucune feuille)'
              });
              return;
            }

            const worksheet = workbook.Sheets[firstSheetName];
            const rows = XLSX.utils.sheet_to_json(worksheet, { defval: null });
            const getValue = (row, keys) => {
              for (const k of keys) {
                const v = row?.[k];
                if (v !== undefined && v !== null && String(v).trim() !== '') return v;
              }
              return null;
            };

            const toNumber = (v) => {
              if (v === undefined || v === null) return null;
              const s = String(v).trim();
              if (!s) return null;
              const normalized = s.replace(',', '.');
              const n = Number(normalized);
              return Number.isFinite(n) ? n : null;
            };

            const features = rows
              .map((row) => {
                const zone = getValue(row, ['Zone', 'zone']);
                const name = getValue(row, ['SUB', 'Sub', 'sub', 'Name', 'Text', 'Code', 'code', 'Nom', 'name']);
                const lat = getValue(row, ['Latitude', 'latitude', 'lat', 'Lat']);
                const lon = getValue(row, ['Longitude', 'longitude', 'long', 'Long', 'lon', 'Lng']);
                const city = getValue(row, ['City', 'city', 'Ville']);
                const area = getValue(row, ['Area', 'area', 'Quartier']);
                const pole = getValue(row, ['Code zoen', 'Code zone', 'Pole Code', 'PoleCode', 'pole_code', 'MSAN/OLT', 'msan_olt']);
                const minLon = getValue(row, ['min_lon', 'minLon', 'Min Lon', 'MinLon', 'MIN_LON']);
                const minLat = getValue(row, ['min_lat', 'minLat', 'Min Lat', 'MinLat', 'MIN_LAT']);
                const maxLon = getValue(row, ['max_lon', 'maxLon', 'Max Lon', 'MaxLon', 'MAX_LON']);
                const maxLat = getValue(row, ['max_lat', 'maxLat', 'Max Lat', 'MaxLat', 'MAX_LAT']);

                const latNum = toNumber(lat);
                const lonNum = toNumber(lon);
                const minLonNum = toNumber(minLon);
                const minLatNum = toNumber(minLat);
                const maxLonNum = toNumber(maxLon);
                const maxLatNum = toNumber(maxLat);

                if (!zone || !name || !Number.isFinite(latNum) || !Number.isFinite(lonNum)) return null;

                return {
                  type: 'Feature',
                  properties: {
                    Zone: String(zone),
                    Name: String(name),
                    Text: String(name),
                    lat: latNum,
                    long: lonNum,
                    ...(Number.isFinite(minLonNum) ? { min_lon: minLonNum } : {}),
                    ...(Number.isFinite(minLatNum) ? { min_lat: minLatNum } : {}),
                    ...(Number.isFinite(maxLonNum) ? { max_lon: maxLonNum } : {}),
                    ...(Number.isFinite(maxLatNum) ? { max_lat: maxLatNum } : {}),
                    ...(city ? { City: String(city) } : {}),
                    ...(area ? { Area: String(area) } : {}),
                    ...(pole ? { 'Pole Code': String(pole) } : {})
                  },
                  geometry: {
                    type: 'Point',
                    coordinates: [lonNum, latNum, 0.0]
                  }
                };
              })
              .filter(Boolean);

            setGeojsonData({
              type: 'FeatureCollection',
              name: 'SUB_BOX',
              features
            });
            setImportResult(null);
          } catch (error) {
            setImportResult({
              success: false,
              message: 'Erreur de lecture du fichier Excel'
            });
          }
        };
        reader.readAsArrayBuffer(selectedFile);
      } else {
        setImportResult({
          success: false,
          message: 'Veuillez sélectionner un fichier .kmz, .kml, .json, .geojson ou .xlsx'
        });
      }
    }
  };

  const handleManualInput = () => {
    try {
      const jsonData = JSON.parse(manualInput);
      setGeojsonData(jsonData);
      setFile({ name: 'saisie_manuelle.geojson' });
      setImportResult(null);
      setShowManualInput(false);
    } catch (error) {
      setImportResult({
        success: false,
        message: 'JSON invalide. Vérifiez la syntaxe.'
      });
    }
  };

  const importZone = async () => {
    if (!geojsonData) {
      setImportResult({
        success: false,
        message: 'Aucune donnée GeoJSON à importer'
      });
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setImportResult({
        success: false,
        message: 'Supabase non configuré (REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY)'
      });
      return;
    }

    setImporting(true);
    setImportResult(null);

    try {
      const { data, error } = await supabase.rpc('import_subboxes_geojson', {
        p_geojson: geojsonData,
        p_default_city: null,
        p_default_area: null,
        p_default_box_type: 'subbox',
        p_default_status: 'active'
      });

      if (error) {
        throw error;
      }

      setImportResult({
        success: true,
        message: 'Import réussi !',
        zones_created: 0,
        points_created: data?.imported ?? 0,
        errors: (data?.errors ?? 0) > 0 ? [`Erreurs lors de l'import: ${data.errors}`] : []
      });

      setFile(null);
      setGeojsonData(null);
      setKmlZones([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setImportResult({
        success: false,
        message: error?.message || 'Erreur lors de l\'import'
      });
    } finally {
      setImporting(false);
    }
  };

  const downloadExample = () => {
    const dataStr = JSON.stringify(exampleGeoJSON, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = 'exemple_zone_ftth.geojson';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center mb-6">
        <MapPin className="h-6 w-6 text-blue-600 mr-2" />
        <h2 className="text-2xl font-bold text-gray-800">Import de Zones de Couverture FTTH</h2>
      </div>

      {/* Section d'aide */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start">
          <FileText className="h-5 w-5 text-blue-600 mt-0.5 mr-2" />
          <div>
            <h3 className="font-semibold text-blue-800 mb-2">Formats acceptés</h3>
            <p className="text-blue-700 text-sm mb-3">
              Fichiers Google Earth (.kmz ou .kml) : un fichier par zone, le nom du fichier
              devient le nom de la zone (ex. CA3Z05.kmz → CA3Z05) et chaque repère nommé
              devient un boîtier. Vous pouvez en choisir plusieurs d'un coup. Les GeoJSON
              et Excel restent acceptés.
            </p>
            <button
              onClick={downloadExample}
              className="inline-flex items-center px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
            >
              <Download className="h-4 w-4 mr-1" />
              Télécharger un exemple
            </button>
          </div>
        </div>
      </div>

      {/* Options d'import */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Import par fichier */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
          <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Import par Fichier</h3>
          <p className="text-gray-500 text-sm mb-4">
            Fichiers Google Earth <strong>.kmz / .kml</strong> (plusieurs à la fois,
            un fichier par zone), ou .geojson, .json, .xlsx
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".kmz,.kml,.json,.geojson,.xlsx"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
          >
            <Upload className="h-4 w-4 mr-2" />
            {readingKml ? 'Lecture…' : 'Choisir des fichiers'}
          </label>
        </div>

        {/* Saisie manuelle */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-green-400 transition-colors">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Saisie Manuelle</h3>
          <p className="text-gray-500 text-sm mb-4">
            Collez directement votre GeoJSON
          </p>
          <button
            onClick={() => setShowManualInput(!showManualInput)}
            className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <FileText className="h-4 w-4 mr-2" />
            Saisie manuelle
          </button>
        </div>
      </div>

      {/* Zone de saisie manuelle */}
      {showManualInput && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Collez votre GeoJSON ici :
          </label>
          <textarea
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            className="w-full h-40 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
            placeholder={JSON.stringify(exampleGeoJSON, null, 2)}
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleManualInput}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
            >
              Valider JSON
            </button>
            <button
              onClick={() => {
                setShowManualInput(false);
                setManualInput('');
              }}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Fichier sélectionné */}
      {file && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <FileText className="h-5 w-5 text-gray-500 mr-2" />
              <span className="text-gray-700 font-medium">{file.name}</span>
            </div>
            {geojsonData && (
              <div className="text-sm text-gray-500">
                {geojsonData.features?.length || 0} éléments détectés
              </div>
            )}
          </div>
          {kmlZones.length > 0 && (
            <table className="w-full mt-4 text-sm">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="py-1 font-medium">Fichier</th>
                  <th className="py-1 font-medium">Zone (modifiable)</th>
                  <th className="py-1 font-medium text-right">Boîtiers</th>
                  <th className="py-1 font-medium text-right">Contour</th>
                </tr>
              </thead>
              <tbody>
                {kmlZones.map((z, i) => (
                  <tr key={z.fileName} className="border-t border-gray-200">
                    <td className="py-1 pr-2 text-gray-700">{z.fileName}</td>
                    <td className="py-1 pr-2">
                      <input
                        value={z.zone}
                        onChange={(e) => renameKmlZone(i, e.target.value)}
                        className="w-full max-w-[12rem] px-2 py-1 border border-gray-300 rounded"
                      />
                    </td>
                    <td className="py-1 text-right">
                      {z.boxes.length}
                      {z.unnamed > 0 && (
                        <span className="text-amber-600" title="Repères sans nom ignorés"> (+{z.unnamed} sans nom)</span>
                      )}
                    </td>
                    <td className="py-1 text-right">{z.polygons ? 'oui' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Bouton d'import */}
      {geojsonData && (
        <div className="flex justify-center mb-6">
          <button
            onClick={importZone}
            disabled={importing}
            className={`inline-flex items-center px-6 py-3 rounded-lg font-semibold text-white transition-colors ${
              importing
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {importing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Import en cours...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Importer dans la base de données
              </>
            )}
          </button>
        </div>
      )}

      {/* Résultat de l'import */}
      {importResult && (
        <div className={`border rounded-lg p-4 ${
          importResult.success 
            ? 'bg-green-50 border-green-200' 
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-start">
            {importResult.success ? (
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 mr-2" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 mr-2" />
            )}
            <div>
              <p className={`font-semibold ${
                importResult.success ? 'text-green-800' : 'text-red-800'
              }`}>
                {importResult.message}
              </p>
              
              {importResult.success && (
                <div className="mt-2 text-green-700 text-sm">
                  <p>✅ Zones créées: {importResult.zones_created}</p>
                  <p>✅ Points de service créés: {importResult.points_created}</p>
                </div>
              )}
              
              {importResult.errors && importResult.errors.length > 0 && (
                <div className="mt-2">
                  <p className="text-yellow-700 font-medium text-sm">Avertissements:</p>
                  <ul className="text-yellow-600 text-sm mt-1">
                    {importResult.errors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZoneImport;
