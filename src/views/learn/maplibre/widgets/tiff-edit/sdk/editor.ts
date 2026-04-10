import type { Map as SCMap } from "maplibre-gl";
import { DEFAULT_COLOR_RAMP } from "./color";
import {
  coordinateToPixel,
  coordinateToPixelFloat,
  pixelToCoordinate,
  pointInPolygon
} from "./geo";
import { createTiffRasterCanvasController } from "./renderer";
import { calculateBandStats, exportTiffDataset, loadTiffDataset } from "./tiff";
import type {
  InterpolatedBrushOptions,
  LngLatCoordinate,
  PixelChange,
  PixelCoordinate,
  RasterPendingSelection,
  PolygonApplyOptions,
  RasterEditHistoryEntry,
  RasterInspectResult,
  RasterRenderOptions,
  TiffRasterCanvasController,
  TiffRasterDataset
} from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function toPixelIndex(width: number, x: number, y: number): number {
  return y * width + x;
}

function isPointInsideCell(point: PixelCoordinate, x: number, y: number): boolean {
  return point.x >= x - 0.5
    && point.x <= x + 0.5
    && point.y >= y - 0.5
    && point.y <= y + 0.5;
}

function cellCoveredByPolygon(
  x: number,
  y: number,
  polygon: PixelCoordinate[]
): boolean {
  const sampleOffsets = [-0.5, 0, 0.5];
  for (const offsetY of sampleOffsets) {
    for (const offsetX of sampleOffsets) {
      if (pointInPolygon({ x: x + offsetX, y: y + offsetY }, polygon))
        return true;
    }
  }

  return polygon.some(point => isPointInsideCell(point, x, y));
}

function normalizePolygonPixels(
  polygon: LngLatCoordinate[],
  dataset: TiffRasterDataset
): PixelCoordinate[] {
  return polygon
    .map(([lng, lat]) =>
      coordinateToPixelFloat(
        dataset.geo,
        dataset.width,
        dataset.height,
        lng,
        lat
      )
    )
    .filter((item): item is PixelCoordinate => item != null);
}

function cloneDataset(dataset: TiffRasterDataset): TiffRasterDataset {
  return {
    ...dataset,
    bands: dataset.bands.map(band => ({
      ...band,
      // @ts-ignore
      values: new band.values.constructor(band.values) as typeof band.values
    }))
  };
}

export class TiffEditorSdk {
  private dataset: TiffRasterDataset | null = null;
  private readonly renderer: TiffRasterCanvasController;
  private activeBandIndex = 0;
  private renderOptions: RasterRenderOptions | null = null;
  private undoStack: RasterEditHistoryEntry[] = [];
  private redoStack: RasterEditHistoryEntry[] = [];
  private pendingSelection: RasterPendingSelection | null = null;

  constructor(map: SCMap, sourceId?: string, layerId?: string) {
    this.renderer = createTiffRasterCanvasController({
      map,
      sourceId,
      layerId
    });
  }

  async importFile(file: File): Promise<TiffRasterDataset> {
    const dataset = await loadTiffDataset(file);
    this.dataset = cloneDataset(dataset);
    this.activeBandIndex = 0;
    this.undoStack = [];
    this.redoStack = [];
    this.pendingSelection = null;
    this.renderer.setInspectPixel(null, null);
    this.renderer.clearPendingSelection();

    const stats = calculateBandStats(
      dataset.bands[0].values,
      dataset.noDataValue
    );
    this.renderOptions = {
      bandIndex: 0,
      min: stats.min,
      max: stats.max,
      opacity: 0.92,
      colorRamp: DEFAULT_COLOR_RAMP
    };
    this.render();
    this.renderer.fitBounds();
    return this.getDataset();
  }

  getDataset(): TiffRasterDataset {
    if (!this.dataset) throw new Error("[tif_edit] 当前还未加载 TIFF 数据。");

    return this.dataset;
  }

  getRenderOptions(): RasterRenderOptions {
    if (!this.renderOptions)
      throw new Error("[tif_edit] 当前还未初始化渲染参数。");

    return this.renderOptions;
  }

