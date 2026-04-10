import { onBeforeUnmount, ref } from 'vue';
import type { MapLike, PolygonFeatureCollection, SmoothPolygonDrawer } from './smoothPolygon';
import { createSmoothPolygonDrawer } from './smoothPolygon';

interface UsePolygonDrawExampleOptions {
  map: MapLike;
}

interface PolygonBusinessProperties extends Record<string, unknown> {
  name: string;
  scene: string;
}

export function usePolygonDrawExample(options: UsePolygonDrawExampleOptions) {
  const drawing = ref(false);
  const vertexCount = ref(0);
  const finalGeoJSON = ref<PolygonFeatureCollection<PolygonBusinessProperties> | null>(null);

  let drawer: SmoothPolygonDrawer<PolygonBusinessProperties> | null = null;

  const ensureDrawer = () => {
    if (drawer)
      return drawer;

    drawer = createSmoothPolygonDrawer<PolygonBusinessProperties>({
      map: options.map,
      sourceId: 'example-smooth-polygon-draw',
      style: {
        fillColor: '#0f766e',
        fillOpacity: 0.24,
        fillOutlineColor: '#0f766e',
        lineColor: '#115e59',
        lineWidth: 2,
        lineOpacity: 0.95,
        vertexColor: '#14b8a6',
        vertexRadius: 5,
      },
      buildOptions: {
        properties: {
          name: '示例面',
          scene: 'polygon-draw-example',
        },
        interpolation: {
          enabled: true,
          samplesPerEdge: 8,
          iterations: 3,
        },
        precision: 6,
      },
      interaction: {
        enableClick: true,
        enableMouseMove: true,
        finishOnDoubleClick: true,
        finishOnRightClick: true,
      },
      onChange: (state) => {
        drawing.value = state.isDrawing;
        vertexCount.value = state.points.length;
      },
      onFinish: (result) => {
        drawing.value = false;
        finalGeoJSON.value = result.featureCollection;
        console.log('[polygon-draw] finish geojson', result.featureCollection);
      },
      onCancel: () => {
        drawing.value = false;
        vertexCount.value = 0;
      },
    });

    return drawer;
  };

  const startDraw = () => {
    finalGeoJSON.value = null;
    vertexCount.value = 0;
    ensureDrawer().start();
  };

  const undoDrawPoint = () => {
    const instance = ensureDrawer();
    instance.undo();
    vertexCount.value = instance.getState().points.length;
  };

  const finishDraw = () => {
    const result = ensureDrawer().finish();
    finalGeoJSON.value = result.featureCollection;
    return result.featureCollection;
  };

  const cancelDraw = () => {
    ensureDrawer().cancel();
    finalGeoJSON.value = null;
  };

  const destroyDraw = () => {
    drawer?.destroy();
    drawer = null;
  };

  onBeforeUnmount(() => {
    destroyDraw();
  });

  return {
    drawing,
    vertexCount,
    finalGeoJSON,
    startDraw,
    undoDrawPoint,
    finishDraw,
    cancelDraw,
    destroyDraw,
  };
}

/**
 * 页面接入示意：
 *
 * const draw = usePolygonDrawExample({ map: mapInstance });
 *
 * <el-button @click="draw.startDraw">开始绘制</el-button>
 * <el-button @click="draw.undoDrawPoint">撤销一点</el-button>
 * <el-button @click="draw.finishDraw">完成绘制</el-button>
 * <el-button @click="draw.cancelDraw">取消绘制</el-button>
 *
 * draw.finalGeoJSON.value 即最终 GeoJSON。
 */
