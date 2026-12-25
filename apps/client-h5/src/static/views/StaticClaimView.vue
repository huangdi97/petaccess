<script setup lang="ts">
/**
 * 管理方认领与声明 — entry page for the prototype's 认领 flow.
 * A claim starts from the place page (参与共建 → 管理方认领与声明) so the claim
 * is always tied to one concrete place; this page explains that boundary.
 */
import { useRouter } from "vue-router";

const router = useRouter();
</script>

<template>
  <section class="pa-page">
    <h1>管理方认领与声明</h1>
    <p class="pa-lede">
      认领与声明必须绑定到一个具体场所：请先在搜索或地图里打开该场所，再在「参与共建」里点「管理方认领与声明」。
    </p>
    <section class="pa-block">
      <h2>怎么认领</h2>
      <ul class="pa-list-plain">
        <li>打开你要认领的场所页。</li>
        <li>在「参与共建」中点「管理方认领与声明」。</li>
        <li>填写证明（不少于 20 字），提交后进入待审核队列；未经人工审核不会显示为管理方声明。</li>
      </ul>
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">去搜索场所</button>
    </section>
    <p class="pa-fine">当前为 development fixture，认领只在本机演示，不会写入公共数据。</p>
  </section>
</template>
