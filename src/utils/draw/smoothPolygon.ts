export type LngLatTuple = [number, number];

export interface PolygonGeometry {
  type: 'Polygon';
  coordinates: LngLatTuple[][];
}

export interface PolygonFeature<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  type: 'Feature';
  id?: string | number;
  properties: TProperties;
  geometry: PolygonGeometry;
}

export interface PolygonFeatureCollection<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  type: 'FeatureCollection';
  features: Array<PolygonFeature<TProperties>>;
}

export interface GeoJSONSourceLike {
  setData: (data: unknown) => void;
}

export interface GeoJSONSourceSpecificationLike<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  type: 'geojson';
  data: PolygonFeatureCollection<TProperties>;
}

export interface FillLayerSpecificationLike {
  id: string;
  type: 'fill';
  source: string;
  paint: Record<string, unknown>;
}

export interface LineLayerSpecificationLike {
  id: string;
  type: 'line';
  source: string;
  paint: Record<string, unknown>;
}

export interface CircleLayerSpecificationLike {
  id: string;
  type: 'circle';
  source: string;
  paint: Record<string, unknown>;
}

export interface MapLike {
  getSource: (id: string) => GeoJSONSourceLike | undefined;
  addSource: (id: string, source: GeoJSONSourceSpecificationLike) => void;
  getLayer: (id: string) => unknown;
  addLayer: (layer: FillLayerSpecificationLike | LineLayerSpecificationLike | CircleLayerSpecificationLike, beforeId?: string) => void;
  setPaintProperty: (layerId: string, name: string, value: unknown) => void;
  removeLayer: (id: string) => void;
  removeSource: (id: string) => void;
  on?: (type: string, listener: (event: unknown) => void) => void;
  off?: (type: string, listener: (event: unknown) => void) => void;
  doubleClickZoom?: {
    disable?: () => void;
    enable?: () => void;
  };
  dragPan?: {
    disable?: () => void;
    enable?: () => void;
  };
}

export interface LngLatPoint {
  lng?: number;
  lon?: number;
  lat: number;
}

export type PolygonPointInput = LngLatTuple | LngLatPoint;

export interface SmoothPolygonProperties {
  [key: string]: unknown;
}

export interface SmoothPolygonBuildOptions<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  points: PolygonPointInput[];
  holes?: PolygonPointInput[][];
  properties?: TProperties;
  featureId?: string | number;
  interpolation?: {
    enabled?: boolean;
    iterations?: number;
    samplesPerEdge?: number;
  };
  precision?: number;
}

export interface SmoothPolygonBuildResult<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  rawRing: LngLatTuple[];
  smoothRing: LngLatTuple[];
  feature: PolygonFeature<TProperties>;
  featureCollection: PolygonFeatureCollection<TProperties>;
  sourceData: PolygonFeatureCollection<TProperties>;
  sourceOptions: GeoJSONSourceSpecificationLike<TProperties>;
}

export interface SmoothPolygonLayerStyle {
  fillColor?: string;
  fillOpacity?: number;
  fillOutlineColor?: string;
  lineColor?: string;
  lineWidth?: number;
  lineOpacity?: number;
}

export interface SmoothPolygonLayerOptions<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>
  extends SmoothPolygonBuildOptions<TProperties> {
  map: MapLike;
  sourceId: string;
  fillLayerId?: string;
  lineLayerId?: string;
  beforeId?: string;
  style?: SmoothPolygonLayerStyle;
}

export interface SmoothPolygonLayerUpdateOptions<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>
  extends SmoothPolygonBuildOptions<TProperties> {
  style?: SmoothPolygonLayerStyle;
}

export interface SmoothPolygonLayerController<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  sourceId: string;
  fillLayerId: string;
  lineLayerId: string;
  getGeoJSON: () => PolygonFeatureCollection<TProperties>;
  update: (nextOptions: SmoothPolygonLayerUpdateOptions<TProperties>) => SmoothPolygonBuildResult<TProperties>;
  destroy: () => void;
}

export interface PolylineGeometry {
  type: 'LineString';
  coordinates: LngLatTuple[];
}

export interface PointGeometry {
  type: 'Point';
  coordinates: LngLatTuple;
}

