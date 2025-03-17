<script setup lang="ts">
import { onMounted, ref } from "vue";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

defineOptions({
  name: "LearnThree"
});

const container = ref<HTMLElement | null>(null);

onMounted(() => {
  if (!container.value) return;

  // 创建场景
  const scene = new THREE.Scene();

  // 创建相机
  const camera = new THREE.PerspectiveCamera(
    75,
    container.value.clientWidth / container.value.clientHeight,
    0.1,
    1000
  );
  camera.position.set(0, 2, 5);

  // 渲染器
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.value.clientWidth, container.value.clientHeight);
  container.value.appendChild(renderer.domElement);

  // 添加光照
  const light = new THREE.AmbientLight(0xffffff, 1); // 环境光
  scene.add(light);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
  directionalLight.position.set(1, 1, 1);
  scene.add(directionalLight);

  // 加载 GLB 模型
  const loader = new GLTFLoader();
  loader.load("models/satellite.glb", gltf => {
    scene.add(gltf.scene);
    animate();
  });

  // 动画循环
  function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
  }
});
</script>

<template>
  <div ref="container" class="w-full h-full bg-gray-950" />
</template>
