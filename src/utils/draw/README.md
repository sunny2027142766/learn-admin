# smoothPolygon

基于 `maplibregl / xyzh-maplibre-gl` 的多边形平滑绘制封装。

这个封装现在分成三层：

- `buildSmoothPolygonGeoJSON`：只负责根据控制点生成平滑多边形 `GeoJSON`
- `mountSmoothPolygonLayer`：把生成结果直接挂到 MapLibre 的 `source/layer`
- `createSmoothPolygonDrawer`：提供钢笔式交互绘制能力，支持点击落点、鼠标移动预览、双击/右键闭合

如果你的核心诉求是“用户在地图上交互绘制，最后拿到 GeoJSON 数据”，直接使用 `createSmoothPolygonDrawer`。

## 设计目标

- 从 SDK 角度封装，而不是页面级临时逻辑
- 数据构建与地图渲染解耦
- 支持插值平滑，最终输出可直接用于 `GeoJSONSource`
- 支持更新和销毁，便于做业务二次封装

## 文件

- `src/utils/draw/smoothPolygon.ts`
- `src/utils/draw/index.ts`
- `src/utils/draw/example.ts`

## 核心能力

### 1. 生成平滑 GeoJSON

通过 Chaikin Corner Cutting 对闭合环进行平滑，并在平滑前做边插值采样。

默认策略：

- `samplesPerEdge = 6`
- `iterations = 3`
- `precision = 6`

这套默认值适合一般地图绘制场景，既能得到较平滑的边界，也不会让点数膨胀过快。

### 2. 直接挂载地图

生成 GeoJSON 后自动创建：

- `geojson source`
- `fill layer`
- `line layer`

并返回一个控制器：

- `getGeoJSON()`
- `update()`
- `destroy()`

### 3. 钢笔式交互绘制

适合你现在这个场景：

- 单击地图逐点落点
- 鼠标移动时实时预览边和面
- 双击闭合
- 或右键闭合
- 闭合后自动输出平滑后的最终 GeoJSON

## 推荐用法

如果是纯算法或服务端数据生成：

```ts
const geojson = buildSmoothPolygonGeoJSON(options).featureCollection;
```

如果是前端地图展示已有数据：

```ts
const controller = mountSmoothPolygonLayer(options);
```

如果是用户在地图上像钢笔一样绘制：

```ts
const drawer = createSmoothPolygonDrawer(options);
drawer.start();
```

## API

### `buildSmoothPolygonGeoJSON(options)`

#### 入参

```ts
interface SmoothPolygonBuildOptions<TProperties = Record<string, unknown>> {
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

type PolygonPointInput =
  | [number, number]
  | { lng?: number; lon?: number; lat: number };
```

#### 返回值

```ts
interface SmoothPolygonBuildResult<TProperties = Record<string, unknown>> {
  rawRing: [number, number][];
  smoothRing: [number, number][];
  feature: {
    type: 'Feature';
    id?: string | number;
    properties: TProperties;
    geometry: {
      type: 'Polygon';
      coordinates: [number, number][][];
    };
  };
  featureCollection: {
    type: 'FeatureCollection';
    features: Array<SmoothPolygonBuildResult<TProperties>['feature']>;
  };
  sourceData: SmoothPolygonBuildResult<TProperties>['featureCollection'];
  sourceOptions: {
    type: 'geojson';
    data: SmoothPolygonBuildResult<TProperties>['featureCollection'];
  };
}
```

#### 示例

```ts
import {buildSmoothPolygonGeoJSON} from '@/utils/draw';

const result = buildSmoothPolygonGeoJSON({
  points: [
    [113.91, 34.73],
    [114.12, 34.81],
    [114.36, 34.68],
    [114.27, 34.45],
    [114.01, 34.39],
  ],
  properties: {
    name: 'risk-area',
    level: 3,
  },
  interpolation: {
    enabled: true,
    samplesPerEdge: 8,
    iterations: 3,
  },
});

const geojson = result.featureCollection;
```

`geojson` 就是最终可直接落库、透传、回显或用于地图渲染的结果。

### `mountSmoothPolygonLayer(options)`

#### 入参

```ts
interface SmoothPolygonLayerOptions<TProperties = Record<string, unknown>>
  extends SmoothPolygonBuildOptions<TProperties> {
  map: MapLike;
  sourceId: string;
  fillLayerId?: string;
  lineLayerId?: string;
  beforeId?: string;
  style?: {
    fillColor?: string;
    fillOpacity?: number;
    fillOutlineColor?: string;
    lineColor?: string;
    lineWidth?: number;
    lineOpacity?: number;
  };
}
```

其中 `MapLike` 表示兼容 MapLibre
`getSource / addSource / getLayer / addLayer / setPaintProperty / removeLayer / removeSource`
这组方法的地图实例，`xyzh-maplibre-gl` 的 map 实例可直接传入。

#### 示例

```ts
import {mountSmoothPolygonLayer} from '@/utils/draw';

const controller = mountSmoothPolygonLayer({
  map,
  sourceId: 'risk-area-source',
  points: [
    [113.91, 34.73],
    [114.12, 34.81],
    [114.36, 34.68],
    [114.27, 34.45],
    [114.01, 34.39],
  ],
  interpolation: {
    enabled: true,
    samplesPerEdge: 10,
    iterations: 4,
  },
  style: {
    fillColor: '#ef4444',
    fillOpacity: 0.28,
    lineColor: '#b91c1c',
    lineWidth: 2.5,
  },
});

const latestGeoJSON = controller.getGeoJSON();
```

