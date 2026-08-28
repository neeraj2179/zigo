import React, { useMemo, useRef, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { OLA_MAPS_API_KEY } from '../constants/mapConfig';
import { MapIcons } from '../constants/MapIconsBase64';

interface LocationPoint {
  id: string;
  location: { lat: number; lng: number; name: string } | null;
}

interface Props {
  pickups: LocationPoint[];
  drops: LocationPoint[];
  sheetCoverage?: number;
  selectedVehicleCategory?: string;
  vehicleImageUri?: string;
  vehicleCount?: number;
  /** Live rider location for tracking */
  riderLocation?: { lat: number; lng: number; headingDegrees?: number } | null;
  /** Status/Phase of the trip */
  tripStatus?: string;
}

export default function RoutePreviewMap({
  pickups,
  drops,
  sheetCoverage = 0,
  selectedVehicleCategory = "",
  vehicleImageUri = "",
  vehicleCount = 1,
  riderLocation = null,
  tripStatus = "Accepted",
}: Props) {
  const webViewRef = useRef<WebView>(null);

  // Use primitive string keys for stable memoization so GPS updates do NOT cause html re-creation
  const pickupsKey = useMemo(
    () => JSON.stringify(pickups.filter((p) => p.location).map((p) => ({ lat: p.location!.lat, lng: p.location!.lng, name: p.location!.name }))),
    [pickups]
  );

  const dropsKey = useMemo(
    () => JSON.stringify(drops.filter((d) => d.location).map((d) => ({ lat: d.location!.lat, lng: d.location!.lng, name: d.location!.name }))),
    [drops]
  );

  const html = useMemo(() => {
    const mapIconsJson = JSON.stringify(MapIcons);
    const vcJson = JSON.stringify(selectedVehicleCategory);
    const statusJson = JSON.stringify(tripStatus);

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css"/>
  <script src="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; -webkit-touch-callout:none; -webkit-user-select:none; user-select:none; }
    html, body { width:100%; height:100%; overflow:hidden; background:#e8eaed; font-family:system-ui,-apple-system,sans-serif; }
    #map { position:absolute; inset:0; width:100%; height:100%; }
    .maplibregl-ctrl-bottom-left,.maplibregl-ctrl-bottom-right,
    .maplibregl-ctrl-top-left,.maplibregl-ctrl-top-right { display:none!important; }
    .pin { display:flex; flex-direction:column; align-items:center; pointer-events:none; }
    .pin-label {
      background:#fff; border-radius:4px; padding:2px 6px;
      box-shadow:0 1px 4px rgba(0,0,0,.25);
      font:700 10px/14px sans-serif; color:#1F2937;
      white-space:nowrap; margin-bottom:2px;
    }
    .recenter-btn {
      position: absolute; right: 12px; bottom: 12px; z-index: 10;
      background: #ffffff; border-radius: 20px; padding: 6px 12px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3); border: none;
      font-size: 12px; font-weight: 600; color: #1F2937;
      display: none; align-items: center; gap: 4px; cursor: pointer;
    }
  </style>
</head>
<body>
<div id="map"></div>
<button id="recenter-btn" class="recenter-btn" onclick="handleRecenter()">
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#025EE5" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
  Recenter
</button>

<script>
  var OLA_KEY = "${OLA_MAPS_API_KEY}";
  var PICKUPS = ${pickupsKey};
  var DROPS = ${dropsKey};
  var VC = ${vcJson};
  var STATUS = ${statusJson};
  var MAP_ICONS = ${mapIconsJson};
  var SHEET = ${sheetCoverage};

  var _map = null;
  var _riderMarker = null;
  var _riderMarkerInner = null;
  var _pickupMarkers = [];
  var _dropMarkers = [];
  var _currentRiderLngLat = null;
  var _currentRiderHeading = 0;
  var _animFrameId = null;
  var _userInteracted = false;
  var _allRouteCoords = [];
  var _latestRiderLoc = null;

  function log(m){ try{ window.ReactNativeWebView.postMessage(JSON.stringify({type:'LOG',message:String(m)})); }catch(e){} }

  function getVehicleIconSrc() {
    var vcLower = (VC || '').toLowerCase();
    var is2W = vcLower.indexOf('2 wheeler') > -1 || vcLower.indexOf('scooter') > -1 || vcLower.indexOf('bike') > -1 || vcLower.indexOf('two wheeler') > -1;
    var is3W = vcLower.indexOf('3 wheeler') > -1 || vcLower.indexOf('auto') > -1 || vcLower.indexOf('three wheeler') > -1;
    if (is2W) return MAP_ICONS.bike;
    if (is3W) return MAP_ICONS.auto;
    return MAP_ICONS.truck;
  }

  function makePinEl(name, isPickup){
    var w=document.createElement('div'); w.className='pin';
    var lbl=document.createElement('div'); lbl.className='pin-label';
    lbl.textContent=name||(isPickup?'Pickup':'Drop');
    var color=isPickup?'#025EE5':'#EF4444';
    var ico=document.createElement('div');
    ico.innerHTML='<svg width="22" height="28" viewBox="0 0 22 28">'
      +'<path d="M11 0C5 0 0 5 0 11c0 8 11 17 11 17S22 19 22 11C22 5 17 0 11 0z"'
      +' fill="'+color+'" stroke="#fff" stroke-width="1.5"/>'
      +'<circle cx="11" cy="11" r="4" fill="#fff"/></svg>';
    w.appendChild(lbl); w.appendChild(ico);
    return w;
  }

  function decodePolyline(str){
    var i=0,lat=0,lng=0,res=[];
    while(i<str.length){
      var b,s=0,r=0;
      do{b=str.charCodeAt(i++)-63;r|=(b&0x1f)<<s;s+=5;}while(b>=0x20);
      lat+=((r&1)?~(r>>1):(r>>1)); s=0; r=0;
      do{b=str.charCodeAt(i++)-63;r|=(b&0x1f)<<s;s+=5;}while(b>=0x20);
      lng+=((r&1)?~(r>>1):(r>>1));
      res.push([lng/1e5,lat/1e5]);
    }
    return res;
  }

  function createOrUpdateRiderMarker(lng, lat, heading) {
    if (!_map) return;
    _latestRiderLoc = { lat: lat, lng: lng };
    var iconSrc = getVehicleIconSrc();

    if (!_riderMarker) {
      var el = document.createElement('div');
      el.style.width = '52px';
      el.style.height = '52px';
      el.style.pointerEvents = 'none';

      var inner = document.createElement('div');
      inner.style.width = '100%';
      inner.style.height = '100%';
      inner.style.transform = 'rotate(' + (heading || 0) + 'deg)';
      inner.style.filter = 'drop-shadow(0px 3px 6px rgba(0,0,0,0.4))';

      var img = document.createElement('img');
      img.src = iconSrc;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'contain';

      inner.appendChild(img);
      el.appendChild(inner);

      _riderMarkerInner = inner;
      _currentRiderLngLat = [lng, lat];
      _currentRiderHeading = heading || 0;

      _riderMarker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(_map);

      log('Customer Map: Vehicle marker mounted at ' + lng + ',' + lat);
    } else {
      animateRiderMarker(lng, lat, heading, 800);
    }
  }

  function animateRiderMarker(targetLng, targetLat, targetHeading, durationMs) {
    if (!_riderMarker || !_currentRiderLngLat) return;

    var startLng = _currentRiderLngLat[0];
    var startLat = _currentRiderLngLat[1];
    var startHeading = _currentRiderHeading || 0;
    var endHeading = targetHeading !== undefined && targetHeading !== null ? targetHeading : startHeading;

    var dHeading = (endHeading - startHeading) % 360;
    if (dHeading > 180) dHeading -= 360;
    if (dHeading < -180) dHeading += 360;

    var startTime = performance.now();
    if (_animFrameId) cancelAnimationFrame(_animFrameId);

    function step(now) {
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / (durationMs || 800), 1);
      var ease = 1 - Math.pow(1 - progress, 2);

      var curLng = startLng + (targetLng - startLng) * ease;
      var curLat = startLat + (targetLat - startLat) * ease;
      var curHeading = startHeading + dHeading * ease;

      _currentRiderLngLat = [curLng, curLat];
      _currentRiderHeading = curHeading;

      _riderMarker.setLngLat([curLng, curLat]);
      if (_riderMarkerInner) {
        _riderMarkerInner.style.transform = 'rotate(' + curHeading + 'deg)';
      }

      if (progress < 1) {
        _animFrameId = requestAnimationFrame(step);
      }
    }

    _animFrameId = requestAnimationFrame(step);
  }

  async function fetchAndDrawRoute() {
    if (!_map) return;

    var isGoingToPickup = STATUS === 'Accepted' || STATUS === 'GoingToPickup' || STATUS === 'SearchingRider';
    var isAtPickup = STATUS === 'ArrivedAtPickup' || STATUS === 'AtPickup';
    var isDelivering = STATUS === 'PickedUp' || STATUS === 'Delivering';

    if (isAtPickup) {
      if (_map.getSource('rt')) {
        _map.getSource('rt').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [] } });
      }
      _allRouteCoords = [];
      fitMapToPoints();
      return;
    }

    var origin = null;
    var destination = null;

    if (isGoingToPickup) {
      if (_latestRiderLoc) origin = _latestRiderLoc;
      else if (PICKUPS.length > 0) origin = PICKUPS[0];
      if (PICKUPS.length > 0) destination = PICKUPS[0];
    } else if (isDelivering) {
      if (_latestRiderLoc) origin = _latestRiderLoc;
      else if (PICKUPS.length > 0) origin = PICKUPS[0];
      if (DROPS.length > 0) destination = DROPS[0];
    } else {
      if (PICKUPS.length > 0 && DROPS.length > 0) {
        origin = PICKUPS[0];
        destination = DROPS[0];
      }
    }

    if (!origin || !destination) return;

    try {
      var url = 'https://api.olamaps.io/routing/v1/directions?origin='
        + origin.lat + ',' + origin.lng + '&destination=' + destination.lat + ',' + destination.lng
        + '&api_key=' + OLA_KEY;
      var r = await fetch(url, { method: 'POST', headers: { 'X-Request-Id': 'zigo-' + Date.now() } });
      var data = await r.json();

      if (data.routes && data.routes.length > 0) {
        var route = data.routes[0];
        var poly = route.overview_polyline || (route.legs && route.legs[0] && route.legs[0].polyline);
        var s = typeof poly === 'string' ? poly : (poly ? poly.points : null);
        if (s) {
          var coords = decodePolyline(s);
          _allRouteCoords = coords.slice();

          if (_map.getSource('rt')) {
            _map.getSource('rt').setData({
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: coords }
            });
          } else {
            _map.addSource('rt', {
              type: 'geojson',
              data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }
            });
            _map.addLayer({
              id: 'rt-line',
              type: 'line',
              source: 'rt',
              layout: { 'line-join': 'round', 'line-cap': 'round' },
              paint: { 'line-color': '#025EE5', 'line-width': 5, 'line-opacity': 0.85 }
            });
          }
          fitMapToPoints();
        }
      }
    } catch (e) {
      log('route err: ' + e.message);
    }
  }

  function fitMapToPoints() {
    if (!_map || _userInteracted) return;

    var bounds = new maplibregl.LngLatBounds();
    var hasPoints = false;

    if (_allRouteCoords.length > 0) {
      _allRouteCoords.forEach(function(c){ bounds.extend(c); });
      hasPoints = true;
    } else {
      if (_latestRiderLoc) { bounds.extend([_latestRiderLoc.lng, _latestRiderLoc.lat]); hasPoints = true; }
      PICKUPS.forEach(function(p){ bounds.extend([p.lng, p.lat]); hasPoints = true; });
      DROPS.forEach(function(d){ bounds.extend([d.lng, d.lat]); hasPoints = true; });
    }

    if (!hasPoints) return;

    _map.fitBounds(bounds, {
      padding: { top: 24, bottom: 24, left: 24, right: 24 },
      duration: 800,
      maxZoom: 16
    });
  }

  function handleRecenter() {
    _userInteracted = false;
    document.getElementById('recenter-btn').style.display = 'none';
    if (_latestRiderLoc && _map) {
      _map.easeTo({ center: [_latestRiderLoc.lng, _latestRiderLoc.lat], zoom: 15, duration: 800 });
    } else {
      fitMapToPoints();
    }
  }

  function renderFixedMarkers() {
    if (!_map) return;
    _pickupMarkers.forEach(function(m){ m.remove(); });
    _dropMarkers.forEach(function(m){ m.remove(); });
    _pickupMarkers = [];
    _dropMarkers = [];

    PICKUPS.forEach(function(p) {
      var m = new maplibregl.Marker({ element: makePinEl(p.name, true), anchor: 'bottom' })
        .setLngLat([p.lng, p.lat]).addTo(_map);
      _pickupMarkers.push(m);
    });

    DROPS.forEach(function(d) {
      var m = new maplibregl.Marker({ element: makePinEl(d.name, false), anchor: 'bottom' })
        .setLngLat([d.lng, d.lat]).addTo(_map);
      _dropMarkers.push(m);
    });
  }

  function handleIncomingMessage(e) {
    try {
      var data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (!data || !data.type) return;

      if (data.type === 'UPDATE_LOCATION' && data.riderLocation) {
        var r = data.riderLocation;
        _latestRiderLoc = { lat: r.lat, lng: r.lng };
        createOrUpdateRiderMarker(r.lng, r.lat, r.headingDegrees || r.heading || 0);

        if (_allRouteCoords.length === 0) {
          fetchAndDrawRoute();
        }
      } else if (data.type === 'UPDATE_STATUS') {
        if (data.tripStatus && data.tripStatus !== STATUS) {
          STATUS = data.tripStatus;
          fetchAndDrawRoute();
        }
      }
    } catch (err) {}
  }

  window.addEventListener('message', handleIncomingMessage);
  document.addEventListener('message', handleIncomingMessage);

  var retries = 0;
  async function initMap() {
    if (typeof maplibregl === 'undefined') {
      if (retries++ < 30) { setTimeout(initMap, 400); }
      else { log('MapLibre load failed'); }
      return;
    }

    try {
      var defaultCenter = [76.7179, 30.7046];
      if (PICKUPS.length > 0) defaultCenter = [PICKUPS[0].lng, PICKUPS[0].lat];

      _map = new maplibregl.Map({
        style: 'https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json?api_key=' + OLA_KEY,
        container: 'map',
        center: defaultCenter,
        zoom: 14,
        interactive: true,
        dragPan: true,
        touchZoomRotate: true,
        scrollZoom: true,
        doubleClickZoom: true,
        dragRotate: false,
        touchPitch: false,
        transformRequest: function(url, resourceType) {
          if (url.indexOf('api.olamaps.io') > -1) {
            var sep = url.indexOf('?') > -1 ? '&' : '?';
            return { url: url + sep + 'api_key=' + OLA_KEY };
          }
        }
      });

      _map.on('dragstart', function() {
        _userInteracted = true;
        document.getElementById('recenter-btn').style.display = 'flex';
      });

      _map.on('load', async function() {
        if (_map.dragPan) _map.dragPan.enable();
        if (_map.scrollZoom) _map.scrollZoom.enable();
        if (_map.touchZoomRotate) _map.touchZoomRotate.enable();

        renderFixedMarkers();
        await fetchAndDrawRoute();
        fitMapToPoints();

        try {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_READY' }));
        } catch (_) {}
      });
    } catch (e) {
      log('init err: ' + e.message);
    }
  }

  if (document.readyState === 'complete') { initMap(); }
  else { window.addEventListener('load', initMap); }
