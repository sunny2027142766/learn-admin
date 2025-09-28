<template>
  <div class="photo-upload">
    <el-button type="primary" @click="openCamera">拍照</el-button>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      capture="environment"
      style="display: none"
      @change="handleFileChange"
    />

    <div v-if="previewUrl" class="preview-box">
      <img :src="previewUrl" alt="预览" class="preview-img" />
      <div class="preview-actions">
        <el-button type="success" @click="confirmPhoto">确认</el-button>
        <el-button type="danger" @click="cancelPhoto">重拍</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const fileInput = ref<HTMLInputElement | null>(null);
const previewUrl = ref<string | null>(null);
const file = ref<File | null>(null);

const emit = defineEmits<{
  (e: "upload", file: File): void;
}>();

function openCamera() {
  fileInput.value?.click();
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files[0]) {
    file.value = target.files[0];
    previewUrl.value = URL.createObjectURL(file.value);
  }
}

function confirmPhoto() {
  if (!file.value) return;
  console.log(`[zcy]: file.value`, file.value);
  emit("upload", file.value);
  resetInput();
}

function cancelPhoto() {
  resetInput();
}

function resetInput() {
  if (fileInput.value) {
    fileInput.value.value = "";
  }
  file.value = null;
  previewUrl.value = null;
  // openCamera();
}
</script>

<style lang="scss" scoped>
.photo-upload {
  display: flex;
  flex-direction: column;
  align-items: center;

  .preview-box {
    margin-top: 16px;
    text-align: center;

    .preview-img {
      max-width: 100%;
      max-height: 300px;
      margin-bottom: 10px;
      border: 2px solid #dcdfe6;
      border-radius: 8px;
    }

    .preview-actions {
      display: flex;
      gap: 12px;
      justify-content: center;
    }
  }
}
</style>
