<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
// import WindLayer from "@jindin/mapbox-gl-wind-layer";
// import MyWindLayer from "@/utils/WindLayer";
import { WindLayerGL } from "@/utils/WindLayerGL";
// import WindLayer from "@jindin/mapbox-gl-wind-layer";
// import WindLayerGL, { WindData } from "@/utils/WindLayerGL";

defineOptions({
  name: "3DTerrain"
});

onMounted(() => {
  console.log("3D Terrain onMounted");
});
onUnmounted(() => {
  console.log("3D Terrain unmounted");
});

const addTerrain = () => {
  window.maplibre.addSource("mapbox-dem", {
    type: "raster-dem",
    url: "http://localhost:10091/layer.json",
    tileSize: 256,
    maxzoom: 14
  });

  window.maplibre.setTerrain({ source: "mapbox-dem", exaggeration: 1.5 });
};

// const addWindLayer = () => {
//   fetch("/data/gfs.json")
//     .then(res => res.json())
//     .then(data => {
//       const windLayer = new MyWindLayer({
//         id: "wind-layer",
//         data: data, //风场数据
//         windyOptions: {
//           //封藏配置
//           lineWidth: 1, // 风线宽度
//           minVelocity: 0,
//           maxVelocity: 10,
//           particleAge: 90,
//           particleMultiplier: 1 / 100,
//           opacity: 0.97,
//           frameRate: 15
//         }
//       });
//       window.maplibre.addLayer(windLayer);
//     });
// };

/**
 * 加载风场数据
 * 从本地JSON文件加载元数据（宽度、高度、最小最大值等）
 * 从本地或远程加载风场图像数据
 */
// async function loadWindData() {
//   try {
//     // 1. 加载风场元数据
//     const metadataResponse = await fetch("/data/2016112000.json");
//     const metadata = await metadataResponse.json();
//
//     // 2. 加载风场图像数据
//     // const imageResponse = await fetch("/data/2016112000.png");
//     // const blob = await imageResponse.blob();
//     // const image = await createImageBitmap(blob);
//
//     const windImage = new Image();
//     windImage.src = "/data/2016112000.png";
//     // windImage.onload = function () {
//     //
//     // };
//     // 3. 返回完整风场数据
//     return {
//       // 使用JSON中的元数据
//       width: metadata.width,
//       height: metadata.height,
//       uMin: metadata.uMin,
//       uMax: metadata.uMax,
//       vMin: metadata.vMin,
//       vMax: metadata.vMax,
//       date: metadata.date, // 可选，保存风场数据的时间戳
//       source: metadata.source, // 可选，保存风场数据的来源
//       // 添加图像数据
//       image: windImage
//     };
//   } catch (error) {
//     console.error("Error loading wind data:", error);
//     throw error;
//   }
// }

/**
 * 加载风场数据
 * @param jsonUrl 风场元数据JSON文件URL
 * @param imageUrl 风场图像文件URL (可选，如果JSON中已经包含图像数据则不需要)
 * @param debug 是否输出调试信息
 */
// async function loadWindData(
//   jsonUrl: string,
//   imageUrl?: string,
//   debug = false
// ): Promise<WindData> {
//   try {
//     if (debug) {
//       console.log("[WindDataLoader] 开始加载风场数据");
//       console.log("[WindDataLoader] 元数据URL:", jsonUrl);
//       if (imageUrl) console.log("[WindDataLoader] 图像URL:", imageUrl);
//     }
//
//     // 加载元数据JSON
//     const metadataResponse = await fetch(jsonUrl);
//     if (!metadataResponse.ok) {
//       throw new Error(`无法加载风场元数据: ${metadataResponse.statusText}`);
//     }
//
//     const metadata = await metadataResponse.json();
//
//     if (debug) {
//       console.log("[WindDataLoader] 风场元数据已加载:", metadata);
//     }
//
//     // 如果没有提供图像URL，可能需要从metadata中提取或使用默认值
//     const actualImageUrl =
//       imageUrl || metadata.image || jsonUrl.replace(".json", ".png");
//
//     if (debug) {
//       console.log("[WindDataLoader] 正在加载风场图像:", actualImageUrl);
//     }
//
//     // 加载图像
//     const imageResponse = await fetch(actualImageUrl);
//     if (!imageResponse.ok) {
//       throw new Error(`无法加载风场图像: ${imageResponse.statusText}`);
//     }
//
//     const imageBlob = await imageResponse.blob();
//
//     // 创建图像位图
//     let image: ImageBitmap;
//     try {
//       image = await createImageBitmap(imageBlob);
//
//       if (debug) {
//         console.log(
//           "[WindDataLoader] 图像加载成功:",
//           `尺寸 ${image.width}x${image.height}`
//         );
//       }
//     } catch (err) {
//       console.error("[WindDataLoader] 创建图像位图失败:", err);
//
//       // 尝试替代方法: 使用Image元素
//       const img = new Image();
//       img.src = URL.createObjectURL(imageBlob);
//
//       await new Promise((resolve, reject) => {
//         img.onload = resolve;
//         img.onerror = reject;
//       });
//
//       if (debug) {
//         console.log("[WindDataLoader] 使用Image元素替代加载成功");
//       }
//
//       image = img as unknown as ImageBitmap;
//     }
//
//     // 检查图像和元数据的尺寸是否匹配
//     if (metadata.width && metadata.height) {
//       if (image.width !== metadata.width || image.height !== metadata.height) {
//         console.warn(
//           `[WindDataLoader] 警告: 图像尺寸 (${image.width}x${image.height}) ` +
//             `与元数据中的尺寸 (${metadata.width}x${metadata.height}) 不匹配`
//         );
//       }
//     } else {
//       // 如果元数据中没有尺寸信息，则使用图像的尺寸
//       metadata.width = image.width;
//       metadata.height = image.height;
//     }
//
//     // 返回合并的风场数据
//     return {
//       width: metadata.width,
//       height: metadata.height,
//       uMin: metadata.uMin,
//       uMax: metadata.uMax,
//       vMin: metadata.vMin,
//       vMax: metadata.vMax,
//       image: image
//     };
//   } catch (error) {
//     console.error("[WindDataLoader] 加载风场数据失败:", error);
//     throw error;
//   }
// }

