import React, { useMemo, useRef } from 'react';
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
  /** Number of real vehicles from the API — controls how many map markers are shown */
  vehicleCount?: number;
  /** Live rider location for tracking screen */
  riderLocation?: { lat: number; lng: number } | null;
}

export default function RoutePreviewMap({ pickups, drops, sheetCoverage = 0.70, selectedVehicleCategory = "", vehicleImageUri = "", vehicleCount = 1, riderLocation = null }: Props) {
    const webViewRef = useRef<WebView>(null);

    const pickupPoints = useMemo(() =>
      pickups.filter(p => p.location).map(p => ({
        lat: p.location!.lat, lng: p.location!.lng, name: p.location!.name,
      })), [pickups]);

    const dropPoints = useMemo(() =>
      drops.filter(d => d.location).map(d => ({
        lat: d.location!.lat, lng: d.location!.lng, name: d.location!.name,
      })), [drops]);

    const allPoints = useMemo(() => [...pickupPoints, ...dropPoints], [pickupPoints, dropPoints]);

    const html = useMemo(() => {
      const pj = JSON.stringify(pickupPoints);
      const dj = JSON.stringify(dropPoints);
      const aj = JSON.stringify(allPoints);
      const sc = sheetCoverage;
      const vc = JSON.stringify(selectedVehicleCategory);
      const vUri = JSON.stringify(vehicleImageUri);
      const vCount = Math.max(1, vehicleCount); // at least 1, never more than 5
      const rLoc = JSON.stringify(riderLocation);
      const mapIconsJson = JSON.stringify(MapIcons);

      return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css"/>
  <script src="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body { width:100%; height:100%; overflow:hidden; background:#e8eaed; }
    #map { position:absolute; inset:0; }
    .maplibregl-ctrl-bottom-left,.maplibregl-ctrl-bottom-right,
    .maplibregl-ctrl-top-left,.maplibregl-ctrl-top-right { display:none!important; }
    .pin { display:flex; flex-direction:column; align-items:center; pointer-events:none; }
    .pin-label {
      background:#fff; border-radius:4px; padding:2px 6px;
      box-shadow:0 1px 3px rgba(0,0,0,.22);
      font:700 10px/14px sans-serif; color:#1F2937;
      white-space:nowrap; margin-bottom:2px;
    }
  </style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/olamaps-web-sdk@latest/dist/olamaps-web-sdk.umd.js"></script>
<script>
  function log(m){ try{ window.ReactNativeWebView.postMessage(JSON.stringify({type:'LOG',message:String(m)})); }catch(e){} }

  var PICKUPS = ${pj};
  var DROPS   = ${dj};
  var ALL     = ${aj};
  var SHEET   = ${sc};
  var VC      = ${vc};
  var VURI    = ${vUri};
  var VEHICLE_COUNT = ${vCount};
  var RIDER_LOC = ${rLoc};
  var MAP_ICONS = ${mapIconsJson};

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

  async function fetchRoute(){
    if(ALL.length<2) return null;
    try{
      var o=ALL[0], d=ALL[ALL.length-1];
      var url='https://api.olamaps.io/routing/v1/directions?origin='
        +o.lat+','+o.lng+'&destination='+d.lat+','+d.lng
        +'&api_key=${OLA_MAPS_API_KEY}';
      if(ALL.length>2)
        url+='&waypoints='+ALL.slice(1,-1).map(function(p){return p.lat+','+p.lng;}).join('|');
      var r=await fetch(url,{method:'POST',headers:{'X-Request-Id':'zigo-'+Date.now()}});
      var data=await r.json();
      if(data.routes&&data.routes.length>0){
        var route=data.routes[0];
        var poly=route.overview_polyline||(route.legs&&route.legs[0]&&route.legs[0].polyline);
        var s=typeof poly==='string'?poly:(poly?poly.points:null);
        if(s) return decodePolyline(s);
      }
    }catch(e){log('route err: '+e.message);}
    return null;
  }

  // Store raw coordinate arrays instead of LngLatBounds object
  var _allCoords = [];  // [[lng,lat], ...]

  window._fitRoute = function(){
    if(!_map){ log('_fitRoute: no map'); return; }
    if(_allCoords.length === 0){ log('_fitRoute: no coords'); return; }

    var bounds = new maplibregl.LngLatBounds();
    _allCoords.forEach(function(c){ bounds.extend(c); });

    var H = window.innerHeight;
    var maxBottom = H - 120; // Ensure at least 120px of map is always mathematically calculable
    var bottomPad = Math.min((H * SHEET) + 30, maxBottom); 
    var topPad = Math.max(90, (H - bottomPad) * 0.2); // 20% of remaining space for top

    _map.fitBounds(bounds, {
      padding: {
        top: topPad,
        bottom: bottomPad,
        left: 30,
        right: 30
      },
      duration: 1000,
      maxZoom: 15
    });
  };

    window.addEventListener('message', function(e) {
      try {
        var data = JSON.parse(e.data);
        if (data.type === 'UPDATE_STATE') {
          var changed = false;
          if (data.coverage !== undefined) SHEET = data.coverage;
          if (data.vehicleCount !== undefined && data.vehicleCount !== VEHICLE_COUNT) {
            VEHICLE_COUNT = data.vehicleCount;
            changed = true;
          }
          if (data.vehicleCategory !== undefined && data.vehicleCategory !== VC) {
            VC = data.vehicleCategory;
            changed = true;
          }
          if (data.vehicleImageUri !== undefined && data.vehicleImageUri !== VURI) {
            VURI = data.vehicleImageUri;
            changed = true;
          }
          if (data.riderLocation !== undefined && JSON.stringify(data.riderLocation) !== JSON.stringify(RIDER_LOC)) {
            RIDER_LOC = data.riderLocation;
            changed = true;
          }
          if (changed) {
            window._renderDummies();
          }
          window._fitRoute();
        }
      } catch (err) {}
    });

    var dummyMarkers = [];
    window._renderDummies = function() {
      dummyMarkers.forEach(function(m){ m.remove(); });
      dummyMarkers = [];
      if(!VC || PICKUPS.length === 0 || !ALL[0]) return;

      var center = ALL[0];
      var is2W = VC.indexOf('2 Wheeler') > -1;
      var is3W = VC.indexOf('3 Wheeler') > -1;
      var isTrk = VC.indexOf('Truck') > -1;

      // Pick the right base64 icon from user's original images
      var iconSrc = MAP_ICONS.truck;
      if (is2W) iconSrc = MAP_ICONS.bike;
      else if (is3W) iconSrc = MAP_ICONS.auto;
      else iconSrc = MAP_ICONS.truck;

      var vehicles = [];

      if (RIDER_LOC) {
        // If live tracking rider location is provided, render exactly 1 marker there
        vehicles.push({ 
          dx: RIDER_LOC.lng - center.lng, 
          dy: RIDER_LOC.lat - center.lat, 
          rot: 0 // We could use heading if available
        });
      } else {
        // Possible positions for dummy markers (up to 5 spread around pickup)
        var allPositions = [
          { dx: -0.006, dy:  0.008, rot: 30  },
          { dx:  0.010, dy:  0.004, rot: 145 },
          { dx: -0.003, dy: -0.007, rot: 260 },
          { dx:  0.008, dy: -0.004, rot: 85  },
          { dx: -0.010, dy:  0.001, rot: 195 },
        ];
        // Only show as many markers as real vehicles returned by the API
        var count = Math.min(VEHICLE_COUNT, allPositions.length);
        vehicles = allPositions.slice(0, count);
      }

      for(var i=0; i<vehicles.length; i++){
        var v = vehicles[i];

        // Outer container - MapLibre controls this element's transform
        var el = document.createElement('div');
        el.style.width = '64px';
        el.style.height = '64px';
        el.style.pointerEvents = 'none';

        // Inner wrapper - we control rotation here since MapLibre won't touch it
        var inner = document.createElement('div');
        inner.style.width = '100%';
        inner.style.height = '100%';
        inner.style.transform = 'rotate(' + v.rot + 'deg)';
        inner.style.filter = 'drop-shadow(0px 3px 5px rgba(0,0,0,0.35))';

        var img = document.createElement('img');
        img.src = iconSrc;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';

        inner.appendChild(img);
        el.appendChild(inner);

        var m = new maplibregl.Marker({element: el})
                 .setLngLat([center.lng + v.dx, center.lat + v.dy])
                 .addTo(_map);
        dummyMarkers.push(m);
      }
    };


  var retries=0;
  async function initMap(){
    if(typeof maplibregl==='undefined'){
      if(retries++<30){setTimeout(initMap,400);}
      else{log('MapLibre load failed');}
      return;
    }
    try{
      _map=new maplibregl.Map({
        style:'https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json?api_key=${OLA_MAPS_API_KEY}',
        container:'map',
        center:ALL.length>0?[ALL[0].lng,ALL[0].lat]:[76.7179,30.7046],
        zoom:12,
        interactive:true,
        dragPan:true,
        touchZoomRotate:true,
        scrollZoom:true,
        doubleClickZoom:true,
        dragRotate:false,
        touchPitch:false,
        transformRequest: function(url, resourceType) {
          if (url.indexOf('api.olamaps.io') > -1) {
            var sep = url.indexOf('?') > -1 ? '&' : '?';
            return { url: url + sep + 'api_key=${OLA_MAPS_API_KEY}' };
          }
        }
      });

      _map.on('load',async function(){
        if(_map.dragPan) _map.dragPan.enable();
        if(_map.scrollZoom) _map.scrollZoom.enable();
        if(_map.touchZoomRotate) _map.touchZoomRotate.enable();

        PICKUPS.forEach(function(p){
          new maplibregl.Marker({element:makePinEl(p.name,true),anchor:'bottom'})
            .setLngLat([p.lng,p.lat]).addTo(_map);
          _allCoords.push([p.lng, p.lat]);
        });
        DROPS.forEach(function(d){
          new maplibregl.Marker({element:makePinEl(d.name,false),anchor:'bottom'})
            .setLngLat([d.lng,d.lat]).addTo(_map);
          _allCoords.push([d.lng, d.lat]);
        });

        var coords=await fetchRoute();
        if(coords&&coords.length>1){
          coords.forEach(function(c){ _allCoords.push(c); });
          _map.addSource('rt',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords}}});
          _map.addLayer({id:'rt-line',type:'line',source:'rt',
            layout:{'line-join':'round','line-cap':'round'},
            paint:{'line-color':'#025EE5','line-width':5,'line-opacity':0.85}});
        }

        log('coords collected: '+_allCoords.length);
        window._renderDummies();
        window._fitRoute();
        log('map ready');
      });
    }catch(e){log('init err: '+e.message);}
  }

  if(document.readyState==='complete'){initMap();}
  else{window.addEventListener('load',initMap);}
</script>
</body>
</html>`;
    }, [pickupPoints, dropPoints, allPoints, sheetCoverage]);

  // -- Sync sheetCoverage and vehicle changes from parent to WebView --
  React.useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'UPDATE_STATE',
        coverage: sheetCoverage,
        vehicleCategory: selectedVehicleCategory,
        vehicleImageUri: vehicleImageUri,
        vehicleCount: Math.max(1, vehicleCount),
        riderLocation: riderLocation,
      }));
    }
  }, [sheetCoverage, selectedVehicleCategory, vehicleImageUri, vehicleCount, riderLocation]);

    const onMessage = (event: any) => {
      try {
        const d = JSON.parse(event.nativeEvent.data);
        if (d.type === 'LOG') console.log('[RouteMap]', d.message);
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
  map:       { flex: 1 },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
