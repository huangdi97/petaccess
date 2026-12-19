<script setup lang="ts">
/** 用户协议与贡献者条款：与 docs/TERMS.md 同一份内容，草案状态如实标注。 */
import { TERMS_VERSION } from "../terms";
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>用户协议</h1>
      <p class="pa-lede">
        版本 {{ TERMS_VERSION }} · <strong>草案状态</strong>：正式发布前需法律审阅，条款可能变化。
      </p>
    </header>

    <section class="pa-block">
      <h2>我们是什么</h2>
      <p class="pa-line">
        展示城市公共空间的动物准入规则、现场事实与来源。不评价商家好坏，不做评分或榜单，不是中介，不参与你与场所之间的交易。
      </p>
    </section>

    <section class="pa-block">
      <h2>不收集的内容</h2>
      <p class="pa-line">
        不要求账号，不采集定位，不保存位置轨迹。宠物档案、收藏与本机观察默认只存在你的设备上。
      </p>
    </section>

    <section class="pa-block">
      <h2>到访记录授权 · 2026-12-15</h2>
      <p class="pa-line">
        新版到访记录仅授权核查勾选内容。另选展示授权后，审核员可发布匿名现场或设施摘要。图片只用于审核。请如实区分亲历、公告和转述。转述只作核查线索。通过我的记录撤回本机来件，已导出的文件请联系实际收件人处理。
      </p>
      <h2>旧版导出时你的保证</h2>
      <ol class="pa-line">
        <li>真实：描述的是亲眼所见，不是转述或猜测；</li>
        <li>在场：所描述的时间确实到过该场所；</li>
        <li>有权：文字与图片由你创作或已获许可，不含他人可辨认的肖像、门牌、车牌；</li>
        <li>不侵权：不复制第三方平台内容；</li>
        <li>不伤害：不含侮辱、歧视、骚扰或商业推广。</li>
      </ol>
    </section>

    <section class="pa-block">
      <h2>旧版导出的许可</h2>
      <p class="pa-line">
        你保留著作权；为展示与审核，授予我们非独占、可撤回的许可（仅格式与错别字可改，不得改变事实）。撤回后我们在下一版数据中移除。
      </p>
    </section>

    <section class="pa-block">
      <h2>审核与责任</h2>
      <p class="pa-line">
        所有提交先进入待审队列、不自动发布；发布内容对应一条审核决策（审核人、时间、内容哈希）。你对提交内容负责；信息按"现状"提供，我们不作为事实的担保人，但会在发现错误时更正或撤回。
      </p>
    </section>

    <section class="pa-block">
      <h2>异议与申诉</h2>
      <p class="pa-line">
        场所管理方可申请认领并提交管理方说明；任何人可对内容提出异议。异议产生的状态是"存在争议"，不等于下架。
      </p>
    </section>

    <section class="pa-block">
      <h2>草案提示</h2>
      <p class="pa-fine">
        完整文本见仓库 docs/TERMS.md，含待律师审阅的三处条款（责任转移、责任限制、变更生效方式）。
      </p>
    </section>
  </section>
</template>

<style scoped src="./StaticTermsView.css"></style>
