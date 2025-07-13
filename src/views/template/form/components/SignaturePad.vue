<template>
  <div class="signature-input">
    <el-button @click="openPad" :disabled="modelValue.length >= max">
      点击签名
    </el-button>

    <div class="signature-preview-list">
      <div
        v-for="(img, index) in modelValue"
        :key="index"
        class="signature-preview"
        @mouseenter="hoverIndex = index"
        @mouseleave="hoverIndex = -1"
      >
        <img :src="img" alt="签名图片" />
        <el-icon
          v-if="hoverIndex === index"
          class="delete-icon"
          @click="remove(index)"
        >
          <CloseBold />
        </el-icon>
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      title="签名"
      width="500px"
      @open="initCanvas"
    >
      <div class="signature-area">
        <canvas ref="canvas" class="signature-canvas"></canvas>
      </div>
      <template #footer>
        <el-button @click="clear">重绘</el-button>
        <el-button @click="dialogVisible = false">返回</el-button>
        <el-button type="primary" @click="confirm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import SignaturePad from "signature_pad";
import { CloseBold } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";

const props = defineProps<{
  max?: number;
}>();

const modelValue = defineModel<string[]>();
const dialogVisible = ref(false);
const canvas = ref<HTMLCanvasElement | null>(null);
const signaturePad = ref<SignaturePad | null>(null);

const hoverIndex = ref(-1);
const max = props.max ?? 3;

const openPad = () => {
  dialogVisible.value = true;
};

const initCanvas = () => {
  if (!canvas.value) return;
  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  const width = 450,
    height = 200;
  canvas.value.width = width * ratio;
  canvas.value.height = height * ratio;
  canvas.value.getContext("2d")?.scale(ratio, ratio);
  canvas.value.style.width = width + "px";
  canvas.value.style.height = height + "px";
  signaturePad.value = new SignaturePad(canvas.value);
};

const clear = () => {
  signaturePad.value?.clear();
};

const confirm = () => {
  if (!signaturePad.value || signaturePad.value.isEmpty()) {
    ElMessage.warning("请签名后再确认");
    return;
  }
  const dataUrl = signaturePad.value.toDataURL();
  modelValue.value = [...modelValue.value, dataUrl].slice(0, max);
  dialogVisible.value = false;
};

const remove = (index: number) => {
  const newList = [...modelValue.value];
  newList.splice(index, 1);
  modelValue.value = newList;
};
</script>

<style lang="scss" scoped>
.signature-input {
  display: flex;
  flex-direction: column;
  gap: 10px;

  .signature-preview-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;

    .signature-preview {
      position: relative;
      width: 120px;
      height: 60px;
      border: 1px solid #ccc;
      border-radius: 4px;
      overflow: hidden;

      img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      .delete-icon {
        position: absolute;
        top: 4px;
        right: 4px;
        cursor: pointer;
        background: rgba(255, 255, 255, 0.9);
        border-radius: 50%;
      }
    }
  }

  .signature-area {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 10px;

    .signature-canvas {
      border: 1px solid #ccc;
      width: 100%;
      height: 200px;
    }
  }
}
</style>
