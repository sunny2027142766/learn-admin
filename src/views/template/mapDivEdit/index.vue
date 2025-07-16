<script setup lang="ts">
import { ref, computed } from "vue";

interface Region {
  name: string;
  top: number;
  left: number;
  width: number;
  height: number;
  color: string;
}

const scale = ref(1);

const regions = ref<Region[]>([
  {
    name: "东坝头",
    top: 20,
    left: 18,
    width: 28,
    height: 20,
    color: "#3ABE3FCC"
  },
  {
    name: "古营",
    top: 0,
    left: 47,
    width: 49,
    height: 40,
    color: "#3ABE3FCC"
  },
  {
    name: "堌阳",
    top: 13,
    left: 97,
    width: 45,
    height: 27,
    color: "#3ABE3FCC"
  },
  {
    name: "孟寨",
    top: 5,
    left: 143,
    width: 24,
    height: 24,
    color: "#3ABE3FCC"
  },
  {
    name: "小宋",
    top: 30,
    left: 143,
    width: 24,
    height: 24,
    color: "#3ABE3FCC"
  },
  {
    name: "南彰",
    top: 24,
    left: 168,
    width: 25,
    height: 30,
    color: "#3ABE3FCC"
  },
  {
    name: "许河",
    top: 40,
    left: 194,
    width: 20,
    height: 30,
    color: "#3ABE3FCC"
  },
  {
    name: "三义寨",
    top: 41,
    left: 2,
    width: 32,
    height: 39,
    color: "#3ABE3FCC"
  },
  {
    name: "桐乡街道",
    top: 41,
    left: 35,
    width: 46,
    height: 15,
    color: "#3ABE3FCC"
  },
  {
    name: "兰阳街道",
    top: 57,
    left: 35,
    width: 46,
    height: 15,
    color: "#3ABE3FCC"
  },
  {
    name: "惠安街道",
    top: 73,
    left: 35,
    width: 46,
    height: 17,
    color: "#3ABE3FCC"
  },
  {
    name: "红庙",
    top: 41,
    left: 82,
    width: 40,
    height: 31,
    color: "#3ABE3FCC"
  },
  {
    name: "闫楼",
    top: 41,
    left: 123,
    width: 19,
    height: 13,
    color: "#3ABE3FCC"
  },
  {
    name: "葡萄架",
    top: 55,
    left: 123,
    width: 33,
    height: 17,
    color: "#3ABE3FCC"
  },
  {
    name: "仪封",
    top: 73,
    left: 82,
    width: 55,
    height: 23,
    color: "#3ABE3FCC"
  },
  {
    name: "考城",
    top: 55,
    left: 157,
    width: 36,
    height: 27,
    color: "#3ABE3FCC"
  }
]);

const selectedName = ref<string | null>(null);

const selectedRegion = computed(() =>
  regions.value.find(r => r.name === selectedName.value)
);

function handleSelect(name: string) {
  selectedName.value = name;
}

function updateField(field: keyof Region, value: number) {
  const region = selectedRegion.value;
  if (region) {
    region[field] = value;
  }
}

const containerWidth = ref(215); // 默认宽度
const containerHeight = ref(100); // 默认高度

function copyToClipboard() {
  navigator.clipboard
    .writeText(JSON.stringify(regions.value, null, 2))
    .then(() => {
      alert("已复制到剪贴板！");
    });
}
</script>

<template>
  <div class="flex gap-4">
    <!-- 🗺 地图区域 -->
    <div
      class="relative bg-gray-100 border overflow-hidden"
      :style="{
        width: containerWidth + 'px',
        height: containerHeight + 'px'
      }"
    >
      <!-- 渲染区块 -->
      <div
        v-for="region in regions"
        :key="region.name"
        class="absolute cursor-pointer box-border m-1px text-black text-center flex items-center justify-center transition-all duration-200 hover:brightness-110 whitespace-nowrap"
        :style="{
          top: region.top * scale + 'px',
          left: region.left * scale + 'px',
          width: region.width * scale + 'px',
          height: region.height * scale + 'px',
          fontSize: 8 * scale + 'px',
          backgroundColor: region.color,
          border: region.name === selectedName ? '2px solid yellow' : 'none'
        }"
        :title="region.name"
        @click.stop="handleSelect(region.name)"
      >
        {{ region.name }}
      </div>
    </div>
    <!-- 🎛 编辑面板 -->
    <div class="w-[240px] bg-white border rounded shadow p-3 text-sm">
      <div class="font-bold text-gray-800 mb-2">地图容器设置</div>
      <label class="block mb-1"
        >宽度：
        <input v-model.number="containerWidth" type="number" class="input" />
      </label>
      <label class="block mb-2"
        >高度：
        <input v-model.number="containerHeight" type="number" class="input" />
      </label>

      <div class="font-bold text-gray-800 my-2">
        编辑 {{ selectedRegion?.name }}
      </div>

      <template v-if="selectedRegion">
        <label class="block mb-1"
          >Top:
          <input
            v-model.number="selectedRegion.top"
            type="number"
            class="input"
            @input="updateField('top', selectedRegion.top)"
          />
        </label>
        <label class="block mb-1"
          >Left:
          <input
            v-model.number="selectedRegion.left"
            type="number"
            class="input"
            @input="updateField('left', selectedRegion.left)"
          />
        </label>
        <label class="block mb-1"
          >Width:
          <input
            v-model.number="selectedRegion.width"
            type="number"
            class="input"
            @input="updateField('width', selectedRegion.width)"
          />
        </label>
        <label class="block mb-1"
          >Height:
          <input
            v-model.number="selectedRegion.height"
            type="number"
            class="input"
            @input="updateField('height', selectedRegion.height)"
          />
        </label>
        <label class="block mb-1"
          >Color:
          <input
            v-model="selectedRegion.color"
            type="color"
            @input="updateField('color', selectedRegion.color)"
          />
        </label>
      </template>
    </div>
    <!-- 区块数据展示区域 -->
    <div class="w-[240px] mt-4">
      <div class="font-bold mb-1">当前区块数据：</div>
      <el-button
        size="small"
        type="primary"
        class="mb-2"
        @click="copyToClipboard"
      >
        复制全部数据
      </el-button>
      <pre
        class="p-2 bg-gray-100 border rounded text-xs overflow-auto max-h-[300px]"
        style="white-space: pre-wrap; word-break: break-all"
        >{{ JSON.stringify(regions, null, 2) }}</pre
      >
    </div>
  </div>
</template>

<style scoped lang="scss">
.input {
  width: 100%;
  padding: 4px 6px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 13px;
}
</style>
