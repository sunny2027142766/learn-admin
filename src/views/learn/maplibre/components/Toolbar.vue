<script setup lang="ts">
import { ref, toRaw } from "vue";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { IWidget } from "../data/widgets";
import { addDialog } from "@/components/ReDialog";

defineProps<{
  tools: IWidget[];
}>();

const emit = defineEmits(["selectTool"]);
const activeTool = ref<string | null>(null);

const selectTool = (tool: any, title: string) => {
  activeTool.value = title;
  emit("selectTool", tool);
  // addDialog({
  //   title: title,
  //   draggable: true,
  //   modal: false,
  //   width: 300,
  //   alignCenter: true,
  //   closeOnClickModal: false,
  //   lockScroll: false,
  //   appendToBody: false,
  //   contentRenderer: () => tool,
  //   hideFooter: true,
  //   closeCallBack: () => {
  //     activeTool.value = null;
  //   }
  // });
};
</script>

<template>
  <div
    class="absolute top-3 left-3 flex gap-2 p-2 bg-white/90 backdrop-blur-md rounded-lg shadow-md"
  >
    <button
      v-for="(tool, index) in tools"
      :key="index"
      :title="tool.title"
      class="group relative flex items-center justify-center w-10 h-10 rounded-lg border transition-all hover:bg-gray-200 hover:shadow-md active:scale-95 border-transparent"
      :class="{ 'border-blue-500 bg-blue-100': activeTool === tool.title }"
      @click="selectTool(tool.component, tool.title)"
    >
      <component
        :is="useRenderIcon(toRaw(tool.icon))"
        class="w-5 h-5 text-gray-600 group-hover:text-blue-500"
      />
    </button>
  </div>
</template>