  setActiveBand(index: number): void {
    const dataset = this.getDataset();
    if (!dataset.bands[index])
      throw new Error(`[tif_edit] 未找到波段 ${index + 1}。`);

    this.activeBandIndex = index;
    const stats = calculateBandStats(
      dataset.bands[index].values,
      dataset.noDataValue
    );
    this.renderOptions = {
      ...this.getRenderOptions(),
      bandIndex: index,
      min: stats.min,
      max: stats.max
    };
    this.render();
  }

  updateRenderOptions(
    nextOptions: Partial<Omit<RasterRenderOptions, "bandIndex">>
  ): void {
    this.renderOptions = {
      ...this.getRenderOptions(),
      ...nextOptions,
      bandIndex: this.activeBandIndex
    };
    this.render();
  }

  setCellGridMode(enabled: boolean): void {
    this.renderer.setCellGridMode(
      enabled,
      this.dataset,
      this.renderOptions
    );
  }

  getBandStats(bandIndex = this.activeBandIndex) {
    const dataset = this.getDataset();
    const band = dataset.bands[bandIndex];
    if (!band) throw new Error(`[tif_edit] 未找到波段 ${bandIndex + 1}。`);

    return calculateBandStats(band.values, dataset.noDataValue);
  }

  inspect(lng: number, lat: number): RasterInspectResult | null {
    const dataset = this.getDataset();
    const pixel = coordinateToPixel(
      dataset.geo,
      dataset.width,
      dataset.height,
      lng,
      lat
    );
    if (!pixel) return null;

    const index = toPixelIndex(dataset.width, pixel.x, pixel.y);
    return {
      pixel,
      lngLat: pixelToCoordinate(
        dataset.geo,
        dataset.width,
        dataset.height,
        pixel.x,
        pixel.y
      ),
      value: dataset.bands[this.activeBandIndex]?.values[index] ?? null
    };
  }

  updateInspectOverlay(lng: number | null, lat: number | null): RasterInspectResult | null {
    if (lng == null || lat == null) {
      this.renderer.setInspectPixel(null, null);
      return null;
    }

    const dataset = this.getDataset();
    const result = this.inspect(lng, lat);
    this.renderer.setInspectPixel(dataset, result?.pixel ?? null);
    return result;
  }

  applyInterpolatedBrush(
    lng: number,
    lat: number,
    options: InterpolatedBrushOptions
  ): number {
    const dataset = this.getDataset();
    const center = coordinateToPixel(
      dataset.geo,
      dataset.width,
      dataset.height,
      lng,
      lat
    );
    if (!center) return 0;

    const radius = Math.max(1, Math.round(options.radius));
    const strength = clamp(options.strength, 0, 1);
    const band = dataset.bands[this.activeBandIndex];
    const changeMap = new Map<number, PixelChange>();

    for (
      let y = Math.max(0, center.y - radius);
      y <= Math.min(dataset.height - 1, center.y + radius);
      y += 1
    ) {
      for (
        let x = Math.max(0, center.x - radius);
        x <= Math.min(dataset.width - 1, center.x + radius);
        x += 1
      ) {
        const dx = x - center.x;
        const dy = y - center.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (options.shape === "circle" && distance > radius) continue;
        if (
          options.shape === "square" &&
          (Math.abs(dx) > radius || Math.abs(dy) > radius)
        )
          continue;

        const index = toPixelIndex(dataset.width, x, y);
        const before = band.values[index];
        const normalized =
          options.shape === "square"
            ? 1 - Math.max(Math.abs(dx), Math.abs(dy)) / (radius + 1)
            : 1 - distance / (radius + 1);
        const weight = clamp(normalized * strength, 0, 1);
        const after = before + (options.value - before) * weight;

        if (Math.abs(after - before) <= Number.EPSILON) continue;

        band.values[index] = after;
        const existing = changeMap.get(index);
        if (existing) {
          existing.after = after;
        } else {
          changeMap.set(index, { index, before, after });
        }
      }
    }

    if (changeMap.size === 0) return 0;

    this.pushHistory({
      bandIndex: this.activeBandIndex,
      label: "interpolated-brush",
      changes: Array.from(changeMap.values())
    });
    this.render();
    return changeMap.size;
  }

