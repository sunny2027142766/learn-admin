<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";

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
    name: "东单头",
    top: 20,
    left: 18,
    width: 28,
    height: 20,
    color: "#3ABE3FCC"
  },
  {
    name: "夏营",
    top: 0,
    left: 47,
    width: 49,
    height: 40,
    color: "#3ABE3FCC"
  },
  {
    name: "朝阳",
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
    name: "桃乡街道",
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
    name: "仪台",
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

// 新增区域的表单数据
const newRegion = ref<Region>({
  name: "",
  top: 0,
  left: 0,
  width: 50,
  height: 30,
  color: "#3ABE3FCC"
});

// 删除选中的区域
function handleDelete() {
  if (selectedName.value) {
    const index = regions.value.findIndex(r => r.name === selectedName.value);
    if (index > -1) {
      regions.value.splice(index, 1);
      selectedName.value = null; // 清除选中状态
      ElMessage(`区域 "${selectedName.value}" 已删除！`);
    }
  } else {
    ElMessage("请先选择要删除的区域！");
  }
}

// 新增区域
function handleAdd() {
  // 验证区域名称是否为空
  if (!newRegion.value.name.trim()) {
    ElMessage("请输入区域名称！");
    return;
  }

  // 检查区域名称是否已存在
  const exists = regions.value.some(r => r.name === newRegion.value.name);
  if (exists) {
    ElMessage("区域名称已存在，请使用其他名称！");
    return;
  }

  // 添加新区域
  regions.value.push({ ...newRegion.value });

  // 重置表单
  newRegion.value = {
    name: "",
    top: 0,
    left: 0,
    width: 50,
    height: 30,
    color: "#3ABE3FCC"
  };

  ElMessage("新区域添加成功！");
}

// 快速添加区域（在地图上点击空白处）
async function handleMapClick(event: MouseEvent) {
  // 检查是否点击在现有区域上
  const target = event.target as HTMLElement;
  if (target.classList.contains("region-item")) {
    return; // 如果点击在区域上，不执行添加操作
  }

  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const x = Math.round((event.clientX - rect.left) / scale.value);
  const y = Math.round((event.clientY - rect.top) / scale.value);

  const regionName = await ElMessageBox({
    message: "请输入新区域的名称："
  });
  if (regionName && regionName.trim()) {
    // 检查名称是否已存在
    const exists = regions.value.some(r => r.name === regionName.trim());
    if (exists) {
      ElMessage("区域名称已存在，请使用其他名称！");
      return;
    }

    regions.value.push({
      name: regionName.trim(),
      top: y,
      left: x,
      width: 50,
      height: 30,
      color: "#3ABE3FCC"
    });

    ElMessage(`新区域 "${regionName}" 添加成功！`);
  }
}

const selectedName = ref<string | null>(null);

const selectedRegion = computed(() =>
  regions.value.find(r => r.name === selectedName.value)
);

function handleSelect(name: string) {
  selectedName.value = name;
}

function updateField(field: keyof Region, value: number | string) {
  const region = selectedRegion.value;
  if (region) {
    (region as any)[field] = value;
  }
}

const containerWidth = ref(215); // 默认宽度
const containerHeight = ref(100); // 默认高度

function copyToClipboard() {
  navigator.clipboard
    .writeText(JSON.stringify(regions.value, null, 2))
    .then(() => {
      ElMessage("已复制到剪贴板！");
    });
}
</script>

<template>
  <div class="flex gap-4">
    <!-- 🗺 地图区域 -->
    <div
      class="relative bg-gray-100 border overflow-hidden cursor-crosshair"
      :style="{
        width: containerWidth + 'px',
        height: containerHeight + 'px'
      }"
    >
      <!-- 渲染区域 -->
      <div
        v-for="region in regions"
        :key="region.name"
        class="region-item absolute cursor-pointer box-border m-1px text-black text-center flex items-center justify-center transition-all duration-200 hover:brightness-110 whitespace-nowrap"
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

      <label class="block mb-1">
        宽度：
        <input v-model.number="containerWidth" type="number" class="input" />
      </label>
      <label class="block mb-2">
        高度：
        <input v-model.number="containerHeight" type="number" class="input" />
      </label>

      <!-- 编辑选中区域 -->
      <div class="font-bold text-gray-800 my-2 border-t pt-2">
        编辑 {{ selectedRegion?.name || "未选中" }}
      </div>

      <template v-if="selectedRegion">
        <label class="block mb-1">
          Top:
          <input
            v-model.number="selectedRegion.top"
            type="number"
            class="input"
            @input="updateField('top', selectedRegion.top)"
          />
        </label>
        <label class="block mb-1">
          Left:
          <input
            v-model.number="selectedRegion.left"
            type="number"
            class="input"
            @input="updateField('left', selectedRegion.left)"
          />
        </label>
        <label class="block mb-1">
          Width:
          <input
            v-model.number="selectedRegion.width"
            type="number"
            class="input"
            @input="updateField('width', selectedRegion.width)"
          />
        </label>
        <label class="block mb-1">
          Height:
          <input
            v-model.number="selectedRegion.height"
            type="number"
            class="input"
            @input="updateField('height', selectedRegion.height)"
          />
        </label>
        <label class="block mb-2">
          Color:
          <input
            v-model="selectedRegion.color"
            type="color"
            class="w-full"
            @input="updateField('color', selectedRegion.color)"
          />
        </label>

        <button
          class="w-full bg-red-500 text-white px-3 py-2 rounded hover:bg-red-600"
          @click="handleDelete"
        >
          删除区域
        </button>
      </template>

      <div v-else class="text-gray-500 text-center py-4">
        请点击地图上的区域进行选择
      </div>
    </div>

    <!-- 🎛 新增面板 -->
    <div class="w-[240px] bg-white border rounded shadow p-3 text-sm">
      <!-- 新增区域 -->
      <div class="font-bold text-gray-800 my-2 pt-2">新增区域</div>
      <label class="block mb-1">
        名称：
        <input
          v-model="newRegion.name"
          type="text"
          class="input"
          placeholder="输入区域名称"
        />
      </label>
      <label class="block mb-1">
        Top:
        <input v-model.number="newRegion.top" type="number" class="input" />
      </label>
      <label class="block mb-1">
        Left:
        <input v-model.number="newRegion.left" type="number" class="input" />
      </label>
      <label class="block mb-1">
        Width:
        <input v-model.number="newRegion.width" type="number" class="input" />
      </label>
      <label class="block mb-1">
        Height:
        <input v-model.number="newRegion.height" type="number" class="input" />
      </label>
      <label class="block mb-2">
        Color:
        <input v-model="newRegion.color" type="color" class="w-full" />
      </label>
      <button
        class="w-full bg-green-500 text-white px-3 py-2 rounded hover:bg-green-600 mb-2"
        @click="handleAdd"
      >
        添加区域
      </button>
    </div>

    <!-- 区域数据展示区域 -->
    <div class="w-[240px] mt-4">
      <div class="font-bold mb-1">当前区域数据：</div>
      <button
        class="mb-2 bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
        @click="copyToClipboard"
      >
        复制全部数据
      </button>
      <pre
        class="p-2 bg-gray-100 border rounded text-xs overflow-auto max-h-[300px]"
        style=" word-break: break-all;white-space: pre-wrap"
        >{{ JSON.stringify(regions, null, 2) }}</pre
      >
    </div>
  </div>
</template>

<style scoped lang="scss">
.input {
  width: 100%;
  padding: 4px 6px;
  font-size: 13px;
  border: 1px solid #ccc;
  border-radius: 4px;
}

.region-item:hover {
  z-index: 10;
  transform: scale(1.02);
}
</style>
