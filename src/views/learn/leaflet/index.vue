<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { onMounted } from "vue";

defineOptions({
  name: "LearnLeaflet"
});

const urls = {
  tianditu:
    "http://t0.tianditu.gov.cn/DataServer?T=vec_w&x={x}&y={y}&l={z}&tk=efe3b0ca44833d1f925c35df00583a54",
  openstreetmap: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  osm: "http://{s}.tile.osm.org/{z}/{x}/{y}.png",
  webrd:
    "https://webrd04.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}"
};

const initMap = () => {
  const map = L.map("map").setView([51.505, -0.09], 13);
  const layer = L.tileLayer(urls.webrd).addTo(map);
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

  console.log("layer", layer);
  console.log("marker", marker);
  console.log("circle", circle);
  console.log("polygon", polygon);

  // const marker = L.marker([51.5, -0.09]).addTo(map);
  // const circle = L.circle([51.508, -0.11], {
  //   color: "red",
  //   fillColor: "#f03",
  //   fillOpacity: 0.5,
  //   radius: 500000
  // }).addTo(map);

  //
  // marker.bindPopup("<b>Hello world!</b><br>I am a popup.");
  // circle.bindPopup("I am a circle.");
  // polygon.bindPopup("I am a polygon.");
};

onMounted(() => {
  initMap();
});
</script>

<template>
  <div id="map" />
</template>

<style lang="scss" scoped>
#map {
  width: 100%;
  height: 100%;
}
</style>
