<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { useDraggable } from "@vueuse/core";
import { useTiffEditWidget } from "./useTiffEditWidget";

defineOptions({
  name: "TiffEditWidget"
});

const emit = defineEmits<{
  close: [];
}>();

const activeTab = ref("data");
const panelRef = ref<HTMLElement | null>(null);
const handleRef = ref<HTMLElement | null>(null);

const { x, y } = useDraggable(panelRef, {
  handle: handleRef,
  initialValue: { x: 12, y: 12 },
  preventDefault: true
});

onMounted(() => {
  nextTick(() => {
    const toolbar = document.querySelector(".maplibre-toolbar");
    const shell = panelRef.value;
    if (!(toolbar instanceof HTMLElement) || !shell)
      return;

    const toolbarRect = toolbar.getBoundingClientRect();
    x.value = Math.round(toolbarRect.left);
    y.value = Math.round(toolbarRect.bottom + 10);
  });
});

const panelStyle = computed(() => ({
  left: `${x.value}px`,
  top: `${y.value}px`
}));

const {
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
  minPrecisionZoom,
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
} = useTiffEditWidget();
</script>

<template>
  <div ref="panelRef" class="tiff-widget-shell" :style="panelStyle">
    <div ref="handleRef" class="panel-header">
      <div>
        <div class="panel-kicker">GeoTIFF Edit</div>
        <div class="panel-title">TIFF 曲面编辑</div>
        <div class="panel-subtitle">真实像元格网显示，先检查像元，再预览命中集合，最后确认写入 TIFF。</div>
      </div>
      <div class="panel-actions">
        <el-tag size="small" type="success">当前地图</el-tag>
        <button class="close-button" type="button" @click="emit('close')">
          ×
        </button>
      </div>
    </div>

    <div class="panel-body">
      <el-tabs v-model="activeTab" stretch>
        <el-tab-pane label="数据" name="data">
          <div class="section">
            <div class="section-title">导入</div>
            <el-upload
              drag
              action="#"
              :auto-upload="false"
              :show-file-list="false"
              accept=".tif,.tiff"
              :on-change="handleUploadChange"
            >
              <div class="upload-title">拖入或选择 TIFF / GeoTIFF</div>
              <div class="upload-text">导入后会直接挂载到当前地图，并默认进入像元级精细编辑显示。</div>
            </el-upload>
            <div class="button-row">
              <el-button size="small" :disabled="!editorReady" @click="fitDataset">
                定位数据
              </el-button>
              <el-button
                size="small"
                :disabled="!editorReady"
                @click="resetRenderRange"
              >
                重置色带
              </el-button>
            </div>
          </div>

          <div v-if="dataset" class="section">
            <div class="section-title">概览</div>
            <div class="info-list">
              <div><span>文件</span><strong>{{ dataset.fileName }}</strong></div>
              <div><span>尺寸</span><strong>{{ dataset.width }} × {{ dataset.height }}</strong></div>
              <div><span>波段</span><strong>{{ dataset.bands.length }}</strong></div>
              <div><span>坐标系</span><strong>{{ dataset.geo.sourceCrsLabel }}</strong></div>
              <div><span>RasterType</span><strong>{{ dataset.geo.rasterType }}</strong></div>
            </div>
          </div>

          <div v-if="dataset" class="section">
            <div class="section-title">GeoTIFF 元数据</div>
            <div class="info-list metadata-list">
              <div>
                <span>ModelTiepoint</span>
                <strong>{{ dataset.metadata.modelTiepoint?.join(", ") || "--" }}</strong>
              </div>
              <div>
                <span>ModelPixelScale</span>
                <strong>{{ dataset.metadata.modelPixelScale?.join(", ") || "--" }}</strong>
              </div>
              <div>
                <span>GT_RasterTypeGeoKey</span>
                <strong>
                  {{
                    Array.isArray(dataset.metadata.gtRasterTypeGeoKey)
                      ? dataset.metadata.gtRasterTypeGeoKey.join(", ")
                      : dataset.metadata.gtRasterTypeGeoKey ?? "--"
                  }}
                </strong>
              </div>
              <div>
                <span>ModelTransformation</span>
                <strong>
                  {{ dataset.metadata.modelTransformation?.join(", ") || "--" }}
                </strong>
              </div>
            </div>
          </div>

          <div v-if="dataset" class="section">
            <div class="section-title">渲染</div>
            <div class="field inline-field">
              <span>像元格网显示</span>
              <el-switch
                v-model="cellGridMode"
                @change="syncCellGridMode"
              />
            </div>
            <div class="tip">
              当前缩放：{{ currentZoom.toFixed(2) }}，像元级编辑最小缩放：{{ minPrecisionZoom }}
            </div>
            <div v-if="!precisionModeReady" class="warning-tip">
              当前处于概览层级，只建议浏览和定位。请继续放大后再进行像元级检查和编辑。
            </div>
            <div class="field">
              <span>波段</span>
              <el-select
                v-model="activeBandIndex"
                size="small"
                @change="handleBandChange"
              >
                <el-option
                  v-for="band in dataset.bands"
                  :key="band.index"
                  :label="band.label"
                  :value="band.index"
                />
              </el-select>
            </div>
            <div class="field">
              <span>透明度</span>
              <el-slider
                v-model="renderOpacity"
                :min="0.1"
                :max="1"
                :step="0.05"
                @change="syncRenderOptions"
              />
            </div>
            <div class="field-grid">
              <div class="field">
                <span>最小值</span>
                <el-input-number
                  v-model="renderMin"
                  size="small"
                  :step="1"
                  @change="syncRenderOptions"
                />
              </div>
              <div class="field">
                <span>最大值</span>
                <el-input-number
                  v-model="renderMax"
                  size="small"
                  :step="1"
                  @change="syncRenderOptions"
                />
              </div>
            </div>
            <div class="stats">
              <div>最小值：{{ formatNumber(currentBandStats.min) }}</div>
              <div>最大值：{{ formatNumber(currentBandStats.max) }}</div>
              <div>均值：{{ formatNumber(currentBandStats.mean) }}</div>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="编辑" name="edit">
          <div v-if="dataset" class="section">
            <div class="section-title">工具</div>
            <div class="field">
              <span>模式</span>
              <el-radio-group
                v-model="toolMode"
                size="small"
                @change="handleToolModeChange"
              >
                <el-radio-button label="inspect">查看</el-radio-button>
                <el-radio-button label="brush">笔刷</el-radio-button>
                <el-radio-button label="polygon">曲面</el-radio-button>
              </el-radio-group>
            </div>
            <div class="field">
              <span>目标值</span>
              <el-input-number v-model="targetValue" size="small" :step="1" />
            </div>
            <div v-if="!precisionModeReady" class="warning-tip">
              当前缩放不足，检查、曲面预览和像元写入已限制为只读浏览模式。
            </div>

            <template v-if="toolMode === 'brush'">
              <div class="field">
                <span>笔刷形状</span>
                <el-radio-group v-model="brushShape" size="small">
                  <el-radio-button label="circle">圆形</el-radio-button>
                  <el-radio-button label="square">方形</el-radio-button>
                </el-radio-group>
              </div>
              <div class="field-grid">
                <div class="field">
                  <span>半径</span>
                  <el-input-number
                    v-model="brushRadius"
                    size="small"
                    :min="1"
                    :max="40"
                  />
                </div>
                <div class="field">
                  <span>强度</span>
                  <el-slider
                    v-model="brushStrength"
                    :min="0.1"
                    :max="1"
                    :step="0.05"
                  />
                </div>
              </div>
              <div class="tip">按住鼠标左键连续涂抹，周边像元会平滑过渡到目标值。</div>
            </template>

            <template v-if="toolMode === 'polygon'">
              <div class="field inline-field">
                <span>边界平滑</span>
                <el-switch v-model="polygonInterpolation" />
              </div>
              <div class="button-row">
                <el-button
                  size="small"
                  type="primary"
                  :disabled="polygonDrawing || !precisionModeReady"
                  @click="startPolygonDraw"
                >
                  开始描绘曲面
                </el-button>
                <el-button
                  size="small"
                  :disabled="!polygonDrawing"
                  @click="undoPolygonPoint"
                >
                  回退轨迹
                </el-button>
                <el-button
                  size="small"
                  :disabled="!polygonDrawing"
                  @click="finishPolygonDraw"
                >
                  立即闭合
                </el-button>
                <el-button
                  size="small"
                  :disabled="!polygonDrawing"
                  @click="cancelPolygonDraw"
                >
                  取消
                </el-button>
              </div>
              <div class="tip">
                点击开始后，按住鼠标在地图上自由描边，松开后只会生成“待修改像元预览”，不会立即写值。
              </div>
            </template>
          </div>

          <div v-if="dataset" class="section">
            <div class="section-title">修改预览</div>
            <div class="stats">
              <div>待提交像元：{{ pendingAffectedCount }}</div>
              <div>最近已写入像元：{{ lastAffectedCount }}</div>
            </div>
            <div class="button-row">
              <el-button
                size="small"
                type="success"
                :disabled="pendingAffectedCount === 0 || !precisionModeReady"
                @click="applyPendingPolygonEdit"
              >
                确认写入
              </el-button>
              <el-button
                size="small"
                :disabled="pendingAffectedCount === 0"
                @click="clearPendingPolygonEdit"
              >
                清除预览
              </el-button>
            </div>
            <div class="tip">
              蓝色框为当前检查像元，绿色网格为本次曲面实际命中的像元集合。
            </div>
          </div>

          <div v-if="dataset" class="section">
            <div class="section-title">检查</div>
            <div class="stats">
              <div>像元：{{ inspectState.pixelText }}</div>
              <div>经纬度：{{ inspectState.lngLatText }}</div>
              <div>当前值：{{ inspectState.valueText }}</div>
            </div>
            <div v-if="!precisionModeReady" class="tip">
              低缩放层级下不提供精确像元检查，请放大后再查看真实像元值。
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="历史" name="history">
          <div v-if="dataset" class="section">
            <div class="section-title">历史与导出</div>
            <div class="button-row">
              <el-button size="small" :disabled="!canUndo" @click="undoEdit">
                撤销
              </el-button>
              <el-button size="small" :disabled="!canRedo" @click="redoEdit">
                重做
              </el-button>
              <el-button
                size="small"
                type="success"
                :disabled="!editorReady"
                @click="exportCurrentTiff"
              >
                导出 TIFF
              </el-button>
            </div>
            <div class="stats">
              <div>撤销深度：{{ undoDepth }}</div>
              <div>重做深度：{{ redoDepth }}</div>
              <div>最近影响像元：{{ lastAffectedCount }}</div>
              <div>当前预览像元：{{ pendingAffectedCount }}</div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tiff-widget-shell {
  position: fixed;
  width: min(340px, calc(100vw - 24px));
  height: min(560px, calc(100vh - 104px));
  max-height: calc(100vh - 104px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border: 1px solid rgb(15 23 42 / 10%);
  border-radius: 18px;
  background: rgb(255 255 255 / 92%);
  box-shadow: 0 18px 48px rgb(15 23 42 / 18%);
  backdrop-filter: blur(18px);
}

.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 14px 12px;
  cursor: move;
  user-select: none;
  background: linear-gradient(135deg, rgb(240 253 250 / 92%) 0%, rgb(236 253 245 / 88%) 100%);
  border-bottom: 1px solid rgb(15 23 42 / 8%);
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.close-button {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: #334155;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.panel-kicker {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #0f766e;
}

.panel-title {
  margin-top: 4px;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}

.panel-subtitle {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: #64748b;
}

.panel-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 12px 14px;
}

