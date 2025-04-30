import * as THREE from "three";
import { MercatorCoordinate } from "maplibre-gl";

export function addFlowLines(map, centerLngLat, targetLngLats) {
  const centerCoord = MercatorCoordinate.fromLngLat(centerLngLat, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.autoClear = false;

  const group = new THREE.Group();
  scene.add(group);

  const textureLoader = new THREE.TextureLoader();
  const flowTexture = textureLoader.load("/data/flow-texture.png"); // 需准备一个流光图
  console.log("flowTexture", flowTexture);
  // 自定义 ShaderMaterial
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      flowMap: { value: flowTexture }
    },
    vertexShader: `
      precision mediump float;

      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision mediump float;

      uniform sampler2D flowMap;
      uniform float time;
      varying vec2 vUv;

      void main() {
        vec2 uv = vUv;
        uv.x = fract(uv.x - time);  // 滑动效果
        vec4 tex = texture2D(flowMap, uv);
        gl_FragColor = tex;
      }
    `,
    transparent: true,
    depthWrite: false
  });

  // 创建曲线路径
  function createCurve(start, end) {
    const mid = new THREE.Vector3(
      (start.x + end.x) / 2,
      (start.y + end.y) / 2,
      Math.max(start.z, end.z) + 0.1 // 抬高形成弧形
    );
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }

  targetLngLats.forEach(targetLngLat => {
    const targetCoord = MercatorCoordinate.fromLngLat(targetLngLat, 0);
    const start = new THREE.Vector3(centerCoord.x, centerCoord.y, 0);
    const end = new THREE.Vector3(targetCoord.x, targetCoord.y, 0);
    const curve = createCurve(start, end);

    const points = curve.getPoints(100);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);

    // 为贴图添加 UV 坐标
    const uvs = new Float32Array(points.length * 2);
    for (let i = 0; i < points.length; i++) {
      uvs[i * 2] = i / points.length;
      uvs[i * 2 + 1] = 0;
    }
    geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    const mesh = new THREE.Line(geometry, material);
    group.add(mesh);
  });

  // 添加到 maplibre-gl
  const customLayer = {
    id: "flow-lines",
    type: "custom",
    renderingMode: "3d",
    onAdd(map, gl) {
      renderer.setSize(map.getCanvas().width, map.getCanvas().height);
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.xr.enabled = false;
      renderer.shadowMap.enabled = false;
      renderer.domElement.style.position = "absolute";
      this.start = performance.now();
      this.gl = gl;
    },
    render(gl, matrix) {
      const time = (performance.now() - this.start) * 0.001;
      material.uniforms.time.value = time % 1;

      const m = new THREE.Matrix4().fromArray(matrix);
      camera.projectionMatrix = m;
      renderer.resetState();
      renderer.render(scene, camera);
      map.triggerRepaint();
    }
  };

  map.addLayer(customLayer);
}