export interface PolylineFeature<TProperties extends Record<string, unknown> = Record<string, unknown>> {
  type: 'Feature';
  properties: TProperties;
  geometry: PolylineGeometry;
}

export interface PointFeature<TProperties extends Record<string, unknown> = Record<string, unknown>> {
  type: 'Feature';
  properties: TProperties;
  geometry: PointGeometry;
}

export interface MixedFeatureCollection {
  type: 'FeatureCollection';
  features: Array<PolygonFeature | PolylineFeature | PointFeature>;
}

export interface SmoothPolygonDrawState<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  isDrawing: boolean;
  points: LngLatTuple[];
  previewPoint: LngLatTuple | null;
  previewFeatureCollection: MixedFeatureCollection;
  result: SmoothPolygonBuildResult<TProperties> | null;
}

export interface SmoothPolygonDrawOptions<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  map: MapLike;
  sourceId: string;
  fillLayerId?: string;
  lineLayerId?: string;
  vertexLayerId?: string;
  beforeId?: string;
  style?: SmoothPolygonLayerStyle & {
    vertexColor?: string;
    vertexRadius?: number;
  };
  buildOptions?: Omit<SmoothPolygonBuildOptions<TProperties>, 'points'>;
  interaction?: {
    enableClick?: boolean;
    enableMouseMove?: boolean;
    freehand?: boolean;
    finishOnMouseUp?: boolean;
    finishOnDoubleClick?: boolean;
    finishOnRightClick?: boolean;
    closePointMinCount?: number;
    disableMapDoubleClickZoom?: boolean;
    disableMapDragPan?: boolean;
    minPointDistance?: number;
  };
  onChange?: (state: SmoothPolygonDrawState<TProperties>) => void;
  onFinish?: (result: SmoothPolygonBuildResult<TProperties>) => void;
  onCancel?: () => void;
  preview?: {
    includePolygon?: boolean;
    includeVertices?: boolean;
  };
}

export interface SmoothPolygonDrawer<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties> {
  sourceId: string;
  fillLayerId: string;
  lineLayerId: string;
  vertexLayerId: string;
  start: () => void;
  stop: () => void;
  addPoint: (point: PolygonPointInput) => SmoothPolygonDrawState<TProperties>;
  setPreviewPoint: (point: PolygonPointInput | null) => SmoothPolygonDrawState<TProperties>;
  undo: () => SmoothPolygonDrawState<TProperties>;
  finish: () => SmoothPolygonBuildResult<TProperties>;
  cancel: () => void;
  clear: () => void;
  getState: () => SmoothPolygonDrawState<TProperties>;
  getGeoJSON: () => PolygonFeatureCollection<TProperties> | null;
  destroy: () => void;
}

const DEFAULT_INTERPOLATION = {
  enabled: true,
  iterations: 3,
  samplesPerEdge: 6,
} as const;

const DEFAULT_STYLE: Required<SmoothPolygonLayerStyle> = {
  fillColor: '#2563eb',
  fillOpacity: 0.22,
  fillOutlineColor: '#2563eb',
  lineColor: '#1d4ed8',
  lineWidth: 2,
  lineOpacity: 0.9,
};

const DEFAULT_DRAW_STYLE = {
  vertexColor: '#2563eb',
  vertexRadius: 5,
} as const;

const DEFAULT_DRAW_INTERACTION = {
  enableClick: true,
  enableMouseMove: true,
  freehand: false,
  finishOnMouseUp: true,
  finishOnDoubleClick: true,
  finishOnRightClick: true,
  closePointMinCount: 3,
  disableMapDoubleClickZoom: true,
  disableMapDragPan: true,
  minPointDistance: 0.00005,
} as const;

const DEFAULT_PREVIEW_OPTIONS = {
  includePolygon: true,
  includeVertices: true,
} as const;

function normalizePoint(point: PolygonPointInput): LngLatTuple {
  if (Array.isArray(point)) {
    const [lng, lat] = point;
    return [lng, lat];
  }

  const lng = point.lng ?? point.lon;
  if (lng == null)
    throw new Error('[smoothPolygon] 点位缺少 lng/lon 字段。');

  return [lng, point.lat];
}

