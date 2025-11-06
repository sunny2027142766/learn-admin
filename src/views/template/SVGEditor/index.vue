<template>
  <div class="svg-editor">
    <div class="toolbar">
      <input type="file" accept="image/svg+xml" @change="onFileChange" />
      <button @click="fitToView">居中显示</button>
      <button @click="togglePreview">预览动画</button>
      <button @click="exportVue">导出 .vue</button>
      <div class="spacer" />
      <div class="hint">选择元素：点击 SVG 元素；拖拽：按住并拖动元素</div>
    </div>

    <div id="editor-canvas" ref="canvasRef" class="canvas">
      <!-- SVG will be injected here -->
    </div>

    <div class="panel">
      <h4>选中元素</h4>
      <div v-if="!selectedEl">未选择</div>
      <div v-else>
        <div>tag: {{ selectedEl.tagName.toLowerCase() }}</div>
        <div>id: {{ selectedEl.id || "-" }}</div>
        <label>
          animate type:
          <select v-model="selectedAnimateType">
            <option value="none">none</option>
            <option value="stroke">stroke draw</option>
            <option value="motion">motion path (needs target path id)</option>
          </select>
        </label>
        <div v-if="selectedAnimateType === 'motion'">
          <label
            >path selector (eg. #myPath): <input v-model="selectedMotionPath"
          /></label>
        </div>
        <label
          >duration:
          <input
            v-model.number="selectedDuration"
            type="number"
            min="0.1"
            step="0.1"
        /></label>
        <button @click="applyAnimationToSelected">应用动画到选中元素</button>
        <button @click="clearAnimationFromSelected">清除动画</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from "vue";
import interact from "interactjs";
import { gsap } from "gsap";
import MotionPathPlugin from "gsap/MotionPathPlugin";

gsap.registerPlugin(MotionPathPlugin);

const canvasRef = ref<HTMLElement | null>(null);
let svgEl: SVGSVGElement | null = null;
let draggableListeners: any[] = [];
let previewTweens: gsap.core.Tween[] = [];

const selectedEl = ref<HTMLElement | SVGGraphicsElement | null>(null);
const selectedAnimateType = ref<"none" | "stroke" | "motion">("none");
const selectedMotionPath = ref<string>("");
const selectedDuration = ref<number>(2);

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const text = reader.result as string;
    loadSVGFromString(text);
  };
  reader.readAsText(file);
}

function loadSVGFromString(svgText: string) {
  // clear previous
  clearPreview();
  removeInteract();
  if (!canvasRef.value) return;
  canvasRef.value.innerHTML = "";

  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, "image/svg+xml");
  const imported = doc.documentElement as SVGSVGElement;

  // normalize viewBox/size for editor
  if (!imported.getAttribute("viewBox")) {
    const w = imported.getAttribute("width") || "800";
    const h = imported.getAttribute("height") || "600";
    imported.setAttribute("viewBox", `0 0 ${w} ${h}`);
  }

  imported.setAttribute("id", "editable-svg");
  imported.style.width = "100%";
  imported.style.height = "100%";
  imported.style.overflow = "visible";

  canvasRef.value.appendChild(imported);
  svgEl = imported as SVGSVGElement;

  // enable interactions
  enableInteractions();
}

function enableInteractions() {
  if (!svgEl) return;

  // make pointer events pass through background - enable target picking
  svgEl.querySelectorAll("*").forEach(el => {
    // skip defs
    if ((el as Element).nodeName.toLowerCase() === "defs") return;
    const node = el as SVGGraphicsElement & HTMLElement;
    node.style.cursor = "move";
    node.setAttribute("data-drag-enabled", "true");

    // click to select
    node.addEventListener("click", onElementClick);

    // enable interact.js drag
    const inter = interact(node as Element).draggable({
      listeners: {
        start(event) {
          // ensure element has data-x/y
          const t = event.target as any;
          if (!t.hasAttribute("data-x")) t.setAttribute("data-x", "0");
          if (!t.hasAttribute("data-y")) t.setAttribute("data-y", "0");
        },
        move(event) {
          const target = event.target as HTMLElement & SVGGraphicsElement;
          const dx = event.dx;
          const dy = event.dy;

          const prevX = parseFloat(target.getAttribute("data-x") || "0");
          const prevY = parseFloat(target.getAttribute("data-y") || "0");
          const x = prevX + dx;
          const y = prevY + dy;

          // apply as transform (translate)
          target.style.transform = `translate(${x}px, ${y}px)`;
          target.setAttribute("data-x", String(x));
          target.setAttribute("data-y", String(y));
        }
      }
    });

    draggableListeners.push({ el: node, inter });
  });
}

