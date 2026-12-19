import React, { useState, useEffect } from 'react';
import { MapPin, Eye, Signal, Users, RefreshCw, Filter } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../supabaseClient';
import { MapContainer, TileLayer, Rectangle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './ZoneManagement.css';

const FitBounds = ({ bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (!bounds) return;
    map.fitBounds(bounds, { padding: [24, 24] });
  }, [map, bounds]);
  return null;
};

const ZoneManagement = () => {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [extentPreview, setExtentPreview] = useState(null);

  // Charger les zones au montage du composant
  useEffect(() => {
    loadZones();
    loadStats();
  }, []);

  const loadZones = async () => {
    try {
      setLoading(true);
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Supabase non configuré');
      }

      const { data, error } = await supabase
        .from('boxes')
        .select('zone, latitude, longitude, box_type, status')
        .eq('box_type', 'subbox')
        .order('zone', { ascending: true });

      if (error) {
        throw error;
      }

      const rows = Array.isArray(data) ? data : [];
      const byZone = new Map();
      for (const r of rows) {
        const z = (r.zone || '').trim();
        if (!z) continue;
        const curr = byZone.get(z) || {
          id: z,
          name: z,
          zone_code: z,
          coverage_type: 'full',
          signal_quality: 5,
          fill_color: '#4caf50',
          fill_opacity: 0.6,
          stroke_color: '#1b5e20',
          service_points_count: 0,
          center: { latitude: null, longitude: null },
          _sumLat: 0,
          _sumLon: 0,
          _centerCount: 0
        };

        curr.service_points_count += 1;

        const lat = typeof r.latitude === 'number' ? r.latitude : Number(r.latitude);
        const lon = typeof r.longitude === 'number' ? r.longitude : Number(r.longitude);
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          curr._sumLat += lat;
          curr._sumLon += lon;
          curr._centerCount += 1;
        }

        byZone.set(z, curr);
      }

      const computedZones = Array.from(byZone.values()).map((z) => {
        const c = z._centerCount > 0 ? z._centerCount : 1;
        return {
          id: z.id,
          name: z.name,
          zone_code: z.zone_code,
          coverage_type: z.coverage_type,
          signal_quality: z.signal_quality,
          fill_color: z.fill_color,
          fill_opacity: z.fill_opacity,
          stroke_color: z.stroke_color,
          service_points_count: z.service_points_count,
          center: {
            latitude: z._centerCount > 0 ? z._sumLat / c : null,
            longitude: z._centerCount > 0 ? z._sumLon / c : null
          }
        };
      });

      setZones(computedZones);
      setError(null);
    } catch (err) {
      setError(err?.message || 'Erreur chargement zones');
      console.error('Erreur chargement zones:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleZoomZone = async (zone) => {
    try {
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Supabase non configuré');
      }

      const zoneKey = zone?.zone_code || zone?.name || zone?.id;
      if (!zoneKey) {
        throw new Error('Zone invalide');
      }

      const { data, error } = await supabase
        .from('coverage_zones')
        .select('zone, min_lon, min_lat, max_lon, max_lat')
        .eq('zone', zoneKey)
        .maybeSingle();

      if (error) {
        throw error;
      }

      const minLon = Number(data?.min_lon);
      const minLat = Number(data?.min_lat);
      const maxLon = Number(data?.max_lon);
      const maxLat = Number(data?.max_lat);

      if (![minLon, minLat, maxLon, maxLat].every((n) => Number.isFinite(n))) {
        throw new Error("Aucun extent trouvé pour cette zone (importe d'abord min_lon/min_lat/max_lon/max_lat ou des points).");
      }

      const bounds = [
        [minLat, minLon],
        [maxLat, maxLon]
      ];

      setExtentPreview({
        zone: zoneKey,
        bounds,
        rectangle: bounds
      });
    } catch (err) {
      alert(err?.message || 'Erreur chargement extent');
    }
  };

  const loadStats = async () => {
    try {
      if (!isSupabaseConfigured || !supabase) {
        return;
      }

      const { data, error } = await supabase
        .from('boxes')
        .select('zone, status, box_type', { count: 'exact' })
        .eq('box_type', 'subbox');

      if (error) {
        return;
      }

      const rows = Array.isArray(data) ? data : [];
      const distinctZones = new Set(rows.map((r) => (r.zone || '').trim()).filter(Boolean));
      const activeCount = rows.filter((r) => (r.status || '').toLowerCase() === 'active').length;

      setStats({
        zones: {
          total: distinctZones.size,
          active: activeCount
        },
        service_points: {
          total: rows.length
        },
        requests: {
          coverage_rate: distinctZones.size > 0 ? 100 : 0
        }
      });
    } catch (err) {
      console.error('Erreur chargement stats:', err);
    }
  };

  const getCoverageTypeColor = (type) => {
    const colors = {
      'full': 'bg-green-100 text-green-800',
      'partial': 'bg-yellow-100 text-yellow-800',
      'planned': 'bg-blue-100 text-blue-800',
      'maintenance': 'bg-red-100 text-red-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getCoverageTypeLabel = (type) => {
    const labels = {
      'full': 'Complète',
      'partial': 'Partielle',
      'planned': 'Planifiée',
      'maintenance': 'Maintenance'
    };
    return labels[type] || type;
  };

  const getSignalStars = (quality) => {
    return '⭐'.repeat(quality) + '☆'.repeat(5 - quality);
  };

  const filteredZones = zones.filter(zone => {
    if (filterType === 'all') return true;
    return zone.coverage_type === filterType;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Chargement des zones...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <div className="text-red-600 mr-2">⚠️</div>
          <div>
            <h3 className="text-red-800 font-semibold">Erreur de chargement</h3>
            <p className="text-red-700">{error}</p>
            <button
              onClick={loadZones}
              className="mt-2 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec statistiques */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <MapPin className="h-6 w-6 text-blue-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-800">Gestion des Zones de Couverture FTTH</h2>
          </div>
          <button
            onClick={loadZones}
            className="inline-flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Actualiser
          </button>
        </div>

        {/* Statistiques */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center">
                <MapPin className="h-8 w-8 text-blue-600" />
                <div className="ml-3">
                  <p className="text-blue-600 text-sm font-medium">Zones Totales</p>
                  <p className="text-2xl font-bold text-blue-800">{stats.zones?.total || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center">
                <Signal className="h-8 w-8 text-green-600" />
                <div className="ml-3">
                  <p className="text-green-600 text-sm font-medium">Zones Actives</p>
                  <p className="text-2xl font-bold text-green-800">{stats.zones?.active || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-purple-600" />
                <div className="ml-3">
                  <p className="text-purple-600 text-sm font-medium">Points de Service</p>
                  <p className="text-2xl font-bold text-purple-800">{stats.service_points?.total || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-center">
                <div className="h-8 w-8 bg-orange-600 rounded-full flex items-center justify-center text-white font-bold">%</div>
                <div className="ml-3">
                  <p className="text-orange-600 text-sm font-medium">Taux de Couverture</p>
                  <p className="text-2xl font-bold text-orange-800">{stats.requests?.coverage_rate || 0}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filtres */}
        <div className="flex items-center gap-2 mb-4">
          <Filter className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filtrer par type:</span>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Toutes les zones</option>
            <option value="full">Couverture complète</option>
            <option value="partial">Couverture partielle</option>
            <option value="planned">Planifiée</option>
            <option value="maintenance">En maintenance</option>
          </select>
        </div>
      </div>

      {/* Liste des zones */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">
            Zones de Couverture ({filteredZones.length})
          </h3>
        </div>

        {filteredZones.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <MapPin className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p>Aucune zone trouvée</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredZones.map((zone) => (
              <div key={zone.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="text-lg font-semibold text-gray-800">{zone.name}</h4>
                      <span className="text-sm text-gray-500">({zone.zone_code})</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCoverageTypeColor(zone.coverage_type)}`}>
                        {getCoverageTypeLabel(zone.coverage_type)}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Signal className="h-4 w-4 mr-1" />
                        <span>Signal: {getSignalStars(zone.signal_quality)}</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        <span>Points: {zone.service_points_count}</span>
                      </div>
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span>Centre: {zone.center?.latitude?.toFixed(4)}, {zone.center?.longitude?.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => setSelectedZone(zone)}
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                      title="Voir les détails"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleZoomZone(zone)}
                      className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors"
                      title="Zoom"
                    >
                      <MapPin className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {extentPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Zoom zone: {extentPreview.zone}</h3>
              <button
                onClick={() => setExtentPreview(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="h-[520px] w-full">
              <MapContainer
                center={[0, 0]}
                zoom={2}
                scrollWheelZoom
                className="h-full w-full"
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <FitBounds bounds={extentPreview.bounds} />
                <Rectangle bounds={extentPreview.rectangle} pathOptions={{ color: '#2563eb', weight: 2 }} />
              </MapContainer>
            </div>

            <div className="p-4 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setExtentPreview(null)}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de détails de zone */}
      {selectedZone && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-800">Détails de la Zone {selectedZone.name}</h3>
                <button
                  onClick={() => setSelectedZone(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Code de Zone</label>
                    <p className="text-gray-900">{selectedZone.zone_code}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Type de Couverture</label>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getCoverageTypeColor(selectedZone.coverage_type)}`}>
                      {getCoverageTypeLabel(selectedZone.coverage_type)}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Qualité du Signal</label>
                    <p className="text-gray-900">{getSignalStars(selectedZone.signal_quality)} ({selectedZone.signal_quality}/5)</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Points de Service</label>
                    <p className="text-gray-900">{selectedZone.service_points_count}</p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Centre de la Zone</label>
                  <p className="text-gray-900">
                    Latitude: {selectedZone.center?.latitude}, Longitude: {selectedZone.center?.longitude}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Couleur d'Affichage</label>
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-6 h-6 rounded border"
                      style={{ backgroundColor: selectedZone.fill_color }}
                    ></div>
                    <span className="text-gray-900">{selectedZone.fill_color}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={() => setSelectedZone(null)}
                  className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZoneManagement;
