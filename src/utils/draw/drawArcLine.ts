import * as THREE from "three";
import maplibregl, { MercatorCoordinate } from "maplibre-gl";

const colorHigh = new THREE.Color("rgb(244, 67, 54)"); // line color high
const colorNormal = new THREE.Color("rgb(255, 235, 59)"); // line color
const lineGeometryList = [];

type linkType = {
  source: maplibregl.LngLatLike;
  target: maplibregl.LngLatLike;
};

// 绘制抛物线
export function makeArcline(link: linkType) {
  // target 和 source
  const { source, target } = link;
  // 转换为Mercator 坐标
  const sourcePoint = maplibregl.MercatorCoordinate.fromLngLat(source);
  const targetPoint = maplibregl.MercatorCoordinate.fromLngLat(target);
  const controlPoint = getControlPoint(sourcePoint, targetPoint);

  // 创建三维二次贝塞尔曲线
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(sourcePoint.x, sourcePoint.y, sourcePoint.z),
    new THREE.Vector3(controlPoint.x, controlPoint.y, controlPoint.z),
    new THREE.Vector3(targetPoint.x, targetPoint.y, targetPoint.z)
  );

  // 流动线效果
  const divisions = 30; // 曲线的分段数量
  const points = curve.getPoints(divisions); // 返回分段的点 divisions + 1 个
  // 创建几何体
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const colors = new Float32Array(points.length * 4);
  points.forEach((d, i) => {
    colors[i * 4] = colorNormal.r;
    colors[i * 4 + 1] = colorNormal.g;
    colors[i * 4 + 2] = colorNormal.b;
    colors[i * 4 + 3] = 1;
  });

  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 4));

  // 材质
  const material = new THREE.LineBasicMaterial({
    vertexColors: true, // 顶点着色
    linewidth: 5, // 没用，不支持设置lineWidth
    transparent: true,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Line(geometry, material);

  lineGeometryList.push(geometry);

  return mesh;
}

function getControlPoint(sourcePoint, targetPoint) {
  // 计算中点
  const midX = (sourcePoint.x + targetPoint.x) / 2;
  const midY = (sourcePoint.y + targetPoint.y) / 2;
  const midZ = (sourcePoint.z + targetPoint.z) / 2;

  // 计算方向向量（target - source）
  const dx = targetPoint.x - sourcePoint.x;
  const dy = targetPoint.y - sourcePoint.y;

  // 垂直方向单位向量 (-dy, dx)，用于制造曲线偏移
  const length = Math.sqrt(dx * dx + dy * dy);
  const offsetX = (-dy / length) * 0.1; // 0.1 是偏移比例，可根据需要调整
  const offsetY = (dx / length) * 0.1;

  return {
    x: midX + offsetX,
    y: midY + offsetY,
    z: midZ // 保持 z 不变，或可按需调整
  };
}

// 线的动画
let timestamp = 0;
let colorIndex = 0;

function arclineAnimate() {
  lineGeometryList.forEach(geometry => {
    let color = geometry.getAttribute("color");

    let now = Date.now();
    if (now - timestamp > 30) {
      timestamp = now;
      colorIndex++;
      if (colorIndex >= color.count) {
        colorIndex = 0;
      }
    }

    for (let i = 0; i < color.array.length; i += 4) {
      if (i / 4 === colorIndex) {
        color.array[i + 0] = colorHigh.r;
        color.array[i + 1] = colorHigh.g;
        color.array[i + 2] = colorHigh.b;
        color.array[i + 3] = 1;
      } else {
        color.array[i + 0] = colorNormal.r;
        color.array[i + 1] = colorNormal.g;
        color.array[i + 2] = colorNormal.b;
        color.array[i + 3] = 0.1;
      }
    }
    geometry.attributes.color.needsUpdate = true;
  });
}

const linklist = [
  {
    source: {
      lat: 39.908722,
      lng: 116.397389
    },
    target: {
      lat: 31.230416,
      lng: 121.473701
    }
  },
  {
    source: {
      lat: 39.908722,
      lng: 116.397389
    },
    target: {
      lat: 22.543099,
      lng: 114.057868
    }
  }
] as linkType[];

const makeArcGroup = () => {
  const group = new THREE.Group();
  linklist.forEach(link => {
    group.add(makeArcline(link));
  });
  return group;
};

// 创建three.js图层
export function initThreeLayer() {
  let threeLayer = {
    id: "three-layer",
    type: "custom",
    renderingMode: "3d",
    onAdd: async function (map, mbxContext) {
      this.camera = new THREE.Camera();
      this.scene = new THREE.Scene();
      this.map = map;
      this.renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: mbxContext,
        antialias: true
      });
      this.renderer.autoClear = false;

      // 辅助线
      let axes = new THREE.AxesHelper(100000);
      this.scene.add(axes);

      let lineGroup = makeArcGroup(); // 抛物线集合

      this.scene.add(lineGroup);
    },
    render: function (gl, matrix) {
      this.camera.projectionMatrix = new THREE.Matrix4().fromArray(matrix);
      this.renderer.state.reset();
      this.renderer.render(this.scene, this.camera);
      this.map.triggerRepaint();

      arclineAnimate(); // 抛物流动逻辑
    }
  };

  return threeLayer;
}
