// renderers/GlbRenderer.ts
import type maplibregl from "maplibre-gl";
import * as THREE from "three";
import type { IMarkerRenderer } from "./IMarkerRenderer";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";

export class GlbRenderer implements IMarkerRenderer {
  private trackedIds: Set<string> = new Set();
  private modelMap = new Map<string, THREE.Group>();

  async render(map: maplibregl.Map, feature: GeoJSON.Feature<any>) {
    const coords = feature.geometry.coordinates;
    const id = feature.properties?.id;
    // const iconKey = feature.properties?.icon;
    const modelUrl = feature.properties?.glbUrl;

    if (!id || !modelUrl || !coords) return;

    // const lngLat = new maplibregl.LngLat(coords[0], coords[1]);

    const scene = new THREE.Scene();
    const loader = new GLTFLoader();

    const model = await loader.loadAsync(modelUrl);
    model.scene.scale.set(5, 5, 5);
    scene.add(model.scene);

    this.modelMap.set(id, model.scene);
    this.trackedIds.add(id);

    map.addLayer({
      id: `glb-${id}`,
      type: "custom",
      renderingMode: "3d",
      onAdd: function (map, gl) {
        const camera = new THREE.Camera();
        const renderer = new THREE.WebGLRenderer({
          canvas: map.getCanvas(),
          context: gl
        });
        renderer.autoClear = false;

        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
      },
      render: function (gl, matrix) {
        // @ts-ignore
        const m = new THREE.Matrix4().fromArray(matrix);
        this.camera.projectionMatrix = m;
        this.renderer.state.reset();
        this.renderer.render(this.scene, this.camera);
        map.triggerRepaint();
      }
    });
  }

  getTrackedIds(): Set<string> {
    return this.trackedIds;
  }

  clear(map: maplibregl.Map) {
    for (const id of this.trackedIds) {
      const layerId = `glb-${id}`;
      if (map.getLayer(layerId)) map.removeLayer(layerId);
    }
    this.trackedIds.clear();
    this.modelMap.clear();
  }
}
