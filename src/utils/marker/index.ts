import type maplibregl from "maplibre-gl";
import { preprocessMarkerData } from "./preprocess";
import type { MarkerData, MarkerRenderType } from "./type";
import { ImgRenderer } from "./renderer/ImgRenderer";
import { SvgRenderer } from "./renderer/SvgRenderer";
import { GlbRenderer } from "./renderer/GlbRenderer";
import type { IMarkerRenderer } from "./renderer/IMarkerRenderer";

export class MarkerLayer {
  private map: maplibregl.Map;
  private featureMap = new Map<string, GeoJSON.Feature>();
  private rendererMap: Record<MarkerRenderType, IMarkerRenderer>;

  private sourceId = "marker-source";
  private layerId = "marker-layer";

  private clickHandler: ((data: any) => void) | null = null;

  constructor(map: maplibregl.Map) {
    this.map = map;
    this.rendererMap = {
      img: new ImgRenderer(),
      svg: new SvgRenderer(),
      glb: new GlbRenderer()
    };
  }

  async addMarkers(raw: MarkerData[]) {
    const features = preprocessMarkerData(raw);

    // 合并 featureMap
    for (const feature of features) {
      const id = feature.properties?.id;
      if (!id) continue;
      this.featureMap.set(id, feature);

      const type = feature.properties?.type as MarkerRenderType;
      const renderer = this.rendererMap[type];
      if (renderer) await renderer.render(this.map, feature);
    }

    this.syncToMap();
  }

  private syncToMap() {
    const features = Array.from(this.featureMap.values());
    const geojson = {
      type: "FeatureCollection",
      features
    } as GeoJSON.FeatureCollection;

    if (this.map.getSource(this.sourceId)) {
      (this.map.getSource(this.sourceId) as maplibregl.GeoJSONSource).setData(
        geojson
      );
    } else {
      this.map.addSource(this.sourceId, {
        type: "geojson",
        data: geojson,
        cluster: true,
        clusterRadius: 20,
        clusterMaxZoom: 14
      });

      this.map.addLayer({
        id: this.layerId,
        type: "symbol",
        source: this.sourceId,
        layout: {
          "icon-image": ["get", "icon"],
          "icon-size": ["get", "iconSize"],
          "icon-allow-overlap": true
        }
      });

      this.bindEvents();
    }
  }

  clearMarkers() {
    this.featureMap.clear();
    if (this.map.getSource(this.sourceId)) {
      (this.map.getSource(this.sourceId) as maplibregl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features: []
      });
    }
  }

  remove() {
    if (this.map.getLayer(this.layerId)) this.map.removeLayer(this.layerId);
    if (this.map.getSource(this.sourceId)) this.map.removeSource(this.sourceId);
    this.clearEvents();
    this.featureMap.clear();
  }

  deleteMarkers(toDelete: MarkerData[]) {
    const idsToRemove = new Set(toDelete.map(d => `${d.deviceType}-${d.id}`));
    for (const id of idsToRemove) this.featureMap.delete(id);
    this.syncToMap();
  }

  onClick(callback: (data: any) => void) {
    this.clickHandler = callback;
  }

  private bindEvents() {
    this.map.on("click", this.layerId, e => {
      const features = this.map.queryRenderedFeatures(e.point, {
        layers: [this.layerId]
      });
      if (features.length > 0 && this.clickHandler) {
        try {
          const data = JSON.parse(features[0].properties?.data || "{}");
          this.clickHandler(data);
        } catch (err) {
          console.error("解析点击数据失败", err);
        }
      }
    });

    this.map.on("mouseenter", this.layerId, () => {
      this.map.getCanvas().style.cursor = "pointer";
    });

    this.map.on("mouseleave", this.layerId, () => {
      this.map.getCanvas().style.cursor = "";
    });
  }

  private clearEvents() {
    this.map.off("click", this.layerId, this.handleClick);
    this.map.off("mouseenter", this.layerId, this.handleMouseEnter);
    this.map.off("mouseleave", this.layerId, this.handleMouseLeave);
  }

  // 事件方法封装，确保能解除绑定
  private handleClick = () => {};
  private handleMouseEnter = () => {};
  private handleMouseLeave = () => {};
}
