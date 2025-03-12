import * as THREE from "three";

let scene, camera, renderer;

export function initThreeJS() {
  // 创建 WebGL 渲染器
  renderer = new THREE.WebGLRenderer({ alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // 创建场景和相机
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 0, 10);

  // 添加光源
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(1, 1, 1);
  scene.add(light);

  return { scene, camera, renderer };
}

export function animate() {
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}
