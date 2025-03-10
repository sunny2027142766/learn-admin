import L, { type Map } from "leaflet";

export const addLayers = (map: Map) => {
  const marker = L.marker([39.736861245030326, 116.13991336098002])
    .addTo(map)
    .bindPopup("marker")
    .openPopup();
  const circle = L.circle([51.508, -0.11], {
    color: "red",
    fillColor: "#f03",
    fillOpacity: 0.5,
    radius: 10000
  }).addTo(map);
  const polygon = L.polygon([
    [51.509, -0.08],
    [41.503, -0.06],
    [51.51, -10.047]
  ]).addTo(map);
  const popup = L.popup()
    .setLatLng([51.513, -0.09])
    .setContent("I am a standalone popup.")
    .openOn(map);

  map.on("click", e => {
    console.log("clicked", e);
    console.log("You clicked the map at " + e.latlng);
  });
  console.log("marker", marker);
  console.log("circle", circle);
  console.log("polygon", polygon);
  console.log("popup", popup);
};