function onElementClick(ev: Event) {
  ev.stopPropagation();
  const target = ev.currentTarget as HTMLElement | SVGGraphicsElement;
  selectedEl.value = target;

  // load animation config from attributes if exist
  const aType = target.getAttribute("data-animate") as
    | ("stroke" | "motion")
    | null;
  selectedAnimateType.value = (aType as any) || "none";
  selectedMotionPath.value = target.getAttribute("data-motion-path") || "";
  selectedDuration.value = parseFloat(
    target.getAttribute("data-duration") || "2"
  );
}

function removeInteract() {
  draggableListeners.forEach(item => {
    try {
      item.inter?.unset();
    } catch (e) {}
    try {
      (item.el as HTMLElement).removeEventListener("click", onElementClick);
    } catch (e) {}
  });
  draggableListeners = [];
}

function applyAnimationToSelected() {
  if (!selectedEl.value) return;
  const el = selectedEl.value as Element;
  el.setAttribute("data-animate", selectedAnimateType.value);
  el.setAttribute("data-duration", String(selectedDuration.value));
  if (selectedAnimateType.value === "motion" && selectedMotionPath.value) {
    el.setAttribute("data-motion-path", selectedMotionPath.value);
  } else {
    el.removeAttribute("data-motion-path");
  }
}

function clearAnimationFromSelected() {
  if (!selectedEl.value) return;
  selectedEl.value.removeAttribute("data-animate");
  selectedEl.value.removeAttribute("data-duration");
  selectedEl.value.removeAttribute("data-motion-path");
  selectedAnimateType.value = "none";
}

function previewAnimations() {
  clearPreview();
  if (!svgEl) return;
  // iterate elements with data-animate
  const animEls = Array.from(
    svgEl.querySelectorAll("[data-animate]")
  ) as Element[];
  animEls.forEach(el => {
    const type = el.getAttribute("data-animate");
    const duration = parseFloat(el.getAttribute("data-duration") || "2");
    if (type === "stroke" && (el as SVGPathElement).getTotalLength) {
      const p = el as SVGPathElement;
      const len = p.getTotalLength();
      p.style.strokeDasharray = String(len);
      p.style.strokeDashoffset = String(len);
      const t = gsap.to(p, {
        strokeDashoffset: 0,
        duration,
        repeat: -1,
        yoyo: true,
        ease: "power1.inOut"
      });
      previewTweens.push(t);
    }
    if (type === "motion") {
      const pathSelector = el.getAttribute("data-motion-path");
      if (!pathSelector) return;
      const path = svgEl.querySelector(pathSelector) as SVGPathElement | null;
      if (!path) return;
      const t = gsap.to(el, {
        duration,
        repeat: -1,
        ease: "none",
        motionPath: { path: path as any, align: path as any, autoRotate: true }
      });
      previewTweens.push(t);
    }
  });
}

function clearPreview() {
  previewTweens.forEach(t => t.kill());
  previewTweens = [];
}

function togglePreview() {
  if (previewTweens.length > 0) {
    clearPreview();
  } else {
    previewAnimations();
  }
}

function fitToView() {
  // naive: center scroll to middle
  // users can style canvas to desired size
  if (!svgEl || !canvasRef.value) return;
  // nothing advanced, just ensure svg fills the container
  svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
}

