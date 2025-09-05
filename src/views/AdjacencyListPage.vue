<template>
  <div class="page-container">
    <h2 class="page-title">邻接链表 (图形化)</h2>
    <el-card v-if="graphStore.nodes.length > 0" class="visual-card">
      <!-- 使用新的图形化组件 -->
      <AdjacencyListVisual />
    </el-card>
    <el-empty v-else description="暂无图数据，请在左侧输入并生成图" />
  </div>
</template>

<script setup lang="ts">
// import { Graph } from '@antv/g6';
// import * as G6 from '@antv/g6';
import { useGraphStore } from '@/store/graphStore';
import { storeToRefs } from 'pinia';
import AdjacencyListVisual from '@/components/AdjacencyListVisual.vue'; // 引入新组件
// import AdjacencyListVisualG6 from '@/components/AdjacencyListVisualG6.vue';

const graphStore = useGraphStore();
// 使用 storeToRefs 确保响应式
const { nodes, edges } = storeToRefs(graphStore);
</script>

<style scoped>
.page-container {
  padding: 20px;
}
.page-title {
  margin-bottom: 20px;
}
.visual-card {
  border-radius: 8px;
  padding: 20px;
}
</style>
