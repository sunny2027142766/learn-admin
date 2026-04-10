import { fromArrayBuffer, writeArrayBuffer } from "geotiff";
import type {
  GeotiffWriterMetadata,
  TypedArray as GeoTiffTypedArray
} from "geotiff";
import type {
  NumericTypedArray,
  RasterMetadataSnapshot,
  RasterValueStats,
  RasterGeoReference,
  TiffRasterDataset
} from "./types";

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function cloneTypedArray(values: NumericTypedArray): NumericTypedArray {
  // @ts-ignore
  return new values.constructor(values) as NumericTypedArray;
}

function normalizeBands(
  rasters: Awaited<
    ReturnType<Awaited<ReturnType<typeof fromArrayBuffer>>["readRasters"]>
  >
): NumericTypedArray[] {
  if (ArrayBuffer.isView(rasters)) return [rasters as NumericTypedArray];

  return Array.from(rasters as ArrayLike<NumericTypedArray>);
}

function extractNoDataValue(metadata: RasterMetadataSnapshot): number | null {
  return toFiniteNumber(metadata.gdalNoData);
}

function normalizeGeoKeyNumber(value: number | number[] | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value) && typeof value[0] === "number") return value[0];
  return null;
}

function resolveRasterType(
  metadata: RasterMetadataSnapshot
): RasterGeoReference["rasterType"] {
  const rasterTypeCode = normalizeGeoKeyNumber(metadata.gtRasterTypeGeoKey);
  return rasterTypeCode === 2 ? "point" : "area";
}

function buildGeoReference(
  width: number,
  height: number,
  metadata: RasterMetadataSnapshot,
  fallbackBbox: [number, number, number, number]
): RasterGeoReference {
  const rasterType = resolveRasterType(metadata);
  const scale = metadata.modelPixelScale;
  const tiepoint = metadata.modelTiepoint;

  if (scale && scale.length >= 2 && tiepoint && tiepoint.length >= 6) {
    const [scaleXRaw, scaleYRaw] = scale;
    const [pixelX, pixelY, , worldX, worldY] = tiepoint;
    const scaleX = Math.abs(scaleXRaw);
    const scaleY = Math.abs(scaleYRaw);

    if (
      Number.isFinite(scaleX)
      && Number.isFinite(scaleY)
      && scaleX > 0
      && scaleY > 0
      && Number.isFinite(pixelX)
      && Number.isFinite(pixelY)
      && Number.isFinite(worldX)
      && Number.isFinite(worldY)
    ) {
      const edgeOffset = rasterType === "point" ? 0.5 : 0;
      const minLng = worldX - (pixelX + edgeOffset) * scaleX;
      const maxLat = worldY + (pixelY + edgeOffset) * scaleY;
      const maxLng = minLng + width * scaleX;
      const minLat = maxLat - height * scaleY;

      return {
        bbox: [minLng, minLat, maxLng, maxLat],
        pixelWidth: scaleX,
        pixelHeight: scaleY,
        rasterType,
        sourceCrsLabel: metadata.projectedCSTypeGeoKey
          ? `EPSG:${metadata.projectedCSTypeGeoKey}`
          : metadata.geographicTypeGeoKey
            ? `EPSG:${metadata.geographicTypeGeoKey}`
            : "Unknown CRS"
      };
    }
  }

  return {
    bbox: fallbackBbox,
    pixelWidth: (fallbackBbox[2] - fallbackBbox[0]) / width,
    pixelHeight: (fallbackBbox[3] - fallbackBbox[1]) / height,
    rasterType,
    sourceCrsLabel: metadata.projectedCSTypeGeoKey
      ? `EPSG:${metadata.projectedCSTypeGeoKey}`
      : metadata.geographicTypeGeoKey
        ? `EPSG:${metadata.geographicTypeGeoKey}`
        : "Unknown CRS"
  };
}

