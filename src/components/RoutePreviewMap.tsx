import React, { useMemo, useRef } from 'react';
import { StyleSheet, View, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { OLA_MAPS_API_KEY } from '../constants/mapConfig';

interface LocationPoint {
  id: string;
  location: { lat: number; lng: number; name: string } | null;
}

interface Props {
  pickups: LocationPoint[];
  drops: LocationPoint[];
  sheetCoverage?: number;
}

export default function RoutePreviewMap({ pickups, drops, sheetCoverage = 0.45 }: Props) {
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

  function makePinEl(name, isPickup){
    var w=document.createElement('div'); w.className='pin';
    var lbl=document.createElement('div'); lbl.className='pin-label';
    lbl.textContent=name||(isPickup?'Pickup':'Drop');
    var color=isPickup?'#22C55E':'#EF4444';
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

    // Compute bounding box of all coordinates
    var lngs = _allCoords.map(function(c){ return c[0]; });
    var lats  = _allCoords.map(function(c){ return c[1]; });
    var minLng = Math.min.apply(null, lngs);
    var maxLng = Math.max.apply(null, lngs);
    var minLat = Math.min.apply(null, lats);
    var maxLat = Math.max.apply(null, lats);

    var lngSpan = Math.max(maxLng - minLng, 0.002) * 1.4; // 40% buffer
    var latSpan = Math.max(maxLat - minLat, 0.002) * 1.4;

    var H = window.innerHeight;
    var W = window.innerWidth;

    // Available viewport ABOVE the sheet (minus top padding for header)
    var availH = H * (1 - SHEET) - 90;
    var availW = W - 80;

    // Compute zoom to fit the span in the available viewport
    // At zoom z: tile = 256px, 1 degree lng = (256 * 2^z / 360) px
    var TILE = 256;
    var zLng = Math.log2(availW * 360 / (TILE * lngSpan));
    var zLat = Math.log2(availH * 180 / (TILE * latSpan)); // approx for small spans
    var zoom = Math.min(zLng, zLat);
    zoom = Math.max(9, Math.min(15, zoom));

    // Center of the route
    var centerLng = (minLng + maxLng) / 2;
    var centerLat = (minLat + maxLat) / 2;

    // Shift center SOUTH so the route appears in the VISIBLE top portion
    // The sheet covers bottom SHEET% → visual center of visible area is at (1-SHEET)/2 from top
    // vs the map's true center at 50% → we need to offset by SHEET/2 of screen height southward
    var pxPerDegLat = TILE * Math.pow(2, zoom) / 360;
    var southOffset = (H * SHEET / 2) / pxPerDegLat; // degrees to shift south
    var adjustedLat  = centerLat - southOffset;

    log('easeTo center=['+centerLng.toFixed(5)+','+adjustedLat.toFixed(5)+'] zoom='+zoom.toFixed(2));

      _map.easeTo({
        center: [centerLng, adjustedLat],
        zoom: zoom,
        duration: 700
      });
    };

    window.addEventListener('message', function(e) {
      try {
        var data = JSON.parse(e.data);
        if (data.type === 'SET_SHEET_COVERAGE') {
          SHEET = data.coverage;
          window._fitRoute();
        }
      } catch (err) {}
    });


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
            paint:{'line-color':'#22C55E','line-width':5,'line-opacity':0.85}});
        }

        log('coords collected: '+_allCoords.length);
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

  // -- Sync sheetCoverage changes from parent to WebView --
  React.useEffect(() => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify({
        type: 'SET_SHEET_COVERAGE',
        coverage: sheetCoverage
      }));
    }
  }, [sheetCoverage]);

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
              <ActivityIndicator color="#22C55E" size="large" />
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
