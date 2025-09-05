<script setup lang="ts">
import { useGraphStore } from "@/store/graphStore";
import { storeToRefs } from "pinia";

const graphStore = useGraphStore();
const { adjacencyList } = storeToRefs(graphStore);
console.log("Adjacency List:", adjacencyList);
</script>

<template>
  <div class="space-y-4">
    <!-- 遍历 adjacencyList -->
    <div
      v-for="[node, neighbors] in adjacencyList"
      :key="node"
      class="flex items-center"
    >
      <!-- 当前节点 -->
      <div class="px-3 py-1 border rounded bg-blue-100 font-mono">
        {{ node }}
      </div>
      <span class="mx-2">→</span>

      <!-- 邻接链表（用 TransitionGroup 包裹 v-for 渲染的元素） -->
      <TransitionGroup name="fade" tag="div" class="flex items-center">
        <div
          v-for="(neighbor, idx) in neighbors"
          :key="neighbor.target + '-' + idx"
          class="flex items-center"
        >
          <div class="px-3 py-1 border rounded bg-green-100 font-mono">
            {{ neighbor.target }}
            <span v-if="neighbor.weight">({{ neighbor.weight }})</span>
          </div>
          <span class="mx-2">→</span>
        </div>
      </TransitionGroup>

      <!-- null 结尾 -->
      <div class="px-2 py-1 border rounded bg-gray-200 font-mono">null</div>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: all 1s ease; /* 延长动画时间，让效果更明显 */
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-20px) scale(0.9); /* 加上缩放，效果更显眼 */
}
</style>
