import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type maplibregl from "maplibre-gl";

export function createMultiModelLayer(options: {
  id: string;
  modelUrl: string;
  points: { lng: number; lat: number; altitude?: number; scale?: number }[];
}): maplibregl.CustomLayerInterface {
  const { id, modelUrl, points } = options;

  let camera: THREE.Camera;
  let scene: THREE.Scene;
  let renderer: THREE.WebGLRenderer;
  let modelTemplate: THREE.Object3D;
  let map: any;

  return {
    id,
    type: "custom",
    renderingMode: "3d",
    onAdd(_map, gl) {
      map = _map;
      camera = new THREE.Camera();
      scene = new THREE.Scene();

      const directionalLight = new THREE.DirectionalLight(0xffffff);
      directionalLight.position.set(0, 10, 10).normalize();
      scene.add(directionalLight);

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
      scene.add(ambientLight);

      renderer = new THREE.WebGLRenderer({ context: gl, antialias: true });
      renderer.autoClear = false;

      const loader = new GLTFLoader();
      loader.load(modelUrl, gltf => {
        modelTemplate = gltf.scene;

        points.forEach(p => {
          const model = modelTemplate.clone(true);
          // 改变模型色彩为淡黄色，卫星地图的时候比较清晰
          model.traverse(child => {
            if (child.isMesh && child.material) {
              child.material = child.material.clone();

              child.material.color.set(0xf1fb51);

              child.material.emissive.set(0xf1fb51);
              child.material.emissiveIntensity = 0.7;
              child.material.flatShading = true;

              // 开启高光，增强反射效果
              child.material.specular = new THREE.Color(0xf1fb51);
              // 高光强度
              child.material.shininess = 100;
            }
          });
          const scale = p.scale ?? 1.0;
          model.scale.set(scale, scale, scale);

          // 使用 scmap 的方法获取正确的模型矩阵
          const modelMatrix = window.maplibre.transform.getMatrixForModel(
            [p.lng, p.lat],
            p.altitude ?? 0
          );
          const m = new THREE.Matrix4().fromArray(modelMatrix);
          model.applyMatrix4(m);

          scene.add(model);
        });

        map.triggerRepaint();
      });
    },
    render(gl, args) {
      const projectionMatrix = new THREE.Matrix4().fromArray(
        args.defaultProjectionData.mainMatrix
      );

      camera.projectionMatrix = projectionMatrix;

      renderer.resetState();
      renderer.render(scene, camera);

      map.triggerRepaint();
    }
  };
}

export function addModel(options: {
  id: string;
  modelUrl: string;
  points: { lng: number; lat: number; altitude?: number; scale?: number }[];
}) {
  const { id, modelUrl, points } = options;
  const modelLayer = {
    id: `3dmodel-layer-${id}`,
    type: "custom",
    renderingMode: "3d",
    onAdd(map, gl) {
      this.scene = new THREE.Scene();
      this.camera = new THREE.Camera();

      this.renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true
      });

      const directionalLight = new THREE.DirectionalLight(0xffffff);
      directionalLight.position.set(0, -70, 100).normalize();
      this.scene.add(directionalLight);

      const directionalLight2 = new THREE.DirectionalLight(0xffffff);
      directionalLight2.position.set(0, 70, 100).normalize();
      this.scene.add(directionalLight2);

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5); // 0.5 表示亮度
      this.scene.add(ambientLight);

      const loader = new GLTFLoader();
      loader.load(modelUrl, gltf => {
        // 设置模型大小
        gltf.scene.scale.set(points[0].scale, points[0].scale, points[0].scale);
        this.scene.add(gltf.scene);
      });

      this.map = map;

      this.renderer.autoClear = false;
    },
    render(gl, args) {
      const scaling = 1.0;
      const modelMatrix = window.scmap.transform.getMatrixForModel(
        [points[0].lng, points[0].lat],
        points[0]?.altitude
      );
      const m = new THREE.Matrix4().fromArray(
        args.defaultProjectionData.mainMatrix
      );
      const l = new THREE.Matrix4()
        .fromArray(modelMatrix)
        .scale(new THREE.Vector3(scaling, scaling, scaling));

      this.camera.projectionMatrix = m.multiply(l);

      this.renderer.resetState();
      this.renderer.render(this.scene, this.camera);
      this.map.triggerRepaint();
    }
  };
  window.scmap.addLayer(modelLayer);
}

export function createMultiModelLayerWithClusor(options: {
  id: string;
  modelUrl: string;
  points: { lng: number; lat: number; altitude?: number; scale?: number }[];
}): maplibregl.CustomLayerInterface {
  const { id, points } = options;

  let camera: THREE.Camera;
  let scene: THREE.Scene;
  let renderer: THREE.WebGLRenderer;
  let modelTemplate: THREE.Object3D;
  let map: any;

  let currentModels: THREE.Object3D[] = [];

  // 根据 zoom 等级返回对应分辨率的数据
  function getPointsForZoom(zoom: number) {
    if (zoom < 8) {
      return points.filter((_, i) => i % 50 === 0);
    } else if (zoom < 12) {
      return points.filter((_, i) => i % 10 === 0);
    } else {
      return points;
    }
  }

  // 只渲染当前视域内的点
  function getVisiblePoints(pointsSubset: typeof points) {
    const bounds = map.getBounds();
    return pointsSubset.filter(
      p =>
        p.lng >= bounds.getWest() &&
        p.lng <= bounds.getEast() &&
        p.lat >= bounds.getSouth() &&
        p.lat <= bounds.getNorth()
    );
  }

  function updateScene() {
    // 清空旧模型
    currentModels.forEach(model => scene.remove(model));
    currentModels = [];

    const zoom = map.getZoom();
    const filteredPoints = getVisiblePoints(getPointsForZoom(zoom));

    filteredPoints.forEach(p => {
      const model = modelTemplate.clone(true);
      const scale = p.scale ?? 1.0;
      model.scale.set(scale, scale, scale);

      const modelMatrix = window.scmap.transform.getMatrixForModel(
        [p.lng, p.lat],
        p.altitude ?? 0
      );
      const m = new THREE.Matrix4().fromArray(modelMatrix);
      model.applyMatrix4(m);

      scene.add(model);
      currentModels.push(model);
    });

    map.triggerRepaint();
  }

  let rafId: number | null = null;

  function scheduleUpdate() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (modelTemplate) {
        updateScene();
      }
    });
  }

  return {
    id,
    type: "custom",
    renderingMode: "3d",
    onAdd(_map, gl) {
      map = _map;
      camera = new THREE.Camera();
      scene = new THREE.Scene();

      const light = new THREE.DirectionalLight(0xffffff);
      light.position.set(0, 10, 10).normalize();
      scene.add(light);

      const ambient = new THREE.AmbientLight(0xffffff, 0.5);
      scene.add(ambient);

      renderer = new THREE.WebGLRenderer({ context: gl, antialias: true });
      renderer.autoClear = false;

      const loader = new GLTFLoader();
      loader.load(options.modelUrl, gltf => {
        modelTemplate = gltf.scene;
        updateScene(); // 初始加载一次
      });

      map.on("move", scheduleUpdate);
      map.on("zoom", scheduleUpdate);
    },
    render(gl, args) {
      if (!modelTemplate) return;

      const m = new THREE.Matrix4().fromArray(
        args.defaultProjectionData.mainMatrix
      );
      camera.projectionMatrix = m;

      renderer.resetState();
      renderer.render(scene, camera);
    }
  };
}