function roundCoordinate(value: number, precision: number): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function roundRing(ring: LngLatTuple[], precision: number): LngLatTuple[] {
  return ring.map(([lng, lat]) => [roundCoordinate(lng, precision), roundCoordinate(lat, precision)]);
}

function ensureClosedRing(ring: LngLatTuple[]): LngLatTuple[] {
  if (ring.length === 0)
    return [];

  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1])
    return [...ring];

  return [...ring, first];
}

function removeDuplicatedClosingPoint(ring: LngLatTuple[]): LngLatTuple[] {
  if (ring.length < 2)
    return [...ring];

  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1])
    return ring.slice(0, -1);

  return [...ring];
}

function validateLinearRing(ring: LngLatTuple[], label: string): void {
  if (ring.length < 4)
    throw new Error(`[smoothPolygon] ${label} 至少需要 3 个不同点位。`);

  const uniqueCount = new Set(ring.slice(0, -1).map(([lng, lat]) => `${lng},${lat}`)).size;
  if (uniqueCount < 3)
    throw new Error(`[smoothPolygon] ${label} 至少需要 3 个不同点位。`);
}

function subdivideClosedRing(ring: LngLatTuple[], samplesPerEdge: number): LngLatTuple[] {
  const vertices = removeDuplicatedClosingPoint(ring);
  if (vertices.length < 3)
    return ensureClosedRing(vertices);

  const safeSamples = Math.max(1, Math.floor(samplesPerEdge));
  const result: LngLatTuple[] = [];

  for (let index = 0; index < vertices.length; index += 1) {
    const current = vertices[index];
    const next = vertices[(index + 1) % vertices.length];
    result.push(current);

    for (let step = 1; step < safeSamples; step += 1) {
      const t = step / safeSamples;
      result.push([
        current[0] + (next[0] - current[0]) * t,
        current[1] + (next[1] - current[1]) * t,
      ]);
    }
  }

  return ensureClosedRing(result);
}

function chaikinClosedRing(ring: LngLatTuple[]): LngLatTuple[] {
  const vertices = removeDuplicatedClosingPoint(ring);
  if (vertices.length < 3)
    return ensureClosedRing(vertices);

  const refined: LngLatTuple[] = [];
  for (let index = 0; index < vertices.length; index += 1) {
    const current = vertices[index];
    const next = vertices[(index + 1) % vertices.length];

    refined.push([
      current[0] * 0.75 + next[0] * 0.25,
      current[1] * 0.75 + next[1] * 0.25,
    ]);
    refined.push([
      current[0] * 0.25 + next[0] * 0.75,
      current[1] * 0.25 + next[1] * 0.75,
    ]);
  }

  return ensureClosedRing(refined);
}

function buildSmoothRing(points: PolygonPointInput[], options?: SmoothPolygonBuildOptions['interpolation'], precision = 6): {
  rawRing: LngLatTuple[];
  smoothRing: LngLatTuple[];
} {
  const rawRing = ensureClosedRing(points.map(normalizePoint));
  validateLinearRing(rawRing, '多边形外环');

  const mergedOptions = {
    ...DEFAULT_INTERPOLATION,
    ...options,
  };

  if (!mergedOptions.enabled) {
    return {
      rawRing: roundRing(rawRing, precision),
      smoothRing: roundRing(rawRing, precision),
    };
  }

  let smoothRing = subdivideClosedRing(rawRing, mergedOptions.samplesPerEdge);
  for (let index = 0; index < mergedOptions.iterations; index += 1)
    smoothRing = chaikinClosedRing(smoothRing);

  return {
    rawRing: roundRing(rawRing, precision),
    smoothRing: roundRing(smoothRing, precision),
  };
}

function buildHoleRings(
  holes: PolygonPointInput[][] | undefined,
  interpolation: SmoothPolygonBuildOptions['interpolation'],
  precision: number,
): LngLatTuple[][] {
  if (!holes?.length)
    return [];

  const mergedInterpolation = {
    ...DEFAULT_INTERPOLATION,
    ...interpolation,
  };

  return holes.map((hole, index) => {
    const ring = ensureClosedRing(hole.map(normalizePoint));
    validateLinearRing(ring, `多边形内环 ${index + 1}`);

    if (!mergedInterpolation.enabled)
      return roundRing(ring, precision);

    const { smoothRing } = buildSmoothRing(hole, mergedInterpolation, precision);
    return smoothRing;
  });
}

