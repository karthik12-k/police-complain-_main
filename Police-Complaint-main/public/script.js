mapboxgl.accessToken = 'pk.eyJ1IjoieWVzaHdhbnRoLTIwMDIiLCJhIjoiY2x5ZzR0MW5yMDV2MzJqc2Q4bzJ6b3BmcCJ9.XTSGWy-RZXGe62M9EFzPTQ';
let map = new mapboxgl.Map({
  container: 'map',
  style: 'mapbox://styles/mapbox/streets-v11',
  center: [0, 0], 
  zoom: 2 
});

map.addControl(new mapboxgl.GeolocateControl({
  positionOptions: {
    enableHighAccuracy: true,
  },
  trackUserLocation: true
}));
let defaultLat = 17.385;
let defaultLng = 78.4867;
const marker = new mapboxgl.Marker({ color: 'red', draggable: true })
  .setLngLat([defaultLng, defaultLat])
  .addTo(map);
document.getElementById('location').value = `${defaultLat}, ${defaultLng}`;

function updateMarker(lat, lng) {
  map.setCenter([lng, lat]);
  map.setZoom(15);
  marker.setLngLat([lng, lat]);
  document.getElementById('location').value = `${lat}, ${lng}`;
}

marker.on('dragend', () => {
  const lngLat = marker.getLngLat();
  document.getElementById('location').value = `${lngLat.lat}, ${lngLat.lng}`;
});

map.on('click', (e) => {
  marker.setLngLat([e.lngLat.lng, e.lngLat.lat]);
  document.getElementById('location').value = `${e.lngLat.lat}, ${e.lngLat.lng}`;
});

navigator.geolocation.getCurrentPosition(position => {
  const { latitude, longitude } = position.coords;
  console.log({longitude, latitude});
  updateMarker(latitude, longitude);
}, err => {
  console.error(err);
});

document.getElementById('mapStyle').addEventListener('change', function() {
  const style = this.value;
  map.setStyle(`mapbox://styles/${style}`);
});
