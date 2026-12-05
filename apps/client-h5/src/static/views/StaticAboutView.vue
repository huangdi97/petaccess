<script setup lang="ts">
/** 关于 / 方法说明：产品是什么、拒绝做什么、结论怎么来的。 */
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>关于 PetAccess</h1>
      <p class="pa-lede">
        面向人与动物共处关系的城市公共空间信息与决策平台。收录公共空间里关于动物的
        <strong>准入规则</strong
        >、<strong>现场事实</strong>与<strong>来源</strong>，帮你在走进去之前先弄清楚。
      </p>
    </header>

    <section class="pa-block">
      <h2>它是什么</h2>
      <ul class="pa-plain">
        <li>按场所与区域查询：是否允许携带动物、有哪些条件、哪些入口或区域适用。</li>
        <li>
          区分「规则」与「现场事实」：一条规则说明管理方/法规定的要求；一条现场记录说明某时某地观察到的事实。
        </li>
        <li>每条公开陈述都带来源、适用范围与时间；没有来源的规定不会出现在这里。</li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>它不做什么</h2>
      <ul class="pa-plain">
        <li>不做「宠物友好」评分，也不生成场所排行榜。</li>
        <li>不做不友好场所黑名单，不作为曝光或攻击商家的工具。</li>
        <li>不把「没有记录」说成「从来没有动物出现」。</li>
        <li>不把动物出现等同于卫生或安全违规。</li>
        <li>不让 AI 决定事实或法律责任；AI 只可能帮助整理线索。</li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>结论是怎么来的</h2>
      <ol class="pa-plain">
        <li>当前动物（物种、是否服役犬、体重、肩高）</li>
        <li>当前行为（进入、穿行、停留、散步、落地……）</li>
        <li>当前空间（场所或具体区域）</li>
        <li>适用规则（含层级、生效时间、区域覆盖关系）</li>
        <li>条件匹配（所需牵引、嘴套、宠物包、时段、体重上限…）</li>
        <li>未知事项（缺少输入时明确说明，而不是猜）</li>
        <li>来源（谁说的、什么时候、是否一手）</li>
      </ol>
      <p class="pa-fine">
        判定是确定性的：同一份数据与同一个查询语境，永远得到同一个结论。
        未知不等于允许，也不等于禁止。
      </p>
    </section>

    <section class="pa-block">
      <h2>词义</h2>
      <dl class="pa-glossary">
        <div>
          <dt>允许</dt>
          <dd>有已发布规则明确允许，且没有冲突。</dd>
        </div>
        <div>
          <dt>有条件允许</dt>
          <dd>允许，但需要满足附加条件，条件见规则与判断说明。</dd>
        </div>
        <div>
          <dt>禁止</dt>
          <dd>有已发布规则明确禁止。</dd>
        </div>
        <div>
          <dt>信息不足</dt>
          <dd>没有规则覆盖，或缺少必要输入。不得据此认为允许或禁止。</dd>
        </div>
        <div>
          <dt>冲突</dt>
          <dd>两条已发布规则给出相反结论，客户端不裁定，请看来源。</dd>
        </div>
      </dl>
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
.pa-lede {
  font-size: 14px;
  line-height: 1.8;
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
.pa-fine {
  font-size: 12px;
  color: var(--pa-color-text-muted);
  line-height: 1.7;
  margin-top: 8px;
}
.pa-glossary {
  display: grid;
  gap: 8px;
}
.pa-glossary dt {
  font-size: 13px;
  font-weight: 600;
}
.pa-glossary dd {
  font-size: 13px;
  color: var(--pa-color-text-muted);
  margin: 2px 0 0;
}
</style>
