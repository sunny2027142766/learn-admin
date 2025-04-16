import type { MenuItem } from "../types";

export const menuConfig: MenuItem[] = [
  // ===== 总览信息区（展示型） =====
  {
    id: "device-total",
    label: "监测设备总数",
    type: "info",
    layoutGroup: "overview"
  },
  {
    id: "guide-control-total",
    label: "引导控制数",
    type: "info",
    layoutGroup: "overview"
  },

  // ===== 功能分类区（左上） =====
  {
    id: "video-monitoring",
    label: "地面视频监测",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "video", color: "#4AC8F3" }
    }
  },
  {
    id: "radar-lidar",
    label: "雷达激光雷达",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "radar", color: "#FF9F1C" }
    }
  },
  {
    id: "satellite-sensing",
    label: "卫星遥感",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "polygon",
      coordinates: [],
      style: { color: "#39CCCC" }
    }
  },
  {
    id: "optical-station",
    label: "光学站",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "optical", color: "#FFD700" }
    }
  },
  {
    id: "air-quality-station",
    label: "空气质量站",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "aqi", color: "#7FDBFF" }
    }
  },
  {
    id: "thermal-imaging",
    label: "热成像站",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "thermal", color: "#FF4136" }
    }
  },
  {
    id: "weather-station",
    label: "气象站",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "weather", color: "#B10DC9" }
    }
  },
  {
    id: "flux-tower",
    label: "地气通量站",
    type: "checkbox",
    layoutGroup: "function",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "flux", color: "#2ECC40" }
    }
  },

  // ===== 国控设施区（左下） =====
  {
    id: "regional-station",
    label: "区域站",
    type: "checkbox",
    layoutGroup: "national",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "region", color: "#0074D9" }
    }
  },
  {
    id: "ghg-station",
    label: "温室气体站",
    type: "checkbox",
    layoutGroup: "national",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "ghg", color: "#FF851B" }
    }
  },
  {
    id: "national-satellite",
    label: "卫星遥感",
    type: "checkbox",
    layoutGroup: "national",
    drawConfig: {
      type: "polygon",
      coordinates: [],
      style: { color: "#85144b" }
    }
  },
  {
    id: "national-powerplant",
    label: "国家电厂",
    type: "checkbox",
    layoutGroup: "national",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "power", color: "#FF4136" }
    }
  },

  // ===== 图例图层控制区（右下） =====
  {
    id: "legend-powerplant",
    label: "国家电厂",
    type: "checkbox",
    layoutGroup: "legend",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "legend-power", color: "#FF4136" }
    }
  },
  {
    id: "legend-ghg",
    label: "国家气站",
    type: "checkbox",
    layoutGroup: "legend",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "legend-ghg", color: "#FF851B" }
    }
  },
  {
    id: "legend-region",
    label: "区域站",
    type: "checkbox",
    layoutGroup: "legend",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "legend-region", color: "#0074D9" }
    }
  },
  {
    id: "legend-satellite",
    label: "卫星遥感",
    type: "checkbox",
    layoutGroup: "legend",
    drawConfig: {
      type: "polygon",
      coordinates: [],
      style: { color: "#85144b" }
    }
  },
  {
    id: "legend-grid",
    label: "网格站",
    type: "checkbox",
    layoutGroup: "legend",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "grid", color: "#3D9970" }
    }
  },
  {
    id: "legend-thermal",
    label: "热成像监测站",
    type: "checkbox",
    layoutGroup: "legend",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "thermal", color: "#FF4136" }
    }
  },
  {
    id: "legend-flux",
    label: "地气通量站",
    type: "checkbox",
    layoutGroup: "legend",
    drawConfig: {
      type: "point",
      coordinates: [],
      style: { icon: "flux", color: "#2ECC40" }
    }
  }
];
