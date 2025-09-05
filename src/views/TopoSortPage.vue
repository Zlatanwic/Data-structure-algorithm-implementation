<script setup lang="ts">
import { onMounted, ref, nextTick, watch } from "vue";
import cytoscape from "cytoscape";
import dagre from "cytoscape-dagre";
import { useGraphStore } from "@/store/graphStore";

cytoscape.use(dagre as any);

const graphStore = useGraphStore();
const cyContainer = ref<HTMLDivElement | null>(null);
let cy: cytoscape.Core;

// 拓扑排序结果
const topoOrder = ref<string[]>([]);
// 步骤快照
const steps = ref<{ indegree: Record<string, number>; queue: string[]; result: string[] }[]>([]);

// ----------------------------
// 1. 初始化 Cytoscape
// ----------------------------
function initCytoscape() {
  if (!cyContainer.value) return;

  // 如果已经存在cy实例，先销毁
  if (cy) {
    cy.destroy();
  }

  const elements: cytoscape.ElementDefinition[] = [
    ...graphStore.nodes.map((n) => ({ data: { id: n.id, label: n.label } })),
    ...graphStore.edges.map((e) => ({
      data: { id: `${e.source}_${e.target}`, source: e.source, target: e.target },
    })),
  ];

  cy = cytoscape({
    container: cyContainer.value,
    elements,
    layout: { name: "dagre" },
    style: [
      {
        selector: "node",
        style: {
          "background-color": "#0074D9",
          label: "data(label)",
          color: "#fff",
          "text-valign": "center",
          "text-halign": "center",
        },
      },
      {
        selector: "edge",
        style: {
          "line-color": "#aaa",
          "target-arrow-shape": "triangle",
          "curve-style": "bezier",
        },
      },
    ],
  });
}

// ----------------------------
// 2. 拓扑排序逻辑（动态高亮 + 入度队列显示）
// ----------------------------
async function topoSort() {
  graphStore.resetAlgorithmStates();
  topoOrder.value = [];
  steps.value = [];

  // 初始化入度
  const indegree: Record<string, number> = {};
  graphStore.nodes.forEach((n) => (indegree[n.id] = 0));
  graphStore.edges.forEach((e) => indegree[e.target]++);

  // 初始化队列
  const queue = graphStore.nodes.filter((n) => indegree[n.id] === 0).map((n) => n.id);

  // 保存初始步骤
  steps.value.push({
    indegree: { ...indegree },
    queue: [...queue],
    result: [...topoOrder.value],
  });

  while (queue.length > 0) {
    const nodeId = queue.shift()!;
    topoOrder.value.push(nodeId);

    // 高亮处理中的节点
    const nodeEl = cy.getElementById(nodeId);
    nodeEl.style("background-color", "#FF4136"); // 红色表示 processing

    // 遍历邻居，更新入度
    const neighbors = graphStore.adjacencyList.get(nodeId) || [];
    neighbors.forEach((nei) => {
      indegree[nei.target]--;
      if (indegree[nei.target] === 0) queue.push(nei.target);
    });

    // 保存步骤快照
    steps.value.push({
      indegree: { ...indegree },
      queue: [...queue],
      result: [...topoOrder.value],
    });

    await new Promise((res) => setTimeout(res, 1000)); // 动画延迟

    // 完成节点标绿
    nodeEl.style("background-color", "#2ECC40");
  }

  // 判断是否无环
  graphStore.isAcyclic = topoOrder.value.length === graphStore.nodes.length;
}

// ----------------------------
// 3. 监听数据变化
// ----------------------------
// 监听节点和边的变化，重新初始化图
watch(
  () => [graphStore.nodes, graphStore.edges],
  () => {
    nextTick(() => {
      initCytoscape();
      // 重置排序结果
      topoOrder.value = [];
      steps.value = [];
    });
  },
  { deep: true }
);

// ----------------------------
// 4. Vue 生命周期钩子
// ----------------------------
onMounted(() => {
  nextTick(() => {
    initCytoscape();
  });
});
</script>

<template>
  <div class="space-y-4">
    <button
      @click="topoSort"
      class="px-4 py-2 bg-blue-500 text-white rounded"
    >
      开始拓扑排序
    </button>

    <div
      ref="cyContainer"
      class="border rounded w-full"
      style="height: 500px;"
    ></div>

    <div v-if="steps.length">
      <h2 class="font-bold mt-4">拓扑排序过程：</h2>
      <div
        v-for="(step, idx) in steps"
        :key="idx"
        class="p-3 border rounded mt-2 bg-gray-50"
      >
        <p class="font-mono">步骤 {{ idx }}</p>
        <p>当前队列: {{ step.queue.join(", ") || "空" }}</p>
        <p>当前结果: {{ step.result.join(" → ") }}</p>
        <div class="flex flex-wrap gap-2 mt-2">
          <div
            v-for="(val, node) in step.indegree"
            :key="node"
            class="px-3 py-1 border rounded bg-blue-100 font-mono"
          >
            {{ node }}: {{ val }}
          </div>
        </div>
      </div>
    </div>

    <div v-if="topoOrder.length">
      <h2 class="font-bold mt-4">最终拓扑排序结果：</h2>
      <div class="flex flex-wrap gap-2 mt-2">
        <div
          v-for="node in topoOrder"
          :key="node"
          class="px-3 py-1 bg-green-200 rounded font-mono"
        >
          {{ node }}
        </div>
      </div>
      <p class="mt-2 font-mono">
        {{ graphStore.isAcyclic ? "图无环" : "图有环，拓扑排序不完整" }}
      </p>
    </div>
  </div>
</template>

<style scoped>
</style>
