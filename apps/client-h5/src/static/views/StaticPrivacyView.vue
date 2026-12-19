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
      <p class="pa-lede">无需登录。收藏、私密观察和未送审的草稿默认留在本设备。</p>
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
      <h2>主动送审和外部地图</h2>
      <p class="pa-line">
        本机审核版会将选中的事实、日期、区域、来源、授权和确认后的预览图交给本机审核员。原始照片不上传。审核图片在处理完成后移除。公开摘要另行授权。记录会保留至撤回，撤回后保留编号、处理日志和校验摘要。备份、剪贴板和已转交的离线文件需单独处理。
      </p>
      <p class="pa-line">
        打开场所时本机审核版会按场所编号读取摘要。主动点击高德搜索会向高德传递城市和地点关键词。名录链接会打开外部网站。
      </p>
      <h2>第三方地图 SDK</h2>
      <p class="pa-line">
        本站在地图页使用<b>高德地图开放平台 SDK（JS API 2.0）</b
        >显示街道底图与场所位置。接入方：高德软件有限公司（高德地图开放平台）。使用目的：在你主动打开地图页时渲染底图、标注已收录坐标的场所。该
        SDK
        会接收设备信息（型号、操作系统、浏览器标识）、网络信息（IP、网络类型）与请求日志；只有在你主动点击「用我的位置排序」时，才会向它传递一次定位坐标。高德隐私政策：<a
          href="https://lbs.amap.com/pages/privacy/"
          target="_blank"
          rel="noopener noreferrer"
          >https://lbs.amap.com/pages/privacy/</a
        >。演示用的虚构城市不加载该 SDK，只绘制本地示意画布。
      </p>
      <h2>没有收集的内容</h2>
      <ul class="pa-plain">
        <li>不要求注册、登录或手机号，不采集微信身份标识</li>
        <li>定位只在你主动点击时申请一次，坐标仅存在于当前页面内存，不保存、不上传、不进入导出</li>
        <li>不接入第三方统计 SDK，不上传行为埋点</li>
        <li>不把宠物信息、偏好或私人观察放进任何公共数据</li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>导出 / 导入 / 清除</h2>
      <p class="pa-fine">
        个人备份包括本机草稿和私人笔记，请勿用作投稿包。回执凭据和关注快照不随备份导出。清除前请先撤回需停止展示的投稿。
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

<style scoped src="./StaticPrivacyView.css"></style>
