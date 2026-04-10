import type { CanvasSource, Map } from "maplibre-gl";
import { sampleRampColor } from "./color";
import { getSourceCoordinates, pixelToPolygon } from "./geo";
import type {
  PixelCoordinate,
  RasterRenderOptions,
  TiffRasterCanvasController,
  TiffRasterDataset,
  TiffRasterMapBinding
} from "./types";

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function renderRasterToCanvas(
  canvas: HTMLCanvasElement,
  dataset: TiffRasterDataset,
  renderOptions: RasterRenderOptions
): void {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("[tif_edit] 无法获取 2D canvas 上下文。");

  const band = dataset.bands[renderOptions.bandIndex];
  if (!band)
    throw new Error(`[tif_edit] 未找到波段 ${renderOptions.bandIndex + 1}。`);

  if (canvas.width !== dataset.width || canvas.height !== dataset.height) {
    canvas.width = dataset.width;
    canvas.height = dataset.height;
  }

  const alpha = Math.round(
    Math.max(0, Math.min(1, renderOptions.opacity)) * 255
  );
  const imageData = context.createImageData(dataset.width, dataset.height);
  const pixelBuffer = imageData.data;
  const range = renderOptions.max - renderOptions.min || 1;

  for (let index = 0; index < band.values.length; index += 1) {
    const value = band.values[index];
    const rgbaOffset = index * 4;
    const isNoData =
      dataset.noDataValue != null &&
      Math.abs(value - dataset.noDataValue) <= Number.EPSILON;
    if (!Number.isFinite(value) || isNoData) {
      pixelBuffer[rgbaOffset + 3] = 0;
      continue;
    }

    const normalized = Math.max(
      0,
      Math.min(1, (value - renderOptions.min) / range)
    );
    const [r, g, b] = sampleRampColor(renderOptions.colorRamp, normalized);
    pixelBuffer[rgbaOffset] = r;
    pixelBuffer[rgbaOffset + 1] = g;
    pixelBuffer[rgbaOffset + 2] = b;
    pixelBuffer[rgbaOffset + 3] = alpha;
  }

  context.putImageData(imageData, 0, 0);
}

