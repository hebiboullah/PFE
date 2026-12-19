import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class MapPickerResult {
  final double latitude;
  final double longitude;

  const MapPickerResult({
    required this.latitude,
    required this.longitude,
  });
}

class MapPickerView extends StatefulWidget {
  final double? initialLatitude;
  final double? initialLongitude;

  const MapPickerView({
    super.key,
    this.initialLatitude,
    this.initialLongitude,
  });

  @override
  State<MapPickerView> createState() => _MapPickerViewState();
}

class _MapPickerViewState extends State<MapPickerView> {
  LatLng? _picked;
  final _supabase = Supabase.instance.client;
  bool _loadingCoverage = false;
  List<Polygon> _coveragePolygons = [];
  bool _loadingSubboxes = false;
  List<Marker> _subboxMarkers = [];

  Polygon _extentToPolygon({
    required double minLon,
    required double minLat,
    required double maxLon,
    required double maxLat,
  }) {
    final points = <LatLng>[
      LatLng(minLat, minLon),
      LatLng(minLat, maxLon),
      LatLng(maxLat, maxLon),
      LatLng(maxLat, minLon),
    ];

    return Polygon(
      points: points,
      isFilled: true,
      color: Colors.green.withOpacity(0.18),
      borderColor: Colors.green.shade700,
      borderStrokeWidth: 2,
    );
  }

  Future<void> _loadCoverageZones() async {
    setState(() {
      _loadingCoverage = true;
    });

    try {
      final res = await _supabase
          .from('coverage_zones')
          .select('zone, min_lon, min_lat, max_lon, max_lat')
          .order('zone', ascending: true);

      final rows = (res as List).cast<Map<String, dynamic>>();
      final polygons = <Polygon>[];

      for (final r in rows) {
        final minLon = (r['min_lon'] as num?)?.toDouble();
        final minLat = (r['min_lat'] as num?)?.toDouble();
        final maxLon = (r['max_lon'] as num?)?.toDouble();
        final maxLat = (r['max_lat'] as num?)?.toDouble();

        if (minLon == null || minLat == null || maxLon == null || maxLat == null) {
          continue;
        }

        polygons.add(
          _extentToPolygon(
            minLon: minLon,
            minLat: minLat,
            maxLon: maxLon,
            maxLat: maxLat,
          ),
        );
      }

      setState(() {
        _coveragePolygons = polygons;
      });
    } catch (_) {
      setState(() {
        _coveragePolygons = [];
      });
    } finally {
      if (mounted) {
        setState(() {
          _loadingCoverage = false;
        });
      }
    }
  }

  Future<void> _loadSubboxes() async {
    setState(() {
      _loadingSubboxes = true;
    });

    try {
      final res = await _supabase
          .from('boxes')
          .select('id, zone, code, latitude, longitude, status, box_type')
          .eq('box_type', 'subbox')
          .order('zone', ascending: true);

      final rows = (res as List).cast<Map<String, dynamic>>();
      final markers = <Marker>[];

      for (final r in rows) {
        final lat = (r['latitude'] as num?)?.toDouble();
        final lon = (r['longitude'] as num?)?.toDouble();
        if (lat == null || lon == null) continue;

        final zone = (r['zone'] as String?)?.trim();
        final code = (r['code'] as String?)?.trim();
        final status = (r['status'] as String?)?.trim();
        final label = [
          if (zone != null && zone.isNotEmpty) zone,
          if (code != null && code.isNotEmpty) code,
          if (status != null && status.isNotEmpty) '($status)'
        ].join(' ');

        markers.add(
          Marker(
            point: LatLng(lat, lon),
            width: 34,
            height: 34,
            child: Tooltip(
              message: label.isEmpty ? 'Subbox' : label,
              child: const Icon(
                Icons.router,
                color: Colors.blue,
                size: 30,
              ),
            ),
          ),
        );
      }

      if (!mounted) return;
      setState(() {
        _subboxMarkers = markers;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _subboxMarkers = [];
      });
    } finally {
      if (mounted) {
        setState(() {
          _loadingSubboxes = false;
        });
      }
    }
  }

  @override
  void initState() {
    super.initState();
    if (widget.initialLatitude != null && widget.initialLongitude != null) {
      _picked = LatLng(widget.initialLatitude!, widget.initialLongitude!);
    }

    _loadCoverageZones();
    _loadSubboxes();
  }

  @override
  Widget build(BuildContext context) {
    final center = _picked ?? const LatLng(18.0735, -15.9582); // Nouakchott default

    return Scaffold(
      appBar: AppBar(
        title: const Text('Choisir la position'),
        actions: [
          TextButton(
            onPressed: _picked == null
                ? null
                : () {
                    Navigator.of(context).pop(
                      MapPickerResult(
                        latitude: _picked!.latitude,
                        longitude: _picked!.longitude,
                      ),
                    );
                  },
            child: const Text('Valider'),
          ),
        ],
      ),
      body: FlutterMap(
        options: MapOptions(
          initialCenter: center,
          initialZoom: 16,
          onTap: (tapPosition, point) {
            setState(() {
              _picked = point;
            });
          },
        ),
        children: [
          TileLayer(
            urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            userAgentPackageName: 'ftth',
          ),
          if (_coveragePolygons.isNotEmpty)
            PolygonLayer(
              polygons: _coveragePolygons,
            ),
          if (_subboxMarkers.isNotEmpty || _picked != null)
            MarkerLayer(
              markers: [
                ..._subboxMarkers,
                if (_picked != null)
                  Marker(
                    point: _picked!,
                    width: 44,
                    height: 44,
                    child: const Icon(
                      Icons.location_pin,
                      color: Colors.red,
                      size: 44,
                    ),
                  ),
              ],
            ),
          if (_loadingCoverage)
            Positioned(
              top: 12,
              left: 12,
              right: 12,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: const [
                      SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                      SizedBox(width: 12),
                      Text('Chargement des zones couvertes...'),
                    ],
                  ),
                ),
              ),
            ),
          if (_loadingSubboxes)
            Positioned(
              top: 72,
              left: 12,
              right: 12,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: const [
                      SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                      SizedBox(width: 12),
                      Text('Chargement des subbox...'),
                    ],
                  ),
                ),
              ),
            ),
          Positioned(
            left: 12,
            right: 12,
            bottom: 12,
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  _picked == null
                      ? 'Touchez la carte pour choisir la position.'
                      : 'Lat: ${_picked!.latitude.toStringAsFixed(6)}  |  Lon: ${_picked!.longitude.toStringAsFixed(6)}',
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
