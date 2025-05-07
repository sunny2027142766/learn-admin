import * as THREE from "three";
import type maplibregl from "maplibre-gl";

// 流线数据类型定义
export interface FlowData {
  source: [number, number]; // 起始坐标
  target: [number, number]; // 结束坐标
  intensity: number; // 强度
}

// 添加流线的函数
export const addFlowLine = (map: maplibregl.Map, flowData: FlowData[]) => {
  let scene = new THREE.Scene();
  let camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  let renderer = new THREE.WebGLRenderer({
    canvas: map.getCanvas(),
    context: map.painter.context.gl
  });
  renderer.setSize(window.innerWidth, window.innerHeight);

  const flowLines: THREE.Line[] = [];

  flowData.forEach(data => {
    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      data.source[0],
      data.source[1],
      0, // 起点坐标
      data.target[0],
      data.target[1],
      0 // 终点坐标
    ]);
    geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));

    const material = new THREE.LineBasicMaterial({
      color: 0x00ff00,
      linewidth: 2
    });

    const line = new THREE.Line(geometry, material);
    scene.add(line);
    flowLines.push(line);
  });

  const animate = () => {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
  };
  animate();
};