.section {
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
}

.section + .section {
  margin-top: 10px;
}

.section-title {
  font-size: 13px;
  font-weight: 700;
  color: #334155;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.inline-field {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.info-list,
.stats {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
  font-size: 12px;
  color: #475569;
}

.info-list div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.info-list strong {
  color: #0f172a;
  text-align: right;
  word-break: break-all;
}

.metadata-list strong {
  font-family: Consolas, "Courier New", monospace;
  font-size: 11px;
  line-height: 1.5;
}

.upload-title {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.upload-text,
.tip {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: #64748b;
}

.warning-tip {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #fff7ed;
  color: #c2410c;
  font-size: 12px;
  line-height: 1.6;
}

:deep(.el-tabs__header) {
  margin: 0;
}

:deep(.el-tabs__nav-wrap) {
  padding-top: 8px;
}

:deep(.el-tabs__content) {
  padding-top: 12px;
}

:deep(.el-input-number),
:deep(.el-select) {
  width: 100%;
}

@media (max-width: 768px) {
  .tiff-widget-shell {
    width: min(320px, calc(100vw - 16px));
    height: min(520px, calc(100vh - 88px));
    max-height: calc(100vh - 88px);
  }

  .field-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .info-list div {
    flex-direction: column;
    gap: 4px;
  }

  .info-list strong {
    text-align: left;
  }
}
</style>
