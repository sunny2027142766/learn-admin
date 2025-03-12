import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

let satelliteModel;

export function addSatellite(scene, map) {
  const loader = new GLTFLoader();
  loader.load("path/to/satellite.glb", gltf => {
    satelliteModel = gltf.scene;
    satelliteModel.scale.set(0.01, 0.01, 0.01);
    scene.add(satelliteModel);

    // 开始轨迹动画
    updateSatellitePosition(map);
  });
}

function updateSatellitePosition(map) {
  const geojson = {
    type: "FeatureCollection",
    features: [
      { type: "Feature", geometry: { type: "Point", coordinates: [0, 0] } },
      { type: "Feature", geometry: { type: "Point", coordinates: [10, 10] } },
      { type: "Feature", geometry: { type: "Point", coordinates: [20, 20] } }
    ]
  };

  let index = 0;
  function animatePath() {
    if (!satelliteModel) return;

    // 获取当前轨迹点
    const point =
      geojson.features[index % geojson.features.length].geometry.coordinates;
    const [lng, lat] = point;

    // 经纬度转换为 Three.js 坐标
    const pos = map.project([lng, lat]);
    satelliteModel.position.set(pos.x, pos.y, 0);

    index++;
    setTimeout(animatePath, 1000);
  }

  animatePath();
}