function pickBuildOptions<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>(
  options: SmoothPolygonBuildOptions<TProperties> | SmoothPolygonLayerOptions<TProperties> | SmoothPolygonLayerUpdateOptions<TProperties>,
): SmoothPolygonBuildOptions<TProperties> {
  return {
    points: options.points,
    holes: options.holes,
    properties: options.properties,
    featureId: options.featureId,
    interpolation: options.interpolation,
    precision: options.precision,
  };
}

function createFillLayer(layerId: string, sourceId: string, style?: SmoothPolygonLayerStyle): FillLayerSpecificationLike {
  const mergedStyle = { ...DEFAULT_STYLE, ...style };
  return {
    id: layerId,
    type: 'fill',
    source: sourceId,
    paint: {
      'fill-color': mergedStyle.fillColor,
      'fill-opacity': mergedStyle.fillOpacity,
      'fill-outline-color': mergedStyle.fillOutlineColor,
    },
  };
}

function createLineLayer(layerId: string, sourceId: string, style?: SmoothPolygonLayerStyle): LineLayerSpecificationLike {
  const mergedStyle = { ...DEFAULT_STYLE, ...style };
  return {
    id: layerId,
    type: 'line',
    source: sourceId,
    paint: {
      'line-color': mergedStyle.lineColor,
      'line-width': mergedStyle.lineWidth,
      'line-opacity': mergedStyle.lineOpacity,
    },
  };
}

function createVertexLayer(layerId: string, sourceId: string, style?: SmoothPolygonDrawOptions['style']): CircleLayerSpecificationLike {
  const mergedStyle = { ...DEFAULT_DRAW_STYLE, ...style };
  return {
    id: layerId,
    type: 'circle',
    source: sourceId,
    paint: {
      'circle-color': mergedStyle.vertexColor,
      'circle-radius': mergedStyle.vertexRadius,
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 1.5,
    },
  };
}

function createEmptyFeatureCollection(): MixedFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [],
  };
}

function toLineFeature(coordinates: LngLatTuple[]): PolylineFeature {
  return {
    type: 'Feature',
    properties: {
      role: 'outline',
    },
    geometry: {
      type: 'LineString',
      coordinates,
    },
  };
}

function toVertexFeatures(coordinates: LngLatTuple[]): PointFeature[] {
  return coordinates.map((coordinate, index) => ({
    type: 'Feature',
    properties: {
      role: 'vertex',
      index,
    },
    geometry: {
      type: 'Point',
      coordinates: coordinate,
    },
  }));
}

function toLngLatTuple(point: PolygonPointInput): LngLatTuple {
  return normalizePoint(point);
}

function getDistance(a: LngLatTuple, b: LngLatTuple): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return Math.sqrt(dx * dx + dy * dy);
}

function cross(o: LngLatTuple, a: LngLatTuple, b: LngLatTuple): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

function simplifyTrack(points: LngLatTuple[], minPointDistance: number): LngLatTuple[] {
  if (points.length <= 2)
    return [...points];

  const simplified: LngLatTuple[] = [points[0]];
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    const last = simplified[simplified.length - 1];
    if (getDistance(last, point) >= minPointDistance)
      simplified.push(point);
  }

  const tail = points[points.length - 1];
  const last = simplified[simplified.length - 1];
  if (tail && last && (tail[0] !== last[0] || tail[1] !== last[1]))
    simplified.push(tail);

  return simplified;
}

function buildConvexHull(points: LngLatTuple[]): LngLatTuple[] {
  const deduped = Array.from(
    new Map(points.map(point => [`${point[0]},${point[1]}`, point])).values(),
  );

  if (deduped.length <= 3)
    return deduped;

  const sorted = [...deduped].sort((a, b) => {
    if (a[0] === b[0])
      return a[1] - b[1];

    return a[0] - b[0];
  });

  const lower: LngLatTuple[] = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0)
      lower.pop();

    lower.push(point);
  }

  const upper: LngLatTuple[] = [];
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    const point = sorted[index];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0)
      upper.pop();

    upper.push(point);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function prepareFreehandPolygon(points: LngLatTuple[], minPointDistance: number): LngLatTuple[] {
  const simplified = simplifyTrack(points, minPointDistance);
  if (simplified.length < 3)
    return simplified;

  return buildConvexHull(simplified);
}

