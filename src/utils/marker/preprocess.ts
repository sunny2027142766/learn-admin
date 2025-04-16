import type { MarkerData } from "./type";

export const preprocessMarkerData = (raw: MarkerData[]): GeoJSON.Feature[] => {
  return raw.filter(isValidCoord).map(toFeature);
};

const isValidCoord = (item: MarkerData) =>
  typeof item.lat === "number" &&
  typeof item.lng === "number" &&
  item.lat >= -90 &&
  item.lat <= 90 &&
  item.lng >= -180 &&
  item.lng <= 180;

const toFeature = (item: MarkerData): GeoJSON.Feature => {
  const { lng, lat, deviceType, renderType = "img" } = item;
  // const zoomLevel = Math.floor(Math.random() * 20); // 生成一个随机的 zoom 等级（0-20）
  // const importance = Math.random(); // 随机重要性（0 到 1）

  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [lng, lat] },
    properties: {
      id: `${deviceType}-${item.id}`,
      type: renderType,
      icon: deviceType,
      data: JSON.stringify(item)
    }
  };
};
