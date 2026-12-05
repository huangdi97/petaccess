<script setup lang="ts">
/** 隐私：说清楚存了什么、没收集什么、导出和清除怎么做。 */
import { ref } from "vue";
import { clearPersonal, exportPersonal, importPersonal, notify, state } from "../store";

const fileInput = ref<HTMLInputElement | null>(null);

async function onFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    await importPersonal(text);
  } catch (error) {
    notify(error instanceof Error ? error.message : String(error));
  } finally {
    input.value = "";
  }
}

async function clearAll(): Promise<void> {
  const confirmed = window.confirm(
    "这会删除本设备上的全部个人数据（宠物、收藏、观察、草稿、偏好），无法从服务器恢复。继续？",
  );
  if (confirmed) await clearPersonal();
}
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>隐私与我的数据</h1>
      <p class="pa-lede">这里没有账号系统，因此也没有「服务器上的你」。</p>
    </header>

    <section class="pa-block">
      <h2>只保存在本设备的内容</h2>
      <ul class="pa-plain">
        <li>宠物档案 {{ state.pets.length }} 条</li>
        <li>收藏 {{ state.favorites.length }} 条 · 浏览历史 {{ state.history.length }} 条</li>
        <li>私人观察 {{ state.observations.length }} 条</li>
        <li>贡献草稿 {{ state.drafts.length }} 条</li>
        <li>共处偏好与本地设置</li>
      </ul>
      <p class="pa-fine">
        存储介质：{{ state.storageKind }}。清除浏览器数据或微信缓存会导致这些内容丢失，且无法恢复。
      </p>
    </section>

    <section class="pa-block">
      <h2>没有收集的内容</h2>
      <ul class="pa-plain">
        <li>不要求注册、登录或手机号，不采集微信身份标识</li>
        <li>不请求定位权限，不记录移动轨迹</li>
        <li>不接入第三方统计 SDK，不上传行为埋点</li>
        <li>不把宠物信息、偏好或私人观察放进任何公共数据</li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>导出 / 导入 / 清除</h2>
      <p class="pa-fine">
        导出由你主动触发；文件包含上述全部个人数据，不包含任何凭据（本来就没有）。
      </p>
      <div class="pa-actions">
        <button type="button" class="pa-secondary" @click="exportPersonal">
          导出我的数据（JSON）
        </button>
        <button type="button" class="pa-secondary" @click="fileInput?.click()">导入数据文件</button>
        <button type="button" class="pa-danger" @click="clearAll">清除本设备数据</button>
      </div>
      <input ref="fileInput" type="file" accept="application/json" hidden @change="onFile" />
      <p class="pa-fine">导入会先备份当前状态；校验失败会回滚，不会留下半个导入结果。</p>
    </section>

    <section class="pa-block">
      <h2>公共数据的边界</h2>
      <p class="pa-fine">
        公共场所页面只显示已发布的规则、已核验的现场记录与其来源。你本地的观察不会自动公开，
        草稿导出也不代表已经送达维护者。
      </p>
    </section>
  </section>
</template>

<style scoped>
.pa-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.pa-page-head h1 {
  font-size: 24px;
  margin-bottom: 6px;
}
.pa-lede,
.pa-fine {
  font-size: 13px;
  color: var(--pa-color-text-muted);
  line-height: 1.7;
}
.pa-block {
  border-top: 1px solid var(--pa-color-border-subtle);
  padding-top: 14px;
}
.pa-block h2 {
  font-size: 14px;
  margin-bottom: 8px;
}
.pa-plain {
  font-size: 13px;
  line-height: 1.9;
  padding-left: 18px;
}
.pa-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.pa-secondary {
  padding: 9px 14px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-subtle);
  background: var(--pa-color-bg-surface);
  border-radius: 3px;
}
.pa-danger {
  padding: 9px 14px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-strong);
  background: var(--pa-color-bg-surface);
  color: var(--pa-color-status-restricted);
  border-radius: 3px;
}
</style>
