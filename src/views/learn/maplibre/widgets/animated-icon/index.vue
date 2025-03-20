<script setup lang="ts">
import maplibregl from "maplibre-gl";
import { onUnmounted, ref } from "vue";

defineOptions({
  name: "AnimatedIcon"
});

const size = 200;

const pulsingDot = {
  width: size,
  height: size,
  data: new Uint8Array(size * size * 4),

  onAdd() {
    const canvas = document.createElement("canvas");
    canvas.width = this.width;
    canvas.height = this.height;
    this.context = canvas.getContext("2d");
  },
  render() {
    const duration = 1000;
    const t = (performance.now() % duration) / duration;

    const radius = (size / 2) * 0.3;
    const outerRadius = (size / 2) * 0.7 * t + radius;
    const context = this.context;

    context.clearRect(0, 0, this.width, this.height);
    context.beginPath();
    context.arc(this.width / 2, this.height / 2, outerRadius, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 200, 200,${1 - t})`;
    context.fill();

    context.beginPath();
    context.arc(this.width / 2, this.height / 2, radius, 0, Math.PI * 2);
    context.fillStyle = "rgba(255, 100, 100, 1)";
    context.strokeStyle = "white";
    context.lineWidth = 2 + 4 * (1 - t);
    context.fill();
    context.stroke();

    this.data = context.getImageData(0, 0, this.width, this.height).data;

    window.maplibre.triggerRepaint();

    return true;
  }
};

function addAnimatedIcon() {
  console.log("addAnimatedIcon");
  const map = window.maplibre;
  map.addImage("pulsing-dot", pulsingDot, { pixelRatio: 2 });

  map.addSource("points", {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [113.80779068772745, 34.08694333346739]
          }
        }
      ]
    }
  } as maplibregl.GeoJSONSourceSpecification);
  map.addLayer({
    id: "points",
    type: "symbol",
    source: "points",
    layout: {
      "icon-image": "pulsing-dot"
    }
  });
}

const clearAnimatedIcon = () => {
  const map = window.maplibre;
  const style = map.getStyle();
  if (style.layers.find((layer: any) => layer.id === "points")) {
    map.removeLayer("points");
    map.removeSource("points");
    map.removeImage("pulsing-dot");
  }
};

onUnmounted(() => {
  clearAnimatedIcon();
  clearMovedPoint();
});

const animatedRotate = () => {
  const map = window.maplibre;
  const targetCoords: maplibregl.LngLatLike = [120.1551, 30.2741]; // 目标坐标
  let totalRotation = 1080; // 旋转角度 (3 圈 = 360 * 3)
  let duration = 1000 * 3; // 总动画时间 (毫秒)
  map.easeTo({
    center: targetCoords,
    zoom: 14,
    pitch: 60,
    bearing: totalRotation, // 目标旋转角度
    duration: duration,
    easing: t => t * (2 - t) // 平滑缓动
  });
};

const animatedRotate2 = () => {
  const map = window.maplibre;
  const targetCoords: maplibregl.LngLatLike = [120.1551, 30.2741]; // 目标坐标
  const totalRotation = 3 * 360; // 旋转 3 圈
  const rotationDuration = 5000; // 旋转持续时间（毫秒）
  const flyDuration = 4000; // 飞行持续时间（毫秒）

  let startTime: number | null = null;

  function rotateAlongPolarAxis(timestamp: number) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;

    // 计算旋转进度
    const progress = elapsed / rotationDuration;
    const newBearing = progress * totalRotation; // 根据进度计算 bearing 角度

    map.setBearing(newBearing); // 修改 bearing 进行自转

    // 如果旋转完成，则使用 flyTo 过渡到目标位置
    if (elapsed < rotationDuration) {
      requestAnimationFrame(rotateAlongPolarAxis);
    } else {
      // 旋转完成后，平滑过渡视角
      map.flyTo({
        center: targetCoords,
        zoom: 14,
        pitch: 60, // 俯仰角
        bearing: 0, // 最终角度
        duration: flyDuration,
        easing: t => t * (2 - t) // 平滑缓动
      });
    }
  }

  requestAnimationFrame(rotateAlongPolarAxis);
};

let marker: maplibregl.Marker | null = null;
const markerLngLat = ref<any>(null);
const movedMarker = () => {
  marker = new maplibregl.Marker({
    draggable: true
  })
    .setLngLat([113.80779068772745, 34.08694333346739])
    .addTo(window.maplibre);

  marker.on("dragend", () => {
    markerLngLat.value = marker.getLngLat();
  });
};
const clearMovedMarker = () => {
  if (marker) {
    marker.remove();
    marker = null;
    markerLngLat.value = null;
  }
};

const movedPoint = () => {
  const map = window.maplibre;

  const canvas = map.getCanvasContainer();

  const geojson = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [113.80779068772745, 34.08694333346739]
        },
        properties: {
          name: "Point"
        }
      }
    ]
  };

  function onMove(e) {
    const coords = e.lngLat;
    canvas.style.cursor = "grabbing";
    geojson.features[0].geometry.coordinates = [coords.lng, coords.lat];
    // @ts-ignore
    map.getSource("point").setData(geojson);
  }

  function onUp(e) {
    const coords = e.lngLat;

    const text = `Longitude: ${coords.lng}<br />Latitude: ${coords.lat}`;
    console.log(text);
    canvas.style.cursor = "";

    map.off("mousemove", onMove);
    map.off("touchmove", onMove);
  }

  map.addSource("point", {
    type: "geojson",
    data: geojson
  } as maplibregl.GeoJSONSourceSpecification);

  map.addLayer({
    id: "point",
    type: "circle",
    source: "point",
    paint: {
      "circle-radius": 10,
      "circle-color": "#3887be"
    }
  });

  map.on("mouseenter", "point", () => {
    map.setPaintProperty("point", "circle-color", "#3bb2d0");
    canvas.style.cursor = "move";
  });

  map.on("mouseleave", "point", () => {
    map.setPaintProperty("point", "circle-color", "#3887be");
    canvas.style.cursor = "";
  });

  map.on("mousedown", "point", e => {
    e.preventDefault();

    canvas.style.cursor = "grab";

    map.on("mousemove", onMove);
    map.once("mouseup", onUp);
  });

  map.on("touchstart", "point", e => {
    if (e.points.length !== 1) return;

    e.preventDefault();

    map.on("touchmove", onMove);
    map.once("touchend", onUp);
  });
};
const clearMovedPoint = () => {
  const map = window.maplibre;
  map.removeLayer("point");
  map.removeSource("point");
};
const hoverEffect = () => {
  const map = window.maplibre;
  let hoverdProvince = null;
  map.addSource("china", {
    type: "geojson",
    data: "http://localhost:10092/%E4%B8%AD%E5%8D%8E%E4%BA%BA%E6%B0%91%E5%85%B1%E5%92%8C%E5%9B%BD.json"
  });
  map.addLayer({
    id: "china-fills",
    type: "fill",
    source: "china",
    layout: {},
    paint: {
      "fill-color": "#627BC1",
      "fill-opacity": [
        "case",
        ["boolean", ["feature-state", "hover"], false],
        1,
        0.5
      ]
    }
  });
  map.addLayer({
    id: "china-borders",
    type: "line",
    source: "china",
    layout: {},
    paint: {
      "line-color": "#627BC1",
      "line-width": 2
    }
  });
  map.on("mouseenter", "china-fills", e => {
    console.log("mouseenter", e);

    if (e.features.length > 0) {
      if (hoverdProvince) {
        map.setFeatureState(
          { source: "china", id: hoverdProvince },
          { hover: false }
        );
      }
      hoverdProvince = e.features[0].properties.name;
      console.log("hoverdProvince", hoverdProvince);
      map.setFeatureState(
        { source: "china", id: hoverdProvince },
        { hover: true }
      );
    }
  });
  map.on("mouseleave", "china-fills", () => {
    console.log("mouseleave");
    if (hoverdProvince) {
      map.setFeatureState(
        { source: "china", id: hoverdProvince },
        { hover: false }
      );
      hoverdProvince = null;
    }
  });
};

const addPopup = () => {
  new maplibregl.Popup()
    .setLngLat([113.80779068772745, 34.08694333346739])
    .setHTML("<div>Hello World</div>")
    .addTo(window.maplibre);
};
</script>

<template>
  <div class="flex flex-col gap-y-2">
    <el-button @click="addAnimatedIcon">添加 Animated Icon</el-button>
    <el-button @click="clearAnimatedIcon">删除 Animated Icon</el-button>
    <el-button @click="animatedRotate">旋转</el-button>
    <el-button @click="animatedRotate2">旋转2</el-button>
    <el-button @click="movedMarker">可移动Marker</el-button>
    <el-button type="danger" @click="clearMovedMarker"
      >删除可移动Marker</el-button
    >
    <el-button @click="movedPoint">可移动Point</el-button>
    <el-button type="danger" @click="clearMovedPoint"
      >删除可移动Point</el-button
    >
    <el-button @click="hoverEffect">添加hover效果</el-button>
    <el-button @click="addPopup">添加popup</el-button>
  </div>
  <div v-if="markerLngLat" class="mt-2 text-sm text-gray-500">
    <br />
    <span>经度：{{ markerLngLat?.lng }}</span>
    <br />
    <span>纬度：{{ markerLngLat?.lat }}</span>
  </div>
</template>

<style scoped lang="scss">
.el-button + .el-button {
  margin-left: 0;
}
</style>
