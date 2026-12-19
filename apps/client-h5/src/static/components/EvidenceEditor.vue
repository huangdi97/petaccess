<script setup lang="ts">
import { ref } from "vue";
import type { Photo } from "../visits";
const emit = defineEmits<{ change: [photo: Photo | null] }>();
const canvas = ref<HTMLCanvasElement>(),
  ready = ref(false),
  note = ref("");
let original: ImageBitmap | undefined,
  revision = 0;
const crop = ref([0, 0, 0, 0]);
const covers: number[][] = [];
function draw() {
  revision++;
  emit("change", null);
  note.value = "";
  const c = canvas.value,
    img = original;
  if (!img || !c) return;
  const [l, t, r, b] = crop.value;
  const w = (img.width * (100 - l - r)) / 100,
    h = (img.height * (100 - b - t)) / 100;
  const s = Math.min(1, 1200 / Math.max(w, h));
  c.width = Math.max(1, w * s);
  c.height = Math.max(1, h * s);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, (img.width * l) / 100, (img.height * t) / 100, w, h, 0, 0, c.width, c.height);
  // Redaction ink comes from the design token; "black" is only the pre-CSS fallback.
  ctx.fillStyle =
    getComputedStyle(document.documentElement).getPropertyValue("--pa-color-text-strong").trim() ||
    "black";
  for (const [x, y] of covers)
    ctx.fillRect(x - 0.09 * c.width, y - 0.055 * c.width, 0.18 * c.width, 0.11 * c.width);
}
function clear() {
  ready.value = false;
  original?.close();
  original = undefined;
  crop.value = [0, 0, 0, 0];
  covers.length = 0;
  draw();
}
async function load(e: Event) {
  clear();
  const input = e.target as HTMLInputElement,
    file = input.files?.[0];
  input.value = "";
  if (
    !file ||
    file.size > 8000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  ) {
    note.value = "请选择 8 MB 以内的 JPG、PNG 或 WebP";
    return;
  }
  try {
    const n = revision;
    const img = await createImageBitmap(file);
    if (n !== revision) {
      img.close();
      return;
    }
    original = img;
    ready.value = true;
    draw();
  } catch {
    note.value = "图片无法读取，请换一张";
  }
}
function hide(e: MouseEvent) {
  const c = canvas.value!;
  covers.push([(e.offsetX * c.width) / c.clientWidth, (e.offsetY * c.height) / c.clientHeight]);
  draw();
}
async function approve() {
  try {
    const n = revision,
      data = canvas.value!.toDataURL("image/jpeg", 0.8).split(",")[1];
    if (data.length > 690000) {
      note.value = "预览过大，请进一步裁剪";
      return;
    }
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    if (n !== revision) return;
    emit("change", { data, hash });
    note.value = "已确认处理后的图片，仅本次交给审核员";
  } catch {
    note.value = "无法处理图片，可移除后继续";
  }
}
</script>
<template>
  <details>
    <summary>附一张告示照片 · 可选</summary>
    <p>只拍告示。请遮住人脸、工牌、车牌和联系方式。裁剪会清空遮挡，离开页面需重新选图。</p>
    <input
      aria-label="选择告示照片"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      @change="load"
    />
    <div v-show="ready">
      <label v-for="(edge, i) in ['左', '上', '右', '下']" :key="edge"
        >裁去{{ edge }}侧 {{ crop[i] }}%
        <input
          type="range"
          v-model.number="crop[i]"
          max="44"
          min="0"
          @input="
            covers.length = 0;
            draw();
          "
      /></label>
      <p>点击图片添加遮挡。仅提交重新编码的预览图，移除原文件元数据。</p>
      <canvas ref="canvas" style="max-width: 100%; cursor: crosshair" @click="hide"></canvas>
      <button
        @click="
          covers.pop();
          draw();
        "
      >
        撤销遮挡</button
      ><button @click="clear">移除</button> <button @click="approve">确认仅供审核</button>
    </div>
    <p role="status">{{ note }}</p>
  </details>
</template>
