

<script setup>
import { onMounted, ref } from "vue";
import { Network } from "vis-network/standalone";

const networkRef = ref(null);

onMounted(() => {
  // 示例邻接表
  const adjacencyList = {
    A: ["B", "C"],
    B: ["C"],
    C: ["A"],
  };

  // 转换为 vis-network 的 nodes 和 edges
  const nodes = [];
  const edges = [];
  const seen = new Set();

  Object.keys(adjacencyList).forEach((source) => {
    if (!seen.has(source)) {
      nodes.push({ id: source, label: source });
      seen.add(source);
    }
    adjacencyList[source].forEach((target) => {
      if (!seen.has(target)) {
        nodes.push({ id: target, label: target });
        seen.add(target);
      }
      edges.push({ from: source, to: target });
    });
  });

  // 初始化 vis 网络
  new Network(networkRef.value, { nodes, edges }, {
    physics: { enabled: true }, // 力导向布局
    edges: { arrows: "to" },   // 显示箭头
  });
});
</script>

<template>
  <div ref="networkRef" style="height: 500px; border: 1px solid #ccc"></div>
</template>


<style scoped>
.g6-container {
  width: 100%;
  height: 600px;
  border: 1px solid #e6e6e6;
  border-radius: 4px;
}
</style>