</script>
</body>
</html>`;
  }, [pickupsKey, dropsKey, selectedVehicleCategory, tripStatus, sheetCoverage]);

  // Send rider location updates via postMessage ONLY — does not recreate the html string or reload the WebView
  useEffect(() => {
    if (riderLocation && webViewRef.current) {
      webViewRef.current.postMessage(
        JSON.stringify({
          type: 'UPDATE_LOCATION',
          riderLocation: riderLocation,
        })
      );
    }
  }, [riderLocation]);

  // Send status changes
  useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(
        JSON.stringify({
          type: 'UPDATE_STATUS',
          tripStatus: tripStatus,
        })
      );
    }
  }, [tripStatus]);

  const onMessage = (event: any) => {
    try {
      const d = JSON.parse(event.nativeEvent.data);
      if (d.type === 'MAP_READY') {
        if (riderLocation && webViewRef.current) {
          webViewRef.current.postMessage(
            JSON.stringify({
              type: 'UPDATE_LOCATION',
              riderLocation: riderLocation,
            })
          );
        }
      } else if (d.type === 'LOG') {
        console.log('[RoutePreviewMap]', d.message);
      }
    } catch (_) {}
  };

  return (
    <View style={styles.container} pointerEvents="auto">
      <WebView
        ref={webViewRef}
        source={{ html, baseUrl: 'https://api.olamaps.io' }}
        onMessage={onMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        style={styles.map}
        mixedContentMode="always"
        originWhitelist={['*']}
        userAgent="Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36"
        startInLoadingState={true}
        scrollEnabled={Platform.OS === 'android'}
        nestedScrollEnabled={false}
        overScrollMode="never"
        scalesPageToFit={false}
        androidLayerType="hardware"
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator color="#025EE5" size="large" />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#e8eaed', overflow: 'hidden' },
  map: { flex: 1 },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