function exportVue() {
  if (!svgEl) {
    alert("请先导入 SVG");
    return;
  }

  // clone and sanitize svg for export
  const clone = svgEl.cloneNode(true) as SVGSVGElement;

  // convert style.transform (translate) to transform attribute for each element
  clone.querySelectorAll("*").forEach(node => {
    const el = node as HTMLElement & SVGGraphicsElement;
    const tx = el.getAttribute("data-x");
    const ty = el.getAttribute("data-y");
    if (tx || ty) {
      const txN = parseFloat(tx || "0");
      const tyN = parseFloat(ty || "0");
      // merge with existing transform attribute if present
      const prev = el.getAttribute("transform") || "";
      const tstr = `translate(${txN},${tyN})` + (prev ? " " + prev : "");
      el.setAttribute("transform", tstr);
    }
    // remove editor-only attributes/styles
    el.removeAttribute("data-x");
    el.removeAttribute("data-y");
    // keep data-animate/data-duration/data-motion-path as they represent animation intent
    // remove inline style transform to avoid duplications
    if (el.style) el.style.transform = "";
  });

  const svgHtml = clone.outerHTML;

  // build animation code based on data-animate in cloned svg
  const animations: string[] = [];
  const animEls = Array.from(
    clone.querySelectorAll("[data-animate]")
  ) as Element[];
  animEls.forEach((el, i) => {
    const sel = el.id ? `#${el.id}` : null;
    const q = sel || `document.querySelectorAll('[data-animate]')[${i}]`;
    const type = el.getAttribute("data-animate");
    const dur = parseFloat(el.getAttribute("data-duration") || "2");
    if (type === "stroke") {
      // ensure path has id if needed
      if (!el.id) el.id = `__svg_path_${i}`;
      animations.push(`{
        const p = document.querySelector('#${el.id}');
        const len = p.getTotalLength();
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = len;
        gsap.to(p, { strokeDashoffset: 0, duration: ${dur}, repeat: -1, yoyo: true, ease: 'power1.inOut' });
      }`);
    }
    if (type === "motion") {
      const pathSelector = el.getAttribute("data-motion-path");
      if (!pathSelector) return;
      if (!el.id) el.id = `__svg_motion_el_${i}`;
      // ensure path exists; if not, leave as TODO
      animations.push(`{
        const el = document.querySelector('#${el.id}');
        const path = document.querySelector('${pathSelector}');
        if (path) {
          gsap.to(el, { duration: ${dur}, repeat: -1, ease: 'none', motionPath: { path: path, align: path, autoRotate: true } });
        }
      }`);
    }
  });

  const animationCode = `import { onMounted } from 'vue';import { gsap } from 'gsap';import MotionPathPlugin from 'gsap/MotionPathPlugin';gsap.registerPlugin(MotionPathPlugin);onMounted(() => {  ${animations.join("  ")}});`;

  const vueTemplate = `<template><div class="svg-wrapper">${svgHtml}</div></template>`;

  const blob = new Blob([vueTemplate], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "AnimatedSVG.vue";
  a.click();
  URL.revokeObjectURL(url);
}

onMounted(() => {
  // click on canvas to clear selection
  const canvas = canvasRef.value;
  if (!canvas) return;
  canvas.addEventListener("click", () => {
    selectedEl.value = null;
  });
});

onBeforeUnmount(() => {
  removeInteract();
  clearPreview();
});
</script>

<style lang="scss" scoped>
.svg-editor {
  display: grid;
  grid-template-rows: auto 1fr;
  grid-template-columns: 1fr 280px;
  gap: 8px;
  height: 80vh;
}

.toolbar {
  display: flex;
  grid-column: 1 / span 2;
  gap: 8px;
  align-items: center;
}

.canvas {
  position: relative;
  min-height: 400px;
  padding: 8px;
  background: #0b2338;
  border: 1px dashed #ccc;
}

.panel {
  padding: 8px;
  border-left: 1px solid #eee;
}

.spacer {
  flex: 1;
}

.hint {
  font-size: 12px;
  color: #999;
}
</style>