// 使用示例
// async function initWindLayer() {
//   try {
//     // 启用调试模式
//     const debug = true;
//
//     // 加载风场数据
//     const windData = await loadWindData(
//       "/data/2016112000.json",
//       "/data/2016112000.png",
//       debug
//     );
//
//     // 创建风场图层
//     const windLayer = new WindLayerGL({
//       id: "wind-layer",
//       data: windData,
//       numParticles: 5000, // 降低粒子数量试试
//       speedFactor: 0.25, // 适当调整速度因子
//       debug: debug // 启用调试模式
//     });
//
//     // 添加图层到地图
//     window.maplibre.addLayer(windLayer);
//
//     // 返回图层实例供后续控制
//     return windLayer;
//   } catch (error) {
//     console.error("初始化风场图层失败:", error);
//     throw error;
//   }
// }

// const image = "/data/2016112000.png";
// const json = "/data/2016112000.json";
//
// function loadWindImageAndData(
//   windData,
//   imageUrl = image,
//   jsonUrl = json
// ) {
//   // 加载图像
//   const windImage = new Image();
//   windImage.src = imageUrl;
//
//   // 加载 JSON 数据
//   fetch(jsonUrl)
//     .then(response => response.json())
//     .then(jsonData => {
//       // 将 JSON 数据应用到 windData 对象
//       windData.uMin = jsonData.uMin;
//       windData.vMin = jsonData.vMin;
//       windData.uMax = jsonData.uMax;
//       windData.vMax = jsonData.vMax;
//       windData.width = jsonData.width;
//       windData.height = jsonData.height;
//
//       // 当图像加载完成后，设置 windData 的 image 属性
//       windImage.onload = function () {
//         windData.image = windImage;
//
//         // 图像和数据加载完成后，创建 WindLayerGL 并将其添加到地图上
//         const windLayer = new WindLayerGL({
//           windData: windData
//         });
//         window.maplibre.addLayer(windLayer);
//       };
//
//       windImage.onerror = function () {
//         console.error("无法加载风场图像:", imageUrl);
//       };
//     })
//     .catch(error => {
//       console.error("无法加载风场数据:", error);
//     });
// }

// import {
//   Layer,
//   TileSource,
//   RenderType,
//   DecodeType,
//   RenderFrom
// } from "@sakitam-gis/maplibre-wind";
//
// const addWindLayerWith = () => {
//   const tileSource = new TileSource("wind", {
//     tileSize: 256,
//     minZoom: 0,
//     maxZoom: 0, // 你是一张图片，所以只支持 zoom = 0
//     roundZoom: false,
//     decodeType: DecodeType.imageWithExif,
//     url: "/data/wind-surface-with-exif.png",
//     wrapX: false
//   });
//
//   const layer = new Layer("wind", tileSource, {
//     renderType: RenderType.particles,
//     renderFrom: RenderFrom.rg,
//     displayRange: [0, 104],
//     styleSpec: {
//       numParticles: 65535,
//       opacity: 1.0,
//       speedFactor: 1,
//       dropRate: 0.003,
//       dropRateBump: 0.01
//     }
//   });
//   window.maplibre.addLayer(layer);
// };

import { WindLayer } from "@/utils/Wind/mapbox-wind.js";

let windLayer;
const addWindLayerN = () => {
  fetch("/data/gfs.json")
    .then(res => res.json())
    .then(data => {
      windLayer = new WindLayer("wind", data, {
        windOptions: {
          // colorScale: () => {
          //   //   // console.log(m);
          //   return "#1280FF";
          // },
          colorScale: [
            "rgb(36,104, 180)",
            "rgb(60,157, 194)",
            "rgb(128,205,193 )",
            "rgb(151,218,168 )",
            "rgb(198,231,181)",
            "rgb(238,247,217)",
            "rgb(255,238,159)",
            "rgb(252,217,125)",
            "rgb(255,182,100)",
            "rgb(252,150,75)",
            "rgb(250,112,52)",
            "rgb(245,64,32)",
            "rgb(237,45,28)",
            "rgb(220,24,32)",
            "rgb(180,0,35)"
          ],
          // velocityScale: 1 / 20,
          // paths: 5000,
          frameRate: 16,
          maxAge: 60,
          globalAlpha: 0.95,
          velocityScale: 0.01,
          // paths: 10000,
          paths: 1000
        }
      });
      window.maplibre.addLayer(windLayer);
    });
};
const removeWindLayerN = async () => {
  // 1. 先调用windLayer自身remove
  await windLayer?.remove();
  // 2. 再调用地图的removeLayer
  if (window.maplibre.getLayer("wind")) {
    await window.maplibre.removeLayer("wind");
  }
};
</script>

<template>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addTerrain"
  >
    添加 Terrain
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addWindLayerN"
  >
    添加 风场
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="removeWindLayerN"
  >
    删除 风场
  </el-button>
  <!--  <el-button-->
  <!--    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"-->
  <!--    @click="loadWindImageAndData"-->
  <!--  >-->
  <!--    添加GL风场-->
  <!--  </el-button>-->
  <!--  <el-button-->
  <!--    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"-->
  <!--    @click="initWindLayer"-->
  <!--  >-->
  <!--    添加GL风场-->
  <!--  </el-button>-->
</template>
