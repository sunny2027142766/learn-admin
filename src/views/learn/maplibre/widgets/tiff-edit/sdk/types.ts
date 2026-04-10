import type { Map } from "maplibre-gl";

export type NumericTypedArray =
  | Uint8Array
  | Int8Array
  | Uint16Array
  | Int16Array
  | Uint32Array
  | Int32Array
  | Float32Array
  | Float64Array;

export type RasterBandData = {
  index: number;
  label: string;
  values: NumericTypedArray;
};

export type RasterGeoReference = {
  bbox: [number, number, number, number];
  pixelWidth: number;
  pixelHeight: number;
  rasterType: "area" | "point";
  sourceCrsLabel: string;
};

export type RasterMetadataSnapshot = {
  bitsPerSample: number[];
  sampleFormat?: number[];
  samplesPerPixel: number;
  photometricInterpretation?: number | number[];
  modelPixelScale?: number[];
  modelTiepoint?: number[];
  modelTransformation?: number[];
  geoKeyDirectory?: number[];
  geoAsciiParams?: string;
  geoDoubleParams?: number[];
  geographicTypeGeoKey?: number | number[];
  projectedCSTypeGeoKey?: number | number[];
  geogCitationGeoKey?: string;
  gtCitationGeoKey?: string;
  gtModelTypeGeoKey?: number | number[];
  gtRasterTypeGeoKey?: number | number[];
  gdalNoData?: string;
};

export type TiffRasterDataset = {
  fileName: string;
  width: number;
  height: number;
  bands: RasterBandData[];
  geo: RasterGeoReference;
  metadata: RasterMetadataSnapshot;
  noDataValue: number | null;
};

export type RampStop = {
  offset: number;
  color: [number, number, number];
};

export type RasterRenderOptions = {
  bandIndex: number;
  min: number;
  max: number;
  opacity: number;
  colorRamp: RampStop[];
};

export type RasterValueStats = {
  min: number;
  max: number;
  mean: number;
};

export type PixelCoordinate = {
  x: number;
  y: number;
};

export type LngLatCoordinate = [number, number];

export type PixelChange = {
  index: number;
  before: number;
  after: number;
};

export type RasterEditHistoryEntry = {
  bandIndex: number;
  label: string;
  changes: PixelChange[];
};

export type BrushShape = "circle" | "square";

export type InterpolatedBrushOptions = {
  radius: number;
  value: number;
  strength: number;
  shape: BrushShape;
};

export type PolygonApplyOptions = {
  value: number;
};

export type RasterInspectResult = {
  pixel: PixelCoordinate;
  lngLat: LngLatCoordinate;
  value: number | null;
};

export type RasterPendingSelection = {
  pixels: PixelCoordinate[];
  affectedCount: number;
};

export type TiffRasterMapBinding = {
  map: Map;
  sourceId?: string;
  layerId?: string;
};

export type TiffRasterCanvasController = {
  sourceId: string;
  layerId: string;
  update(dataset: TiffRasterDataset, renderOptions: RasterRenderOptions): void;
  setCellGridMode(enabled: boolean, dataset: TiffRasterDataset | null, renderOptions: RasterRenderOptions | null): void;
  setInspectPixel(dataset: TiffRasterDataset | null, pixel: PixelCoordinate | null): void;
  setPendingSelection(dataset: TiffRasterDataset | null, pixels: PixelCoordinate[]): void;
  clearPendingSelection(): void;
  fitBounds(padding?: number): void;
  destroy(): void;
};