function buildPreviewFeatureCollection<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>(
  points: LngLatTuple[],
  previewPoint: LngLatTuple | null,
  buildOptions?: Omit<SmoothPolygonBuildOptions<TProperties>, 'points'>,
  previewOptions?: {
    includePolygon?: boolean;
    includeVertices?: boolean;
  },
): MixedFeatureCollection {
  const activePoints = previewPoint ? [...points, previewPoint] : [...points];
  const features: MixedFeatureCollection['features'] = [];
  const mergedPreview = {
    ...DEFAULT_PREVIEW_OPTIONS,
    ...previewOptions,
  };

  if (activePoints.length >= 2)
    features.push(toLineFeature(activePoints));

  if (mergedPreview.includePolygon && activePoints.length >= 3) {
    try {
      features.push(buildSmoothPolygonGeoJSON({
        ...buildOptions,
        points: activePoints,
      }).feature);
    }
    catch {
      // 预览阶段允许出现临时无效状态。
    }
  }

  if (mergedPreview.includeVertices)
    features.push(...toVertexFeatures(points));

  if (previewPoint) {
    features.push({
      type: 'Feature',
      properties: {
        role: 'preview-vertex',
      },
      geometry: {
        type: 'Point',
        coordinates: previewPoint,
      },
    });
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

function createStateSnapshot<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>(
  isDrawing: boolean,
  points: LngLatTuple[],
  previewPoint: LngLatTuple | null,
  buildOptions?: Omit<SmoothPolygonBuildOptions<TProperties>, 'points'>,
  previewOptions?: {
    includePolygon?: boolean;
    includeVertices?: boolean;
  },
  result: SmoothPolygonBuildResult<TProperties> | null = null,
): SmoothPolygonDrawState<TProperties> {
  return {
    isDrawing,
    points: [...points],
    previewPoint,
    previewFeatureCollection: buildPreviewFeatureCollection(points, previewPoint, buildOptions, previewOptions),
    result,
  };
}

function isLngLatLike(value: unknown): value is { lng: number; lat: number } {
  if (!value || typeof value !== 'object')
    return false;

  const record = value as Record<string, unknown>;
  return typeof record.lng === 'number' && typeof record.lat === 'number';
}

function extractEventLngLat(event: unknown): LngLatTuple | null {
  if (!event || typeof event !== 'object')
    return null;

  const record = event as Record<string, unknown>;
  if (isLngLatLike(record.lngLat))
    return [record.lngLat.lng, record.lngLat.lat];

  return null;
}

export function buildSmoothPolygonGeoJSON<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>(
  options: SmoothPolygonBuildOptions<TProperties>,
): SmoothPolygonBuildResult<TProperties> {
  const precision = options.precision ?? 6;
  const { rawRing, smoothRing } = buildSmoothRing(options.points, options.interpolation, precision);
  const holeRings = buildHoleRings(options.holes, options.interpolation, precision);

  const feature: PolygonFeature<TProperties> = {
    type: 'Feature',
    id: options.featureId,
    properties: (options.properties ?? {}) as TProperties,
    geometry: {
      type: 'Polygon',
      coordinates: [smoothRing, ...holeRings],
    },
  };

  const featureCollection: PolygonFeatureCollection<TProperties> = {
    type: 'FeatureCollection',
    features: [feature],
  };

  return {
    rawRing,
    smoothRing,
    feature,
    featureCollection,
    sourceData: featureCollection,
    sourceOptions: {
      type: 'geojson',
      data: featureCollection,
    },
  };
}

export function mountSmoothPolygonLayer<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>(
  options: SmoothPolygonLayerOptions<TProperties>,
): SmoothPolygonLayerController<TProperties> {
  const fillLayerId = options.fillLayerId ?? `${options.sourceId}-fill`;
  const lineLayerId = options.lineLayerId ?? `${options.sourceId}-line`;
  const { map } = options;
  let runtimeOptions: SmoothPolygonLayerOptions<TProperties> = { ...options };

  let current = buildSmoothPolygonGeoJSON(pickBuildOptions(runtimeOptions));

  const upsertSource = (data: PolygonFeatureCollection<TProperties>) => {
    const source = map.getSource(options.sourceId);
    if (source) {
      source.setData(data);
      return;
    }

    map.addSource(options.sourceId, {
      type: 'geojson',
      data,
    });
  };

  const upsertLayers = () => {
    if (!map.getLayer(fillLayerId))
      map.addLayer(createFillLayer(fillLayerId, options.sourceId, runtimeOptions.style), options.beforeId);

    if (!map.getLayer(lineLayerId))
      map.addLayer(createLineLayer(lineLayerId, options.sourceId, runtimeOptions.style), options.beforeId);
  };

  const syncLayerStyle = (style?: SmoothPolygonLayerStyle) => {
    const mergedStyle = { ...DEFAULT_STYLE, ...style };

    if (map.getLayer(fillLayerId)) {
      map.setPaintProperty(fillLayerId, 'fill-color', mergedStyle.fillColor);
      map.setPaintProperty(fillLayerId, 'fill-opacity', mergedStyle.fillOpacity);
      map.setPaintProperty(fillLayerId, 'fill-outline-color', mergedStyle.fillOutlineColor);
    }

    if (map.getLayer(lineLayerId)) {
      map.setPaintProperty(lineLayerId, 'line-color', mergedStyle.lineColor);
      map.setPaintProperty(lineLayerId, 'line-width', mergedStyle.lineWidth);
      map.setPaintProperty(lineLayerId, 'line-opacity', mergedStyle.lineOpacity);
    }
  };

  upsertSource(current.featureCollection);
  upsertLayers();

  return {
    sourceId: options.sourceId,
    fillLayerId,
    lineLayerId,
    getGeoJSON: () => current.featureCollection,
    update: nextOptions => {
      runtimeOptions = {
        ...runtimeOptions,
        ...nextOptions,
      };

      current = buildSmoothPolygonGeoJSON(pickBuildOptions(runtimeOptions));

      const source = map.getSource(options.sourceId);
      if (!source)
        throw new Error(`[smoothPolygon] 未找到 source: ${options.sourceId}`);

      source.setData(current.featureCollection);
      syncLayerStyle(runtimeOptions.style);
      return current;
    },
    destroy: () => {
      if (map.getLayer(lineLayerId))
        map.removeLayer(lineLayerId);

      if (map.getLayer(fillLayerId))
        map.removeLayer(fillLayerId);

      if (map.getSource(options.sourceId))
        map.removeSource(options.sourceId);
    },
  };
}

export function createSmoothPolygonDrawer<TProperties extends SmoothPolygonProperties = SmoothPolygonProperties>(
  options: SmoothPolygonDrawOptions<TProperties>,
): SmoothPolygonDrawer<TProperties> {
  const fillLayerId = options.fillLayerId ?? `${options.sourceId}-fill`;
  const lineLayerId = options.lineLayerId ?? `${options.sourceId}-line`;
  const vertexLayerId = options.vertexLayerId ?? `${options.sourceId}-vertex`;
  const interaction = {
    ...DEFAULT_DRAW_INTERACTION,
    ...options.interaction,
  };
  const preview = {
    ...DEFAULT_PREVIEW_OPTIONS,
    ...options.preview,
  };

  const { map } = options;
  let points: LngLatTuple[] = [];
  let previewPoint: LngLatTuple | null = null;
  let isDrawing = false;
  let result: SmoothPolygonBuildResult<TProperties> | null = null;
  let listenersBound = false;
  let isPointerDrawing = false;

  const emitChange = () => {
    const previewOptions = interaction.freehand && isDrawing
      ? {
          includePolygon: false,
          includeVertices: false,
        }
      : preview;
    const state = createStateSnapshot(
      isDrawing,
      points,
      previewPoint,
      options.buildOptions,
      previewOptions,
      result,
    );
    options.onChange?.(state);
    return state;
  };

  const setSourceData = (data: MixedFeatureCollection) => {
    const source = map.getSource(options.sourceId);
    if (source) {
      source.setData(data as unknown as PolygonFeatureCollection);
      return;
    }

    map.addSource(options.sourceId, {
      type: 'geojson',
      data: data as unknown as PolygonFeatureCollection,
    });
  };

  const ensureLayers = () => {
    if (!map.getLayer(fillLayerId))
      map.addLayer(createFillLayer(fillLayerId, options.sourceId, options.style), options.beforeId);

    if (!map.getLayer(lineLayerId))
      map.addLayer(createLineLayer(lineLayerId, options.sourceId, options.style), options.beforeId);

    if (!map.getLayer(vertexLayerId))
      map.addLayer(createVertexLayer(vertexLayerId, options.sourceId, options.style), options.beforeId);
  };

  const render = () => {
    const state = emitChange();
    setSourceData(state.previewFeatureCollection);
    ensureLayers();
    return state;
  };

  const clearRender = () => {
    setSourceData(createEmptyFeatureCollection());
    emitChange();
  };

  const handleClick = (event: unknown) => {
    if (interaction.freehand)
      return;

    const coordinate = extractEventLngLat(event);
    if (!coordinate || !isDrawing)
      return;

    drawer.addPoint(coordinate);
  };

  const handleMouseMove = (event: unknown) => {
    const coordinate = extractEventLngLat(event);
    if (!coordinate || !isDrawing)
      return;

    if (interaction.freehand && isPointerDrawing) {
      const lastPoint = points[points.length - 1];
      if (!lastPoint || getDistance(lastPoint, coordinate) >= interaction.minPointDistance) {
        points = [...points, coordinate];
      }
    }

    drawer.setPreviewPoint(coordinate);
  };

  const handleMouseDown = (event: unknown) => {
    if (!interaction.freehand || !isDrawing)
      return;

    const coordinate = extractEventLngLat(event);
    if (!coordinate)
      return;

    isPointerDrawing = true;
    points = [coordinate];
    previewPoint = coordinate;
    result = null;
    if (interaction.disableMapDragPan)
      map.dragPan?.disable?.();
    render();
  };

  const handleMouseUp = (event: unknown) => {
    if (!interaction.freehand || !isDrawing || !isPointerDrawing)
      return;

    const coordinate = extractEventLngLat(event);
    if (coordinate) {
      const lastPoint = points[points.length - 1];
      if (!lastPoint || getDistance(lastPoint, coordinate) >= interaction.minPointDistance / 2)
        points = [...points, coordinate];
    }

    isPointerDrawing = false;
    previewPoint = null;

    if (interaction.finishOnMouseUp && points.length >= interaction.closePointMinCount) {
      drawer.finish();
      return;
    }

    render();
  };

  const handleDoubleClick = (event: unknown) => {
    if (!isDrawing || !interaction.finishOnDoubleClick)
      return;

    const coordinate = extractEventLngLat(event);
    if (coordinate && points.length > 0) {
      const lastPoint = points[points.length - 1];
      if (lastPoint[0] !== coordinate[0] || lastPoint[1] !== coordinate[1])
        points = [...points, coordinate];
    }

    previewPoint = null;
    drawer.finish();
  };

  const handleContextMenu = (event: unknown) => {
    if (!isDrawing || !interaction.finishOnRightClick)
      return;

    const mouseEvent = event as { preventDefault?: () => void } | undefined;
    mouseEvent?.preventDefault?.();
    drawer.finish();
  };

  const bindListeners = () => {
    if (listenersBound || !map.on)
      return;

    if (interaction.enableClick)
      map.on('click', handleClick);

    if (interaction.freehand)
      map.on('mousedown', handleMouseDown);

    if (interaction.enableMouseMove)
      map.on('mousemove', handleMouseMove);

    if (interaction.freehand && interaction.finishOnMouseUp)
      map.on('mouseup', handleMouseUp);

    if (interaction.finishOnDoubleClick)
      map.on('dblclick', handleDoubleClick);

    if (interaction.finishOnRightClick)
      map.on('contextmenu', handleContextMenu);

    listenersBound = true;
  };

  const unbindListeners = () => {
    if (!listenersBound || !map.off)
      return;

    if (interaction.enableClick)
      map.off('click', handleClick);

    if (interaction.freehand)
      map.off('mousedown', handleMouseDown);

    if (interaction.enableMouseMove)
      map.off('mousemove', handleMouseMove);

    if (interaction.freehand && interaction.finishOnMouseUp)
      map.off('mouseup', handleMouseUp);

    if (interaction.finishOnDoubleClick)
      map.off('dblclick', handleDoubleClick);

    if (interaction.finishOnRightClick)
      map.off('contextmenu', handleContextMenu);

    listenersBound = false;
  };

  const drawer: SmoothPolygonDrawer<TProperties> = {
    sourceId: options.sourceId,
    fillLayerId,
    lineLayerId,
    vertexLayerId,
    start: () => {
      isDrawing = true;
      isPointerDrawing = false;
      points = [];
      previewPoint = null;
      result = null;
      bindListeners();
      if (interaction.disableMapDoubleClickZoom)
        map.doubleClickZoom?.disable?.();
      render();
    },
    stop: () => {
      isDrawing = false;
      isPointerDrawing = false;
      previewPoint = null;
      unbindListeners();
      if (interaction.disableMapDoubleClickZoom)
        map.doubleClickZoom?.enable?.();
      if (interaction.disableMapDragPan)
        map.dragPan?.enable?.();
      render();
    },
    addPoint: point => {
      points = [...points, toLngLatTuple(point)];
      previewPoint = null;
      result = null;
      return render();
    },
    setPreviewPoint: point => {
      previewPoint = point ? toLngLatTuple(point) : null;
      return render();
    },
    undo: () => {
      if (points.length > 0)
        points = points.slice(0, -1);

      result = null;
      return render();
    },
    finish: () => {
      if (interaction.freehand)
        points = prepareFreehandPolygon(points, interaction.minPointDistance);

      if (points.length < interaction.closePointMinCount)
        throw new Error(`[smoothPolygon] 至少需要 ${interaction.closePointMinCount} 个点才能闭合面。`);

      result = buildSmoothPolygonGeoJSON({
        ...options.buildOptions,
        points,
      });
      isDrawing = false;
      isPointerDrawing = false;
      previewPoint = null;
      unbindListeners();
      if (interaction.disableMapDoubleClickZoom)
        map.doubleClickZoom?.enable?.();
      if (interaction.disableMapDragPan)
        map.dragPan?.enable?.();
      setSourceData({
        type: 'FeatureCollection',
        features: [
          result.feature,
          toLineFeature(result.smoothRing),
          ...toVertexFeatures(points),
        ],
      });
      options.onFinish?.(result);
      emitChange();
      return result;
    },
    cancel: () => {
      isDrawing = false;
      isPointerDrawing = false;
      points = [];
      previewPoint = null;
      result = null;
      unbindListeners();
      if (interaction.disableMapDoubleClickZoom)
        map.doubleClickZoom?.enable?.();
      if (interaction.disableMapDragPan)
        map.dragPan?.enable?.();
      clearRender();
      options.onCancel?.();
    },
    clear: () => {
      isPointerDrawing = false;
      points = [];
      previewPoint = null;
      result = null;
      clearRender();
    },
    getState: () => createStateSnapshot(
      isDrawing,
      points,
      previewPoint,
      options.buildOptions,
      preview,
      result,
    ),
    getGeoJSON: () => result?.featureCollection ?? null,
    destroy: () => {
      unbindListeners();
      if (interaction.disableMapDoubleClickZoom)
        map.doubleClickZoom?.enable?.();
      if (interaction.disableMapDragPan)
        map.dragPan?.enable?.();

      if (map.getLayer(vertexLayerId))
        map.removeLayer(vertexLayerId);

      if (map.getLayer(lineLayerId))
        map.removeLayer(lineLayerId);

      if (map.getLayer(fillLayerId))
        map.removeLayer(fillLayerId);

      if (map.getSource(options.sourceId))
        map.removeSource(options.sourceId);
    },
  };

  setSourceData(createEmptyFeatureCollection());
  ensureLayers();

  return drawer;
}