更新：

```ts
controller.update({
  points: [
    [113.91, 34.73],
    [114.18, 34.88],
    [114.41, 34.62],
    [114.22, 34.36],
  ],
  interpolation: {
    enabled: true,
    samplesPerEdge: 12,
    iterations: 4,
  },
});
```

销毁：

```ts
controller.destroy();
```

### `createSmoothPolygonDrawer(options)`

这是交互绘制入口。

#### 入参

```ts
interface SmoothPolygonDrawOptions<TProperties = Record<string, unknown>> {
  map: MapLike;
  sourceId: string;
  fillLayerId?: string;
  lineLayerId?: string;
  vertexLayerId?: string;
  beforeId?: string;
  style?: {
    fillColor?: string;
    fillOpacity?: number;
    fillOutlineColor?: string;
    lineColor?: string;
    lineWidth?: number;
    lineOpacity?: number;
    vertexColor?: string;
    vertexRadius?: number;
  };
  buildOptions?: Omit<SmoothPolygonBuildOptions<TProperties>, 'points'>;
  interaction?: {
    enableClick?: boolean;
    enableMouseMove?: boolean;
    finishOnDoubleClick?: boolean;
    finishOnRightClick?: boolean;
    closePointMinCount?: number;
    disableMapDoubleClickZoom?: boolean;
  };
  onChange?: (state) => void;
  onFinish?: (result) => void;
  onCancel?: () => void;
}
```

#### 返回值

```ts
interface SmoothPolygonDrawer<TProperties = Record<string, unknown>> {
  start(): void;

  stop(): void;

  addPoint(point: [number, number] | { lng?: number; lon?: number; lat: number }): void;

  setPreviewPoint(point: [number, number] | { lng?: number; lon?: number; lat: number } | null): void;

  undo(): void;

  finish(): SmoothPolygonBuildResult<TProperties>;

  cancel(): void;

  clear(): void;

  getState(): SmoothPolygonDrawState<TProperties>;

  getGeoJSON(): SmoothPolygonBuildResult<TProperties>['featureCollection'] | null;

  destroy(): void;
}
```

#### 最小示例

```ts
import {createSmoothPolygonDrawer} from '@/utils/draw';

const drawer = createSmoothPolygonDrawer({
  map,
  sourceId: 'polygon-draw-source',
  buildOptions: {
    properties: {
      businessType: 'risk-area',
    },
    interpolation: {
      enabled: true,
      samplesPerEdge: 8,
      iterations: 3,
    },
  },
  onFinish: (result) => {
    console.log('最终 GeoJSON', result.featureCollection);
  },
});

drawer.start();
```

#### Vue 页面接入示例

完整示例见 [example.ts](example.ts)
这个示例封装了：

- `startDraw()`
- `undoDrawPoint()`
- `finishDraw()`
- `cancelDraw()`
- `finalGeoJSON`

#### 交互行为

- 单击：新增一个控制点
- 鼠标移动：预览当前边和预览面
- 双击：闭合并结束绘制
- 右键：闭合并结束绘制
- `undo()`：撤销上一个控制点
- `cancel()`：取消当前绘制并清空

#### 在业务里拿最终 GeoJSON

```ts
const drawer = createSmoothPolygonDrawer({
  map,
  sourceId: 'polygon-draw-source',
  buildOptions: {
    interpolation: {
      enabled: true,
      samplesPerEdge: 10,
      iterations: 4,
    },
  },
  onFinish: (result) => {
    const geojson = result.featureCollection;
    submitPolygon(geojson);
  },
});

drawer.start();
```

或者在外部主动结束：

```ts
const result = drawer.finish();
const geojson = result.featureCollection;
```

## 参数建议

### `samplesPerEdge`

表示每条边预插值后的采样密度。

- 值越大，生成的曲面越细腻
- 值越大，最终 GeoJSON 点数越多
- 一般建议 `4 ~ 12`

### `iterations`

表示 Chaikin 平滑迭代次数。

- `2 ~ 4` 通常就够用
- 迭代过高会让轮廓变得过圆，偏离原始控制点

### `precision`

经纬度小数位保留位数，默认 `6`。

- `6` 对地图场景通常足够
- 如果要进一步压缩数据体积，可考虑 `5`

## 输出 GeoJSON 说明

最终返回的是标准 `Polygon FeatureCollection`：

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {},
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [
              lng,
              lat
            ],
            [
              lng,
              lat
            ],
            [
              lng,
              lat
            ]
          ]
        ]
      }
    }
  ]
}
```

如果你只需要“绘制完成后的 GeoJSON 数据”，取：

```ts
const geojson = buildSmoothPolygonGeoJSON(options).featureCollection;
```

## 实现说明

- 外环和内环都会自动闭合
- 至少需要 3 个不同点位
- 平滑算法为闭环 Chaikin
- 平滑前会先进行边插值，避免曲线采样过稀
- 输出结果可直接给 `map.addSource(..., { type: 'geojson', data })`

## 钢笔绘制建议

- 一般保留默认的 `finishOnDoubleClick = true`
- 如果业务里右键有别的菜单，可以把 `finishOnRightClick` 设为 `false`
- 平滑面建议 `samplesPerEdge = 6 ~ 10`，`iterations = 2 ~ 4`
- 如果想更贴近原始折线，降低 `iterations`
