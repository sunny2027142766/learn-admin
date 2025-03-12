import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type maplibregl from "maplibre-gl";
import type * as turf from "@turf/turf";

export async function addSatellite(map: maplibregl.Map) {
  const scene = new THREE.Scene();
  const loader = new GLTFLoader();
  const satelliteUrl = "/models/satellite.glb"; // 你的卫星 glb 文件路径
  let satellite: THREE.Object3D | null = null;

  // 存储轨迹点
  let trackPoints: turf.helpers.Coord[] = [];

  // 加载卫星模型
  loader.load(satelliteUrl, gltf => {
    console.log("gltf", gltf);
    satellite = gltf.scene;
    scene.add(satellite);
  });

  const trackJson = await fetch("../data/TrackJSON.json")
    .then(response => response.json())
    .then(data => {
      return data;
    });

  // 轨迹数据源
  map.addSource("satellite-track", trackJson);

  map.addLayer({
    id: "satellite-track-line",
    type: "line",
    source: "satellite-track",
    paint: {
      "line-color": "red",
      "line-width": 2
    }
  });

  // 模拟卫星轨道运动
  let time = 0;
  function updateSatellitePosition() {
    if (!satellite) return;

    // 计算卫星位置（这里用简化的正弦波模拟运动）
    const lon = (time % 360) - 180; // 经度范围 [-180, 180]
    const lat = 30 + 20 * Math.sin(time * 0.05); // 维度范围 [10, 50]

    // 更新卫星位置
    satellite.position.set(lon, lat, 300000); // 设置卫星高度为 300km

    // 记录轨迹点
    trackPoints.push([lon, lat]);

    // 更新轨迹
    const geojsonData: any = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: trackPoints
          }
        }
      ]
    };
    (map.getSource("satellite-track") as maplibregl.GeoJSONSource).setData(
      geojsonData
    );

    time += 1;
    requestAnimationFrame(updateSatellitePosition);
  }

  updateSatellitePosition();
}
