import maplibregl from "maplibre-gl";
import * as turf from "@turf/turf";
import "maplibre-gl/dist/maplibre-gl.css";
import { HENAN } from "../data";

const _addHenanProvince = (map: maplibregl.Map) => {
  map.addSource("henan-boundary", {
    type: "geojson",
    data: HENAN as any
  });
  const henanGeometry = HENAN.features[0].geometry;
  const henanFeature = turf.feature(henanGeometry as any);
  const mask = turf.mask(henanFeature);

  map.addSource("world-mask", {
    type: "geojson",
    data: mask as any
  });
  map.addLayer({
    id: "global-mask",
    type: "fill",
    source: "world-mask",
    paint: {
      "fill-color": "rgba(0, 0, 50, 0.7)"
    }
  });
  map.addLayer({
    id: "henan-highlight-line",
    type: "line",
    source: "henan-boundary",
    paint: {
      "line-color": "rgba(50, 146, 173)",
      "line-width": 8,
      "line-opacity": 1
    }
  });
};

export default function initMap() {
  const { center } = GLOBLALCONFIG.maplibreConfig;

  const map = new maplibregl.Map({
    container: "map",
    zoom: 2.5,
    // center: [113.80779068772745, 34.08694333346739],
    center,
    pitch: 0,
    bearing: 0,
    style: {
      version: 8,
      projection: {
        type: "globe"
      },
      sources: {
        satellite: {
          url: "https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=WhCbQAvBcCVMAiyUARIu",
          type: "raster"
        }
      },
      layers: [
        {
          id: "satellite",
          type: "raster",
          source: "satellite"
        }
      ]
      // sky: {
      //   "atmosphere-blend": [
      //     "interpolate",
      //     ["linear"],
      //     ["zoom"],
      //     0,
      //     1,
      //     5,
      //     1,
      //     7,
      //     1
      //   ]
      // },
      // light: {
      //   anchor: "map",
      //   position: [1.5, 90, 80]
      // }
    }
  });

  // const map = new maplibregl.Map({
  //   container: "map",
  //   style: "/styles/map-style-28.json",
  //   center: [120.691241887000047, 29.938591224000049],
  //   zoom: 2,
  //   pitch: 0,
  //   minZoom: 1,
  //   maxZoom: 18,
  //   maxPitch: 80,
  //   // 禁止缩放
  //   scrollZoom: true,
  //   // 禁止拖拽
  //   dragPan: true,
  //   antialias: true, // 启用抗锯齿，让线条更平滑
  //   dragRotate: true,
  //   attributionControl: false,
  //   canvasContextAttributes: { antialias: true }
  // });
  window.maplibre = map;
  map.on("load", () => {
    console.log("map loaded");
    // setTimeout(() => {
    //   addHenanProvince(map);
    // }, 200);
  });

  map.on("style.load", function () {
    console.log("style.load");
  });

  const arcLayerId = "test-arc-layer";

  const customLayer = {
    id: arcLayerId,
    type: "custom",
    renderingMode: "3d",
    onAdd(map, gl) {
      const vsSource = `
      attribute vec3 aPos;
      uniform mat4 u_matrix;
      uniform float u_time;
      void main() {
        float z = sin(aPos.z * 3.14) * 50.0; // 模拟弧线高度
        float offset = mod(u_time + aPos.z * 5.0, 1.0);
        vec3 pos = vec3(aPos.xy, z);
        gl_Position = u_matrix * vec4(pos, 1.0);
      }
    `;

      const fsSource = `
      precision mediump float;
      uniform float u_time;
      void main() {
        gl_FragColor = vec4(1.0, 0.5, 0.0, 1.0); // 橙色固定颜色
      }
    `;

      function createShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
      }

      const vertexShader = createShader(gl, gl.VERTEX_SHADER, vsSource);
      const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fsSource);

      const program = gl.createProgram();
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);

      // 简单两点之间的弧线点
      const start = map.project([116.39, 39.9]); // 北京
      const end = map.project([121.47, 31.23]); // 上海

      const count = 100;
      const positions = [];
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const x = start.x * (1 - t) + end.x * t;
        const y = start.y * (1 - t) + end.y * t;
        positions.push(x, y, t); // 注意这里 t 用作 z 插值
      }

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(positions),
        gl.STATIC_DRAW
      );

      this.program = program;
      this.buffer = buffer;
      this.aPos = gl.getAttribLocation(program, "aPos");
      this.uMatrix = gl.getUniformLocation(program, "u_matrix");
      this.uTime = gl.getUniformLocation(program, "u_time");
      this.count = count;
      this.startTime = performance.now();
    },

    render(gl, matrix) {
      gl.useProgram(this.program);

      const elapsed = (performance.now() - this.startTime) / 1000;

      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.enableVertexAttribArray(this.aPos);
      gl.vertexAttribPointer(this.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.uniformMatrix4fv(this.uMatrix, false, new Float32Array(matrix));
      gl.uniform1f(this.uTime, elapsed);

      gl.drawArrays(gl.LINE_STRIP, 0, this.count);
    },

    onRemove(map, gl) {
      if (this.buffer) gl.deleteBuffer(this.buffer);
      if (this.program) gl.deleteProgram(this.program);
    }
  };

  map.on("load", () => {
    if (!map.getLayer(arcLayerId)) {
      map.addLayer(customLayer);
    }
  });
}