  applyPolygon(
    polygon: LngLatCoordinate[],
    options: PolygonApplyOptions
  ): number {
    return this.commitPolygonSelection(this.previewPolygonSelection(polygon), options);
  }

  previewPolygonSelection(
    polygon: LngLatCoordinate[]
  ): RasterPendingSelection {
    const dataset = this.getDataset();
    const pixels = normalizePolygonPixels(polygon, dataset);
    if (pixels.length < 3)
      throw new Error("[tif_edit] 多边形至少需要 3 个有效点位。");

    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const point of pixels) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    const selectedPixels: PixelCoordinate[] = [];
    const startX = Math.max(0, Math.floor(minX));
    const startY = Math.max(0, Math.floor(minY));
    const endX = Math.min(dataset.width - 1, Math.ceil(maxX));
    const endY = Math.min(dataset.height - 1, Math.ceil(maxY));

    for (let y = startY; y <= endY; y += 1) {
      for (let x = startX; x <= endX; x += 1) {
        if (!cellCoveredByPolygon(x, y, pixels)) continue;
        selectedPixels.push({ x, y });
      }
    }

    this.pendingSelection = {
      pixels: selectedPixels,
      affectedCount: selectedPixels.length
    };
    this.renderer.setPendingSelection(dataset, selectedPixels);
    return this.pendingSelection;
  }

  getPendingSelection(): RasterPendingSelection | null {
    return this.pendingSelection;
  }

  clearPendingSelection(): void {
    this.pendingSelection = null;
    this.renderer.clearPendingSelection();
  }

  commitPendingSelection(options: PolygonApplyOptions): number {
    const pendingSelection = this.pendingSelection;
    if (!pendingSelection || pendingSelection.pixels.length === 0) return 0;
    const affected = this.commitPolygonSelection(pendingSelection, options);
    this.clearPendingSelection();
    return affected;
  }

  private commitPolygonSelection(
    selection: RasterPendingSelection,
    options: PolygonApplyOptions
  ): number {
    const dataset = this.getDataset();
    const band = dataset.bands[this.activeBandIndex];
    const changes: PixelChange[] = [];

    for (const pixel of selection.pixels) {
      const index = toPixelIndex(dataset.width, pixel.x, pixel.y);
      const before = band.values[index];
      if (Math.abs(before - options.value) <= Number.EPSILON) continue;
      band.values[index] = options.value;
      changes.push({ index, before, after: options.value });
    }

    if (changes.length === 0) return 0;

    this.pushHistory({
      bandIndex: this.activeBandIndex,
      label: "polygon-fill",
      changes
    });
    this.render();
    return changes.length;
  }

  undo(): boolean {
    const dataset = this.getDataset();
    const entry = this.undoStack.pop();
    if (!entry) return false;

    const band = dataset.bands[entry.bandIndex];
    for (const change of entry.changes)
      band.values[change.index] = change.before;

    this.redoStack.push(entry);
    this.render();
    return true;
  }

  redo(): boolean {
    const dataset = this.getDataset();
    const entry = this.redoStack.pop();
    if (!entry) return false;

    const band = dataset.bands[entry.bandIndex];
    for (const change of entry.changes)
      band.values[change.index] = change.after;

    this.undoStack.push(entry);
    this.render();
    return true;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  getUndoDepth(): number {
    return this.undoStack.length;
  }

  getRedoDepth(): number {
    return this.redoStack.length;
  }

  export(): Blob {
    return exportTiffDataset(this.getDataset());
  }

  fitBounds(): void {
    this.renderer.fitBounds();
  }

  destroy(): void {
    this.renderer.setInspectPixel(null, null);
    this.renderer.clearPendingSelection();
    this.renderer.destroy();
    this.dataset = null;
    this.renderOptions = null;
    this.undoStack = [];
    this.redoStack = [];
    this.pendingSelection = null;
  }

  private pushHistory(entry: RasterEditHistoryEntry): void {
    this.undoStack.push(entry);
    this.redoStack = [];
  }

  private render(): void {
    const dataset = this.getDataset();
    const renderOptions = this.getRenderOptions();
    this.renderer.update(dataset, renderOptions);
  }
}