function buildMetadataSnapshot(
  image: Awaited<
    ReturnType<Awaited<ReturnType<typeof fromArrayBuffer>>["getImage"]>
  >
): RasterMetadataSnapshot {
  const fileDirectory = image.fileDirectory;
  const geoKeys = image.getGeoKeys();

  const bitsPerSampleRaw = fileDirectory.getValue("BitsPerSample");
  const bitsPerSample = Array.isArray(bitsPerSampleRaw)
    ? bitsPerSampleRaw
    : [Number(bitsPerSampleRaw ?? 0)];
  const sampleFormatRaw = fileDirectory.getValue("SampleFormat");

  return {
    bitsPerSample,
    sampleFormat: Array.isArray(sampleFormatRaw)
      ? sampleFormatRaw
      : sampleFormatRaw != null
        ? [Number(sampleFormatRaw)]
        : undefined,
    samplesPerPixel: image.getSamplesPerPixel(),
    photometricInterpretation: fileDirectory.getValue(
      "PhotometricInterpretation"
    ),
    modelPixelScale: fileDirectory.hasTag("ModelPixelScale")
      ? [...(fileDirectory.getValue("ModelPixelScale") as number[])]
      : undefined,
    modelTiepoint: fileDirectory.hasTag("ModelTiepoint")
      ? [...(fileDirectory.getValue("ModelTiepoint") as number[])]
      : undefined,
    modelTransformation: fileDirectory.hasTag("ModelTransformation")
      ? [...(fileDirectory.getValue("ModelTransformation") as number[])]
      : undefined,
    geoKeyDirectory: fileDirectory.hasTag("GeoKeyDirectory")
      ? [...(fileDirectory.getValue("GeoKeyDirectory") as number[])]
      : undefined,
    geoAsciiParams: fileDirectory.hasTag("GeoAsciiParams")
      ? String(fileDirectory.getValue("GeoAsciiParams"))
      : undefined,
    geoDoubleParams: fileDirectory.hasTag("GeoDoubleParams")
      ? [...(fileDirectory.getValue("GeoDoubleParams") as number[])]
      : undefined,
    geographicTypeGeoKey: geoKeys.GeographicTypeGeoKey,
    projectedCSTypeGeoKey: geoKeys.ProjectedCSTypeGeoKey,
    geogCitationGeoKey: geoKeys.GeogCitationGeoKey,
    gtCitationGeoKey: geoKeys.GTCitationGeoKey,
    gtModelTypeGeoKey: geoKeys.GTModelTypeGeoKey,
    gtRasterTypeGeoKey: geoKeys.GTRasterTypeGeoKey,
    gdalNoData: fileDirectory.hasTag("GDAL_NODATA")
      ? String(fileDirectory.getValue("GDAL_NODATA"))
      : undefined
  };
}

export async function loadTiffDataset(file: File): Promise<TiffRasterDataset> {
  const arrayBuffer = await file.arrayBuffer();
  const tiff = await fromArrayBuffer(arrayBuffer);
  const image = await tiff.getImage();

  const width = image.getWidth();
  const height = image.getHeight();
  const fallbackBbox = image.getBoundingBox() as [number, number, number, number];
  const metadata = buildMetadataSnapshot(image);
  const geo = buildGeoReference(width, height, metadata, fallbackBbox);
  const rasterValues = normalizeBands(await image.readRasters());
  const noDataValue = extractNoDataValue(metadata);

  if (
    !Number.isFinite(geo.bbox[0]) ||
    !Number.isFinite(geo.bbox[1]) ||
    !Number.isFinite(geo.bbox[2]) ||
    !Number.isFinite(geo.bbox[3])
  ) {
    throw new Error(
      "[tif_edit] 当前 TIFF 缺少可用的地理范围，无法在地图中回显。"
    );
  }

  return {
    fileName: file.name,
    width,
    height,
    bands: rasterValues.map((values, index) => ({
      index,
      label: `Band ${index + 1}`,
      values: cloneTypedArray(values)
    })),
    geo,
    metadata,
    noDataValue
  };
}

