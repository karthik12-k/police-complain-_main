(function (window) {
  const DEFAULT_COORDS = { lat: 17.385, lng: 78.4867 };

  const TILE_LAYERS = {
    streets: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
    },
    dark: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap &copy; CARTO',
    },
  };

  function createInteractiveMap(containerId, options = {}) {
    const startLat = Number.isFinite(options.lat) ? options.lat : DEFAULT_COORDS.lat;
    const startLng = Number.isFinite(options.lng) ? options.lng : DEFAULT_COORDS.lng;
    const zoom = options.zoom || 13;

    const map = L.map(containerId).setView([startLat, startLng], zoom);
    let currentLayer = L.tileLayer(TILE_LAYERS.streets.url, {
      attribution: TILE_LAYERS.streets.attribution,
      maxZoom: 19,
    }).addTo(map);

    function setStyle(styleKey) {
      const cfg = TILE_LAYERS[styleKey] || TILE_LAYERS.streets;
      if (currentLayer) {
        map.removeLayer(currentLayer);
      }
      currentLayer = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: 19,
      }).addTo(map);
    }

    function makePin(color, label) {
      return L.divIcon({
        className: 'custom-map-pin',
        html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.45);" title="${label || ''}"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
    }

    return { map, setStyle, makePin, DEFAULT_COORDS };
  }

  function requestBrowserLocation(onSuccess, onFallback) {
    if (!navigator.geolocation) {
      if (onFallback) onFallback(DEFAULT_COORDS, 'Geolocation unavailable in this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onSuccess({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => {
        if (onFallback) onFallback(DEFAULT_COORDS, err.message || 'Location permission denied');
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 15000 }
    );
  }

  window.MapHelper = {
    DEFAULT_COORDS,
    createInteractiveMap,
    requestBrowserLocation,
  };
})(window);
