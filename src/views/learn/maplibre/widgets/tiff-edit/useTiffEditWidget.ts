import type { UploadFile, UploadFiles } from "element-plus";
import { ElMessage } from "element-plus";
import type { Map } from "maplibre-gl";
import { computed, onMounted, onUnmounted, reactive, ref, shallowRef } from "vue";
import type { SmoothPolygonDrawer } from "@/utils/draw";
import { createSmoothPolygonDrawer } from "@/utils/draw";
import type { BrushShape, RasterValueStats, TiffRasterDataset } from "./sdk";
import { TiffEditorSdk } from "./sdk";

type ToolMode = "inspect" | "brush" | "polygon";
type PointerEventLike = { lngLat?: { lng: number; lat: number } };
const MIN_PRECISION_ZOOM = 13;

function getMapInstance(): Map | null {
  return window.maplibre ?? null;
}

export function useTiffEditWidget() {
  const dataset = ref<TiffRasterDataset | null>(null);
  const editor = shallowRef<TiffEditorSdk | null>(null);

  const toolMode = ref<ToolMode>("inspect");
  const activeBandIndex = ref(0);
  const renderOpacity = ref(0.92);
  const renderMin = ref(0);
  const renderMax = ref(0);
  const currentBandStats = ref<RasterValueStats>({ min: 0, max: 0, mean: 0 });
  const targetValue = ref(0);

  const brushRadius = ref(4);
  const brushStrength = ref(0.85);
  const brushShape = ref<BrushShape>("circle");

  const polygonInterpolation = ref(true);
  const polygonDrawing = ref(false);
  const lastAffectedCount = ref(0);
  const pendingAffectedCount = ref(0);
  const cellGridMode = ref(true);

  const inspectState = reactive({
    pixelText: "--",
    lngLatText: "--",
    valueText: "--"
  });

  const canUndo = computed(() => editor.value?.canUndo() ?? false);
  const canRedo = computed(() => editor.value?.canRedo() ?? false);
  const undoDepth = computed(() => editor.value?.getUndoDepth() ?? 0);
  const redoDepth = computed(() => editor.value?.getRedoDepth() ?? 0);
  const editorReady = computed(() => !!editor.value && !!dataset.value);
  const currentZoom = ref(0);
  const precisionModeReady = computed(() => currentZoom.value >= MIN_PRECISION_ZOOM);

  let mapInstance: Map | null = null;
  let polygonDrawer: SmoothPolygonDrawer | null = null;
  let painting = false;

  function formatNumber(value: number | null | undefined): string {
    if (value == null || !Number.isFinite(value)) return "--";
    return value.toFixed(3);
  }

  function requireEditor(): TiffEditorSdk {
    if (!editor.value) throw new Error("[tif_edit] 当前还未初始化编辑器。");
    return editor.value;
  }

  function syncBandStats(): void {
    if (!editor.value) return;
    currentBandStats.value = editor.value.getBandStats(activeBandIndex.value);
  }

  function syncCellGridMode(): void {
    editor.value?.setCellGridMode(cellGridMode.value && precisionModeReady.value);
  }

  function syncMapPrecisionState(): void {
    currentZoom.value = mapInstance?.getZoom() ?? 0;
    syncCellGridMode();
  }

  function resetRenderRange(): void {
    if (!editor.value) return;

    const stats = editor.value.getBandStats(activeBandIndex.value);
    currentBandStats.value = stats;
    renderMin.value = stats.min;
    renderMax.value = stats.max;
    renderOpacity.value = 0.92;
    editor.value.updateRenderOptions({
      min: stats.min,
      max: stats.max,
      opacity: renderOpacity.value
    });
  }

  function syncRenderOptions(): void {
    if (!editor.value) return;
    editor.value.updateRenderOptions({
      min: renderMin.value,
      max: renderMax.value,
      opacity: renderOpacity.value
    });
    syncCellGridMode();
  }

  function handleBandChange(nextBandIndex: number): void {
    if (!editor.value) return;
    activeBandIndex.value = nextBandIndex;
    editor.value.setActiveBand(nextBandIndex);
    resetRenderRange();
  }

  function updateInspectInfo(lng?: number, lat?: number): void {
    if (!editor.value || !dataset.value || lng == null || lat == null) {
      editor.value?.updateInspectOverlay(null, null);
      inspectState.pixelText = "--";
      inspectState.lngLatText = "--";
      inspectState.valueText = "--";
      return;
    }

    if (!precisionModeReady.value) {
      editor.value?.updateInspectOverlay(null, null);
      inspectState.pixelText = "--";
      inspectState.lngLatText = "--";
      inspectState.valueText = "请继续放大";
      return;
    }

    const result = editor.value.updateInspectOverlay(lng, lat);
    if (!result) {
      inspectState.pixelText = "--";
      inspectState.lngLatText = "--";
      inspectState.valueText = "--";
      return;
    }

    inspectState.pixelText = `${result.pixel.x}, ${result.pixel.y}`;
    inspectState.lngLatText = `${result.lngLat[0].toFixed(5)}, ${result.lngLat[1].toFixed(5)}`;
    inspectState.valueText = formatNumber(result.value);
  }

  function ensurePolygonDrawer(): SmoothPolygonDrawer {
    if (!mapInstance) throw new Error("[tif_edit] 地图尚未完成初始化。");
    if (!precisionModeReady.value)
      throw new Error(`[tif_edit] 请将地图放大到 ${MIN_PRECISION_ZOOM.toFixed(0)} 级及以上后再进行像元级曲面编辑。`);
    if (polygonDrawer) return polygonDrawer;

    polygonDrawer = createSmoothPolygonDrawer({
      map: mapInstance as never,
      sourceId: "tif-edit-polygon-draw",
      buildOptions: {
        interpolation: {
          enabled: polygonInterpolation.value,
          samplesPerEdge: 10,
          iterations: 4
        }
      },
      style: {
        fillColor: "#14b8a6",
        fillOpacity: 0.18,
        fillOutlineColor: "#0f766e",
        lineColor: "#0f766e",
        lineWidth: 2.5,
        lineOpacity: 0.95,
        vertexColor: "#14b8a6",
        vertexRadius: 3
      },
      interaction: {
        enableClick: false,
        freehand: true,
        finishOnMouseUp: true,
        finishOnDoubleClick: false,
        finishOnRightClick: false,
        closePointMinCount: 3,
        minPointDistance: 0.00018
      },
      preview: {
        includePolygon: false,
        includeVertices: false
      },
      onFinish: result => {
        polygonDrawing.value = false;
        const coordinates = result.feature.geometry.coordinates[0] ?? [];
        const pending = requireEditor().previewPolygonSelection(coordinates);
        pendingAffectedCount.value = pending.affectedCount;
        updateInspectInfo();
        ElMessage.success(`已生成修改预览，共选中 ${pending.affectedCount} 个像元。`);
      },
      onCancel: () => {
        polygonDrawing.value = false;
      }
    });

    return polygonDrawer;
  }

  function startPolygonDraw(): void {
    if (!editorReady.value) return;
    if (!precisionModeReady.value) {
      ElMessage.warning(`请将地图放大到 ${MIN_PRECISION_ZOOM.toFixed(0)} 级及以上后再进行曲面编辑。`);
      return;
    }
    const drawer = ensurePolygonDrawer();
    drawer.destroy();
    polygonDrawer = null;
    ensurePolygonDrawer().start();
    polygonDrawing.value = true;
  }

  function undoPolygonPoint(): void {
    polygonDrawer?.undo();
  }

  function finishPolygonDraw(): void {
    polygonDrawer?.finish();
  }

  function cancelPolygonDraw(): void {
    polygonDrawer?.cancel();
    editor.value?.clearPendingSelection();
    pendingAffectedCount.value = 0;
  }

  function handleToolModeChange(nextMode: ToolMode): void {
    toolMode.value = nextMode;
    if (nextMode !== "polygon") cancelPolygonDraw();
  }

  function applyPendingPolygonEdit(): void {
    if (!editor.value) return;
    if (!precisionModeReady.value) {
      ElMessage.warning(`请将地图放大到 ${MIN_PRECISION_ZOOM.toFixed(0)} 级及以上后再确认写入。`);
      return;
    }
    const affected = editor.value.commitPendingSelection({
      value: targetValue.value
    });
    lastAffectedCount.value = affected;
    pendingAffectedCount.value = 0;
    updateInspectInfo();
    if (affected > 0)
      ElMessage.success(`已确认写入，共修改 ${affected} 个像元。`);
  }

  function clearPendingPolygonEdit(): void {
    editor.value?.clearPendingSelection();
    pendingAffectedCount.value = 0;
  }

  function applyBrushAt(lng: number, lat: number): void {
    if (!editor.value || !dataset.value || !precisionModeReady.value || toolMode.value !== "brush") return;

    const affected = editor.value.applyInterpolatedBrush(lng, lat, {
      radius: brushRadius.value,
      value: targetValue.value,
      strength: brushStrength.value,
      shape: brushShape.value
    });
    if (affected > 0) lastAffectedCount.value = affected;
  }

  function onMapMouseDown(event: PointerEventLike): void {
    if (toolMode.value !== "brush" || !event.lngLat) return;
    painting = true;
    applyBrushAt(event.lngLat.lng, event.lngLat.lat);
  }

  function onMapMouseMove(event: PointerEventLike): void {
    if (!event.lngLat) return;
    updateInspectInfo(event.lngLat.lng, event.lngLat.lat);
    if (painting) applyBrushAt(event.lngLat.lng, event.lngLat.lat);
  }

  function finishBrushPaint(): void {
    painting = false;
  }

  function undoEdit(): void {
    if (!editor.value) return;
    editor.value.clearPendingSelection();
    if (editor.value.undo()) lastAffectedCount.value = 0;
    pendingAffectedCount.value = 0;
    syncCellGridMode();
  }

  function redoEdit(): void {
    if (!editor.value) return;
    editor.value.clearPendingSelection();
    if (editor.value.redo()) lastAffectedCount.value = 0;
    pendingAffectedCount.value = 0;
    syncCellGridMode();
  }

  function fitDataset(): void {
    if (!dataset.value) return;
    editor.value?.fitBounds();
  }

  function downloadBlob(fileName: string, blob: Blob): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function exportCurrentTiff(): void {
    if (!editor.value || !dataset.value) return;
    const blob = editor.value.export();
    const nextName = dataset.value.fileName.replace(/\.tiff?$/i, "") || "edited";
    downloadBlob(`${nextName}-edited.tif`, blob);
    ElMessage.success("修改后的 TIFF 已生成。");
  }

  async function initializeDataset(file: File): Promise<void> {
    const loadedEditor = requireEditor();
    dataset.value = await loadedEditor.importFile(file);
    activeBandIndex.value = 0;
    syncBandStats();
    resetRenderRange();
    targetValue.value = currentBandStats.value.mean;
    lastAffectedCount.value = 0;
    pendingAffectedCount.value = 0;
    syncCellGridMode();
    updateInspectInfo();
  }

  async function handleUploadChange(
    uploadFile: UploadFile,
    _uploadFiles: UploadFiles
  ): Promise<void> {
    const raw = uploadFile.raw;
    if (!raw) {
      ElMessage.error("未获取到上传文件。");
      return;
    }

    try {
      await initializeDataset(raw);
      ElMessage.success(`已载入 ${raw.name}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "TIFF 载入失败";
      ElMessage.error(message);
    }
  }

  function bindMapEvents(map: Map): void {
    map.on("mousedown", onMapMouseDown);
    map.on("mousemove", onMapMouseMove);
    map.on("mouseup", finishBrushPaint);
    map.on("mouseleave", finishBrushPaint);
    map.on("zoomend", syncMapPrecisionState);
    map.on("moveend", syncMapPrecisionState);
    window.addEventListener("mouseup", finishBrushPaint);
  }

  function unbindMapEvents(map: Map): void {
    map.off("mousedown", onMapMouseDown);
    map.off("mousemove", onMapMouseMove);
    map.off("mouseup", finishBrushPaint);
    map.off("mouseleave", finishBrushPaint);
    map.off("zoomend", syncMapPrecisionState);
    map.off("moveend", syncMapPrecisionState);
    window.removeEventListener("mouseup", finishBrushPaint);
  }

  onMounted(() => {
    mapInstance = getMapInstance();
    if (!mapInstance) {
      ElMessage.error("当前地图未初始化，无法挂载 TIFF 编辑器。");
      return;
    }

    editor.value = new TiffEditorSdk(mapInstance);
    syncMapPrecisionState();
    syncCellGridMode();
    bindMapEvents(mapInstance);
  });

  onUnmounted(() => {
    finishBrushPaint();
    if (mapInstance) unbindMapEvents(mapInstance);
    polygonDrawer?.destroy();
    polygonDrawer = null;
    editor.value?.clearPendingSelection();
    editor.value?.destroy();
    editor.value = null;
    dataset.value = null;
    mapInstance = null;
  });

  return {
    dataset,
    toolMode,
    activeBandIndex,
    renderOpacity,
    renderMin,
    renderMax,
    currentBandStats,
    targetValue,
    brushRadius,
    brushStrength,
    brushShape,
    polygonInterpolation,
    polygonDrawing,
    lastAffectedCount,
    pendingAffectedCount,
    cellGridMode,
    currentZoom,
    precisionModeReady,
    minPrecisionZoom: MIN_PRECISION_ZOOM,
    inspectState,
    canUndo,
    canRedo,
    undoDepth,
    redoDepth,
    editorReady,
    formatNumber,
    resetRenderRange,
    syncRenderOptions,
    syncCellGridMode,
    handleBandChange,
    handleToolModeChange,
    startPolygonDraw,
    undoPolygonPoint,
    finishPolygonDraw,
    cancelPolygonDraw,
    applyPendingPolygonEdit,
    clearPendingPolygonEdit,
    undoEdit,
    redoEdit,
    fitDataset,
    exportCurrentTiff,
    handleUploadChange
  };
}