export function calculateBandStats(
  values: NumericTypedArray,
  noDataValue: number | null
): RasterValueStats {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let sum = 0;
  let count = 0;

  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    if (noDataValue != null && Math.abs(value - noDataValue) <= Number.EPSILON)
      continue;

    min = Math.min(min, value);
    max = Math.max(max, value);
    sum += value;
    count += 1;
  }

  if (count === 0) {
    return { min: 0, max: 0, mean: 0 };
  }

  return {
    min,
    max,
    mean: sum / count
  };
}

function resolveExportArrayType(dataset: TiffRasterDataset): {
  ctor: new (length: number) => GeoTiffTypedArray;
  values: NumericTypedArray[];
} {
  const [firstBand] = dataset.bands;
  if (!firstBand) throw new Error("[tif_edit] 当前没有可导出的波段数据。");

  const ctor = firstBand.values.constructor as new (
    length: number
  ) => GeoTiffTypedArray;
  for (const band of dataset.bands) {
    if (band.values.constructor !== firstBand.values.constructor) {
      throw new Error(
        "[tif_edit] 多波段数据类型不一致，当前导出器不支持混合像元类型。"
      );
    }
  }

  return {
    ctor,
    values: dataset.bands.map(band => band.values)
  };
}

function buildWriterMetadata(
  dataset: TiffRasterDataset
): GeotiffWriterMetadata {
  const safePixelScale = dataset.metadata.modelPixelScale ?? [
    Math.abs(dataset.geo.pixelWidth),
    Math.abs(dataset.geo.pixelHeight),
    0
  ];
  const edgeOffset = dataset.geo.rasterType === "point" ? 0.5 : 0;
  const safeTiepoint = dataset.metadata.modelTiepoint ?? [
    0,
    0,
    0,
    dataset.geo.bbox[0] + dataset.geo.pixelWidth * edgeOffset,
    dataset.geo.bbox[3] - dataset.geo.pixelHeight * edgeOffset,
    0
  ];
  const metadata: Record<string, unknown> = {
    width: dataset.width,
    height: dataset.height,
    BitsPerSample: dataset.metadata.bitsPerSample,
    SamplesPerPixel: dataset.bands.length,
    SampleFormat: dataset.metadata.sampleFormat,
    Compression: 1,
    PhotometricInterpretation: dataset.metadata.photometricInterpretation,
    ModelPixelScale: safePixelScale,
    ModelTiepoint: safeTiepoint,
    GeoKeyDirectory: dataset.metadata.geoKeyDirectory,
    GeoAsciiParams: dataset.metadata.geoAsciiParams,
    GeoDoubleParams: dataset.metadata.geoDoubleParams,
    GeographicTypeGeoKey: dataset.metadata.geographicTypeGeoKey,
    ProjectedCSTypeGeoKey: dataset.metadata.projectedCSTypeGeoKey,
    GeogCitationGeoKey: dataset.metadata.geogCitationGeoKey,
    GTCitationGeoKey: dataset.metadata.gtCitationGeoKey,
    GTModelTypeGeoKey: dataset.metadata.gtModelTypeGeoKey,
    GTRasterTypeGeoKey: dataset.metadata.gtRasterTypeGeoKey,
    GDAL_NODATA: dataset.metadata.gdalNoData
  };

  return Object.fromEntries(
    Object.entries(metadata).filter(([, value]) => value !== undefined)
  ) as GeotiffWriterMetadata;
}

export function exportTiffDataset(dataset: TiffRasterDataset): Blob {
  const { ctor, values } = resolveExportArrayType(dataset);
  const pixelsPerBand = dataset.width * dataset.height;
  const interleaved = new ctor(pixelsPerBand * values.length);

  for (let pixelIndex = 0; pixelIndex < pixelsPerBand; pixelIndex += 1) {
    for (let bandIndex = 0; bandIndex < values.length; bandIndex += 1) {
      interleaved[pixelIndex * values.length + bandIndex] =
        values[bandIndex][pixelIndex];
    }
  }

  const arrayBuffer = writeArrayBuffer(
    interleaved,
    buildWriterMetadata(dataset)
  );
  return new Blob([arrayBuffer], { type: "image/tiff" });
}
