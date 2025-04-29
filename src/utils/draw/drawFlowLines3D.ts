import * as THREE from "three";
import { MercatorCoordinate } from "maplibre-gl";

/**
 * 创建一个三维流线图层
 * @param {LngLatLike} center 中心点 [lng, lat]
 * @param {LngLatLike[]} targets 目标点数组
 * @returns {CustomLayerInterface}
 */
export function createFlowLineLayer(center, targets) {
  const layer = {
    id: "flow-line-layer",
    type: "custom",
    renderingMode: "3d",
    onAdd(map, gl) {
      this.map = map;
      this.camera = new THREE.Camera();
      this.scene = new THREE.Scene();
      this.renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl
      });
      this.renderer.autoClear = false;

      // 创建所有流线
      this.meshes = targets.map((target, index) =>
        createFlowLine(center, target, index)
      );

      this.meshes.forEach(mesh => this.scene.add(mesh));

      this.startTime = performance.now();
    },
    render(gl, matrix) {
      const elapsed = (performance.now() - this.startTime) / 1000;

      this.meshes.forEach(mesh => {
        mesh.material.uniforms.u_time.value = elapsed;
      });

      this.camera.projectionMatrix = new THREE.Matrix4().fromArray(matrix);
      this.renderer.state.reset();
      this.renderer.render(this.scene, this.camera);
      this.map.triggerRepaint();
    }
  };
  return layer;
}

function createFlowLine(fromLngLat, toLngLat, index = 0) {
  const from = MercatorCoordinate.fromLngLat(fromLngLat, 0);
  const to = MercatorCoordinate.fromLngLat(toLngLat, 0);

  // 控制高度
  const mid = new THREE.Vector3(
    (from.x + to.x) / 2,
    (from.y + to.y) / 2,
    Math.max(from.z, to.z) + 0.2 + index * 0.01
  );

  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(from.x, from.y, from.z),
    mid,
    new THREE.Vector3(to.x, to.y, to.z)
  );

  const points = curve.getPoints(100);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);

  // 添加流动属性
  const lineDistance = new Float32Array(points.length);
  for (let i = 0; i < points.length; i++) {
    lineDistance[i] = i / points.length;
  }
  geometry.setAttribute(
    "a_distance",
    new THREE.BufferAttribute(lineDistance, 1)
  );

  const material = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      u_time: { value: 0 },
      u_color: { value: new THREE.Color("#00ffff") }
    },
    vertexShader: `
      attribute float a_distance;
      varying float v_distance;
      void main() {
        v_distance = a_distance;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float u_time;
      uniform vec3 u_color;
      varying float v_distance;
      void main() {
        float alpha = smoothstep(0.0, 0.2, fract(v_distance * 4.0 - u_time));
        gl_FragColor = vec4(u_color, alpha);
      }
    `,
    depthWrite: false
  });

  return new THREE.Line(geometry, material);
}
