export type MarkerRenderType = "img" | "svg" | "glb";

export interface MarkerData {
  id: string | number;
  lng: number;
  lat: number;
  deviceType: string;
  renderType?: MarkerRenderType;
  [key: string]: any;
}