export function createTiffRasterCanvasController(
  binding: TiffRasterMapBinding
): TiffRasterCanvasController {
  const sourceId = binding.sourceId ?? "tif-edit-raster-source";
  const layerId = binding.layerId ?? "tif-edit-raster-layer";
  const inspectSourceId = `${sourceId}-inspect-source`;
  const inspectLineLayerId = `${sourceId}-inspect-line`;
  const inspectFillLayerId = `${sourceId}-inspect-fill`;
  const pendingSourceId = `${sourceId}-pending-source`;
  const pendingLineLayerId = `${sourceId}-pending-line`;
  const pendingFillLayerId = `${sourceId}-pending-fill`;
  const cellSourceId = `${sourceId}-cell-source`;
  const cellFillLayerId = `${sourceId}-cell-fill`;
  const cellLineLayerId = `${sourceId}-cell-line`;
  const canvas = createCanvas(1, 1);
  let currentDataset: TiffRasterDataset | null = null;
  let currentRenderOptions: RasterRenderOptions | null = null;
  let cellGridMode = true;
  let moveEventsBound = false;
  let lastCellGridRenderable = false;

  const createPolygonFeature = (
    dataset: TiffRasterDataset,
    pixel: PixelCoordinate,
    role: string
  ) => ({
    type: "Feature" as const,
    properties: { role, x: pixel.x, y: pixel.y },
    geometry: {
      type: "Polygon" as const,
      coordinates: [
        pixelToPolygon(dataset.geo, dataset.width, dataset.height, pixel.x, pixel.y)
      ]
    }
  });

  const createFeatureCollection = (
    dataset: TiffRasterDataset,
    pixels: PixelCoordinate[],
    role: string
  ) => ({
    type: "FeatureCollection" as const,
    features: pixels.map(pixel => createPolygonFeature(dataset, pixel, role))
  });

  const createCellGridFeatureCollection = (
    dataset: TiffRasterDataset,
    renderOptions: RasterRenderOptions
  ): { data: typeof emptyFeatureCollection; renderable: boolean } => {
    const bounds = binding.map.getBounds();
    const west = bounds.getWest();
    const east = bounds.getEast();
    const south = bounds.getSouth();
    const north = bounds.getNorth();

    const minX = Math.max(
      0,
      Math.floor((west - dataset.geo.bbox[0]) / dataset.geo.pixelWidth)
    );
    const maxX = Math.min(
      dataset.width - 1,
      Math.ceil((east - dataset.geo.bbox[0]) / dataset.geo.pixelWidth)
    );
    const minY = Math.max(
      0,
      Math.floor((dataset.geo.bbox[3] - north) / dataset.geo.pixelHeight)
    );
    const maxY = Math.min(
      dataset.height - 1,
      Math.ceil((dataset.geo.bbox[3] - south) / dataset.geo.pixelHeight)
    );

    const visibleWidth = Math.max(0, maxX - minX + 1);
    const visibleHeight = Math.max(0, maxY - minY + 1);
    const cellCount = visibleWidth * visibleHeight;
    const maxVisibleCells = 10000;
    if (cellCount === 0 || cellCount > maxVisibleCells) {
      return {
        data: emptyFeatureCollection,
        renderable: false
      };
    }

    const band = dataset.bands[renderOptions.bandIndex];
    if (!band) {
      return {
        data: emptyFeatureCollection,
        renderable: false
      };
    }

    const range = renderOptions.max - renderOptions.min || 1;
    const alpha = Math.max(0, Math.min(1, renderOptions.opacity));
    const features: Array<{
      type: "Feature";
      properties: { fill: string; x: number; y: number; value: number };
      geometry: { type: "Polygon"; coordinates: ReturnType<typeof pixelToPolygon>[] };
    }> = [];

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const index = y * dataset.width + x;
        const value = band.values[index];
        const isNoData =
          dataset.noDataValue != null
          && Math.abs(value - dataset.noDataValue) <= Number.EPSILON;
        if (!Number.isFinite(value) || isNoData) continue;

        const normalized = Math.max(
          0,
          Math.min(1, (value - renderOptions.min) / range)
        );
        const [r, g, b] = sampleRampColor(renderOptions.colorRamp, normalized);
        features.push({
          type: "Feature",
          properties: {
            fill: `rgba(${r}, ${g}, ${b}, ${alpha})`,
            x,
            y,
            value: Number(value)
          },
          geometry: {
            type: "Polygon",
            coordinates: [pixelToPolygon(dataset.geo, dataset.width, dataset.height, x, y)]
          }
        });
      }
    }

    return {
      data: {
        type: "FeatureCollection" as const,
        features
      },
      renderable: true
    };
  };

  const emptyFeatureCollection = {
    type: "FeatureCollection" as const,
    features: []
  };

  const upsertSourceAndLayer = (map: Map, dataset: TiffRasterDataset) => {
    const coordinates = getSourceCoordinates(dataset.geo);

    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: "canvas",
        canvas,
        coordinates,
        animate: true
      });
    } else {
      const source = map.getSource(sourceId) as CanvasSource;
      source.setCoordinates(coordinates);
    }

    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        type: "raster",
        source: sourceId,
        paint: {
          "raster-opacity": 1,
          "raster-fade-duration": 0,
          "raster-resampling": "nearest"
        }
      });
    }
  };

  const upsertVectorSource = (map: Map, id: string) => {
    if (!map.getSource(id)) {
      map.addSource(id, {
        type: "geojson",
        data: emptyFeatureCollection
      });
    }
  };

  const upsertOverlayLayers = (map: Map) => {
    upsertVectorSource(map, inspectSourceId);
    upsertVectorSource(map, pendingSourceId);
    upsertVectorSource(map, cellSourceId);

    if (!map.getLayer(cellFillLayerId)) {
      map.addLayer({
        id: cellFillLayerId,
        type: "fill",
        source: cellSourceId,
        paint: {
          "fill-color": ["get", "fill"],
          "fill-opacity": 1
        }
      });
    }

    if (!map.getLayer(cellLineLayerId)) {
      map.addLayer({
        id: cellLineLayerId,
        type: "line",
        source: cellSourceId,
        paint: {
          "line-color": "rgba(255,255,255,0.18)",
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            10,
            0,
            13,
            0.3,
            16,
            0.8
          ],
          "line-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            10,
            0,
            13,
            0.45,
            16,
            0.9
          ]
        }
      });
    }

    if (!map.getLayer(pendingFillLayerId)) {
      map.addLayer({
        id: pendingFillLayerId,
        type: "fill",
        source: pendingSourceId,
        paint: {
          "fill-color": "#22c55e",
          "fill-opacity": 0.18
        }
      });
    }

    if (!map.getLayer(pendingLineLayerId)) {
      map.addLayer({
        id: pendingLineLayerId,
        type: "line",
        source: pendingSourceId,
        paint: {
          "line-color": "#15803d",
          "line-width": 1,
          "line-opacity": 0.9
        }
      });
    }

    if (!map.getLayer(inspectFillLayerId)) {
      map.addLayer({
        id: inspectFillLayerId,
        type: "fill",
        source: inspectSourceId,
        paint: {
          "fill-color": "#38bdf8",
          "fill-opacity": 0.12
        }
      });
    }

    if (!map.getLayer(inspectLineLayerId)) {
      map.addLayer({
        id: inspectLineLayerId,
        type: "line",
        source: inspectSourceId,
        paint: {
          "line-color": "#0ea5e9",
          "line-width": 2,
          "line-opacity": 1
        }
      });
    }
  };

  const setSourceData = (id: string, data: unknown) => {
    const source = binding.map.getSource(id) as
      | { setData: (next: unknown) => void }
      | undefined;
    source?.setData(data);
  };

  const syncCellGrid = () => {
    if (!cellGridMode || !currentDataset || !currentRenderOptions) {
      lastCellGridRenderable = false;
      setSourceData(cellSourceId, emptyFeatureCollection);
      if (binding.map.getLayer(layerId))
        binding.map.setLayoutProperty(layerId, "visibility", "visible");
      if (binding.map.getLayer(cellFillLayerId))
        binding.map.setLayoutProperty(cellFillLayerId, "visibility", "none");
      if (binding.map.getLayer(cellLineLayerId))
        binding.map.setLayoutProperty(cellLineLayerId, "visibility", "none");
      return;
    }

    upsertOverlayLayers(binding.map);
    const gridResult = createCellGridFeatureCollection(
      currentDataset,
      currentRenderOptions
    );
    lastCellGridRenderable = gridResult.renderable;
    setSourceData(cellSourceId, gridResult.data);

    if (gridResult.renderable) {
      if (binding.map.getLayer(layerId))
        binding.map.setLayoutProperty(layerId, "visibility", "none");
      if (binding.map.getLayer(cellFillLayerId))
        binding.map.setLayoutProperty(cellFillLayerId, "visibility", "visible");
      if (binding.map.getLayer(cellLineLayerId))
        binding.map.setLayoutProperty(cellLineLayerId, "visibility", "visible");
      return;
    }

    if (binding.map.getLayer(layerId))
      binding.map.setLayoutProperty(layerId, "visibility", "visible");
    if (binding.map.getLayer(cellFillLayerId))
      binding.map.setLayoutProperty(cellFillLayerId, "visibility", "none");
    if (binding.map.getLayer(cellLineLayerId))
      binding.map.setLayoutProperty(cellLineLayerId, "visibility", "none");
  };

  const bindMoveEvents = () => {
    if (moveEventsBound) return;
    binding.map.on("moveend", syncCellGrid);
    binding.map.on("zoomend", syncCellGrid);
    moveEventsBound = true;
  };

  const unbindMoveEvents = () => {
    if (!moveEventsBound) return;
    binding.map.off("moveend", syncCellGrid);
    binding.map.off("zoomend", syncCellGrid);
    moveEventsBound = false;
  };

  return {
    sourceId,
    layerId,
    update(dataset, renderOptions) {
      currentDataset = dataset;
      currentRenderOptions = renderOptions;
      renderRasterToCanvas(canvas, dataset, renderOptions);
      upsertSourceAndLayer(binding.map, dataset);
      upsertOverlayLayers(binding.map);
      bindMoveEvents();
      syncCellGrid();
      binding.map.triggerRepaint();
    },
    setCellGridMode(enabled, dataset, renderOptions) {
      cellGridMode = enabled;
      currentDataset = dataset;
      currentRenderOptions = renderOptions;
      upsertOverlayLayers(binding.map);
      syncCellGrid();
    },
    setInspectPixel(dataset, pixel) {
      if (!dataset || !pixel) {
        setSourceData(inspectSourceId, emptyFeatureCollection);
        return;
      }

      upsertOverlayLayers(binding.map);
      setSourceData(
        inspectSourceId,
        createFeatureCollection(dataset, [pixel], "inspect")
      );
    },
    setPendingSelection(dataset, pixels) {
      if (!dataset || pixels.length === 0) {
        setSourceData(pendingSourceId, emptyFeatureCollection);
        return;
      }

      upsertOverlayLayers(binding.map);
      setSourceData(
        pendingSourceId,
        createFeatureCollection(dataset, pixels, "pending")
      );
    },
    clearPendingSelection() {
      setSourceData(pendingSourceId, emptyFeatureCollection);
    },
    fitBounds(padding = 40) {
      if (!currentDataset) return;
      const [minLng, minLat, maxLng, maxLat] = currentDataset.geo.bbox;
      binding.map.fitBounds(
        [
          [minLng, minLat],
          [maxLng, maxLat]
        ],
        { padding, duration: 0 }
      );
    },
    destroy() {
      unbindMoveEvents();
      if (binding.map.getLayer(cellLineLayerId))
        binding.map.removeLayer(cellLineLayerId);
      if (binding.map.getLayer(cellFillLayerId))
        binding.map.removeLayer(cellFillLayerId);
      if (binding.map.getLayer(inspectLineLayerId))
        binding.map.removeLayer(inspectLineLayerId);
      if (binding.map.getLayer(inspectFillLayerId))
        binding.map.removeLayer(inspectFillLayerId);
      if (binding.map.getLayer(pendingLineLayerId))
        binding.map.removeLayer(pendingLineLayerId);
      if (binding.map.getLayer(pendingFillLayerId))
        binding.map.removeLayer(pendingFillLayerId);
      if (binding.map.getLayer(layerId)) binding.map.removeLayer(layerId);
      if (binding.map.getSource(inspectSourceId))
        binding.map.removeSource(inspectSourceId);
      if (binding.map.getSource(pendingSourceId))
        binding.map.removeSource(pendingSourceId);
      if (binding.map.getSource(cellSourceId))
        binding.map.removeSource(cellSourceId);
      if (binding.map.getSource(sourceId)) binding.map.removeSource(sourceId);
      currentDataset = null;
      currentRenderOptions = null;
    }
  };
}
