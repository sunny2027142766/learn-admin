<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { onMounted, ref } from "vue";

defineOptions({
  name: "LearnLeaflet"
});

const urls = {
  local: "http://localhost:10090/{z}/{x}/{y}.jpg",
  tianditu:
    "http://t0.tianditu.gov.cn/DataServer?T=vec_w&x={x}&y={y}&l={z}&tk=efe3b0ca44833d1f925c35df00583a54",
  openstreetmap: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  osm: "http://{s}.tile.osm.org/{z}/{x}/{y}.png",
  webrd:
    "https://webrd04.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}"
};

const map = ref<L.Map | null>(null);
const layers = ref<Record<string, L.Layer | null>>({
  route: null,
  boundary: null,
  marker: null,
  rain: null
});

let currentLayer: L.TileLayer;

const activeLayers = ref<string[]>([]);

// 初始化地图
const initMap = () => {
  map.value = L.map("map").setView([34.736861245030326, 116.13991336098002], 6);
  L.tileLayer(urls.local).addTo(map.value);
  currentLayer = L.tileLayer(urls.webrd).addTo(map);

  // 创建 panes
  const paneConfig = {
    routePane: 450,
    boundaryPane: 460,
    markerPane: 600,
    rainPane: 350
  };
  Object.keys(paneConfig).forEach(pane => {
    const paneElement = map.value!.createPane(pane);
    paneElement.style.zIndex = String(paneConfig[pane]);
  });

  // 监听 map 上的事件
  map.value.on("click", handleClick);
  map.value.on("mouseover", handleHover);
};

// 切换图层
const toggleLayer = (type: string) => {
  if (!map.value) return;

  if (layers.value[type]) {
    map.value.removeLayer(layers.value[type]!);
    layers.value[type] = null;
    activeLayers.value = activeLayers.value.filter(layer => layer !== type);
    return;
  }

  let layer: L.Layer | null = null;
  switch (type) {
    case "route":
      layer = L.polyline(
        [
          [34.7, 116.1],
          [34.8, 116.2],
          [34.9, 116.3]
        ],
        { color: "blue", weight: 4, pane: "routePane" }
      );
      break;
    case "boundary":
      layer = L.polygon(
        [
          [34.6, 116.0],
          [34.8, 116.0],
          [34.8, 116.2],
          [34.6, 116.2]
        ],
        { color: "green", weight: 2, pane: "boundaryPane" }
      );
      break;
    case "marker":
      layer = L.marker([34.7368, 116.1399], { pane: "markerPane" });
      break;
    case "rain":
      layer = L.rectangle(
        [
          [34.5, 115.9],
          [34.9, 116.3]
        ],
        { color: "blue", weight: 1, fillOpacity: 0.3, pane: "rainPane" }
      );
      break;
  }

  if (layer) {
    layers.value[type] = layer;
    activeLayers.value.push(type);
    layer.addTo(map.value);
  }
};

// 监听点击事件
const handleClick = (e: L.LeafletMouseEvent) => {
  const targetLayer = Object.keys(layers.value).find(
    key => layers.value[key] && layers.value[key]!.hasLayer(e.target)
  );
  if (targetLayer) {
    console.log(`Clicked on ${targetLayer}`);
  }
};

// 监听 hover 事件
const handleHover = (e: L.LeafletMouseEvent) => {
  const targetLayer = Object.keys(layers.value).find(
    key => layers.value[key] && layers.value[key]!.hasLayer(e.target)
  );
  if (targetLayer) {
    console.log(`Hovered over ${targetLayer}`);
  }
};

onMounted(() => {
  initMap();
});
// 工具栏配置
const toolBarList = [
  { name: "放大", icon: "🔍+", action: () => map.value.zoomIn() },
  { name: "缩小", icon: "🔍-", action: () => map.value.zoomOut() },
  {
    name: "切换底图",
    icon: "🗺️",
    action: () => {
      const layers = Object.values(urls);
      const currentIndex = layers.indexOf((currentLayer as any)._url);
      const nextIndex = (currentIndex + 1) % layers.length;
      currentLayer.setUrl(layers[nextIndex]);
    }
  },
  {
    name: "全屏",
    icon: "🔳",
    action: () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  },
  {
    name: "测距",
    icon: "📏",
    action: () => alert("测距功能待实现...")
  }
];
</script>

<template>
  <div id="map" />

  <!-- 右下角工具栏 -->
  <div class="toolbar">
    <button
      v-for="(tool, index) in toolBarList"
      :key="index"
      @click="tool.action"
    >
      {{ tool.icon }}
    </button>
  </div>
</template>

<style lang="scss" scoped>
#map {
  width: 100%;
  height: 100vh;
}

.toolbar {
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 999;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  background: rgb(255 255 255 / 80%);
  border-radius: 8px;
  box-shadow: 0 0 5px rgb(0 0 0 / 30%);
}

button {
  padding: 8px;
  font-size: 14px;
  color: white;
  cursor: pointer;
  background: #0078a8;
  border: none;
  border-radius: 4px;
  transition: 0.3s;
}

button:hover {
  background: #005f87;
}
</style>
