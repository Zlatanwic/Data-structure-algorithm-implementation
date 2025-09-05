

<script setup lang="ts">
import { onMounted, ref, nextTick, watch } from "vue";
import cytoscape, { type Ext } from "cytoscape";
import dagre from "cytoscape-dagre";
// const dagre = require("cytoscape-dagre");
import { useGraphStore } from "@/store/graphStore"; // 假设您的 store 在此路径

cytoscape.use(dagre as any);

const graphStore = useGraphStore();
const cyContainer = ref<HTMLDivElement | null>(null);
let cy: cytoscape.Core;

// --- 算法结果状态 ---
const eventTimes = ref<Record<string, { ve: number; vl: number }>>({});
const activityTimes = ref<Record<string, { e: number; l: number; slack: number }>>({});
const criticalPathNodes = ref<string[]>([]);
const criticalPathEdges = ref<string[]>([]);
const projectDuration = ref<number>(0);
const calculationDone = ref<boolean>(false);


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
      data: {
        id: `${e.source}_${e.target}`,
        source: e.source,
        target: e.target,
        // 更新: 在边上显示活动的 weight
        label: `(${e.weight})`,
        // 更新: 将 weight 存入 cytoscape data 中
        weight: e.weight,
      },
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
          "width": "60px",
          "height": "60px",
          "font-size": "14px",
        },
      },
      {
        selector: "edge",
        style: {
          "line-color": "#aaa",
          "target-arrow-shape": "triangle",
          "curve-style": "bezier",
          "label": "data(label)",
          "font-size": "14px",
          "text-background-opacity": 1,
          "text-background-color": "#ffffff",
          "width": 2,
        },
      },
      {
        selector: ".critical-node",
        style: {
          "background-color": "#FF4136",
          "border-color": "#c00",
          "border-width": 3,
        },
      },
      {
        selector: ".critical-edge",
        style: {
          "line-color": "#FF4136",
          "width": 4,
        },
      },
    ],
  });
}

// ----------------------------
// 2. 关键路径算法逻辑
// ----------------------------
function calculateCriticalPath() {
  // --- 重置状态 ---
  calculationDone.value = false;
  if (cy) {
    cy.elements().removeClass("critical-node critical-edge");
  }
  eventTimes.value = {};
  activityTimes.value = {};
  criticalPathNodes.value = [];
  criticalPathEdges.value = [];
  projectDuration.value = 0;


  // --- 步骤 0: 拓扑排序 ---
  const indegree: Record<string, number> = {};
  graphStore.nodes.forEach((n) => (indegree[n.id] = 0));
  graphStore.edges.forEach((e) => indegree[e.target]++);

  const queue = graphStore.nodes.filter((n) => indegree[n.id] === 0).map((n) => n.id);
  const topoOrder: string[] = [];

  while (queue.length > 0) {
    const u = queue.shift()!;
    topoOrder.push(u);
    const neighbors = graphStore.edges.filter(e => e.source === u);
    neighbors.forEach(edge => {
      indegree[edge.target]--;
      if (indegree[edge.target] === 0) {
        queue.push(edge.target);
      }
    });
  }

  if (topoOrder.length !== graphStore.nodes.length) {
    alert("图中存在环，无法计算关键路径！");
    return;
  }

  // --- 步骤 1: 正向传递 (计算 Ve) ---
  const ve: Record<string, number> = {};
  graphStore.nodes.forEach(n => ve[n.id] = 0);

  topoOrder.forEach(u => {
    graphStore.edges.filter(e => e.source === u).forEach(edge => {
      const v = edge.target;
      // 更新: 使用 edge.weight
      const weight = edge.weight;
      if (ve[v] < ve[u] + weight) {
        ve[v] = ve[u] + weight;
      }
    });
  });

  // --- 步骤 2: 反向传递 (计算 Vl) ---
  const vl: Record<string, number> = {};
  const endNode = topoOrder[topoOrder.length - 1];
  projectDuration.value = ve[endNode];
  
  graphStore.nodes.forEach(n => vl[n.id] = projectDuration.value);
  
  [...topoOrder].reverse().forEach(u => {
    graphStore.edges.filter(e => e.target === u).forEach(edge => {
      const v = edge.source;
      // 更新: 使用 edge.weight
      const weight = edge.weight;
      if (vl[v] > vl[u] - weight) {
        vl[v] = vl[u] - weight;
      }
    });
  });

  // --- 步骤 3: 计算 E, L, Slack 和确定关键路径 ---
  const tempActivityTimes: typeof activityTimes.value = {};
  const critNodes = new Set<string>();
  const critEdges: string[] = [];

  graphStore.edges.forEach(edge => {
    // 更新: 解构 weight 属性
    const { source: u, target: v, weight } = edge;
    const e = ve[u]; // 活动最早开始时间
    // 更新: 使用 weight 计算最晚开始时间
    const l = vl[v] - weight;
    const slack = l - e;

    const edgeId = `${u}_${v}`;
    tempActivityTimes[edgeId] = { e, l, slack };
    
    // 判断是否为关键活动
    if (Math.abs(slack) < 1e-6) {
      critEdges.push(edgeId);
      critNodes.add(u);
      critNodes.add(v);
      // 如果需要，您可以在这里调用 store action 来更新 edge.status
      // 例如: graphStore.updateEdgeStatus(edge, 'critical');
    }
  });

  // --- 更新最终状态 ---
  activityTimes.value = tempActivityTimes;
  criticalPathNodes.value = Array.from(critNodes);
  criticalPathEdges.value = critEdges;

  const tempEventTimes: typeof eventTimes.value = {};
  graphStore.nodes.forEach(n => {
    tempEventTimes[n.id] = { ve: ve[n.id], vl: vl[n.id] };
  });
  eventTimes.value = tempEventTimes;

  // --- 步骤 4: 在 Cytoscape 中高亮关键路径 ---
  if (cy) {
    criticalPathNodes.value.forEach(nodeId => {
      cy.getElementById(nodeId).addClass("critical-node");
    });
    criticalPathEdges.value.forEach(edgeId => {
      cy.getElementById(edgeId).addClass("critical-edge");
    });
  }

  calculationDone.value = true;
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
      // 重置计算结果
      calculationDone.value = false;
      eventTimes.value = {};
      activityTimes.value = {};
      criticalPathNodes.value = [];
      criticalPathEdges.value = [];
      projectDuration.value = 0;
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
      @click="calculateCriticalPath"
      class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
    >
      计算关键路径
    </button>

    <div
      ref="cyContainer"
      class="border rounded w-full bg-gray-50"
      style="height: 500px;"
    ></div>

    <div v-if="calculationDone" class="space-y-6">
      <div>
        <h2 class="text-xl font-bold mt-4">计算结果</h2>
        <p class="font-mono text-lg">
          项目总工期: <span class="text-green-600 font-semibold">{{ projectDuration }}</span>
        </p>
      </div>

      <div>
        <h3 class="font-bold text-lg">事件时间 (Ve, Vl)</h3>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200 mt-2">
            <thead class="bg-gray-100">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">事件 (节点)</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">最早发生时间 (Ve)</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">最晚发生时间 (Vl)</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="(times, node) in eventTimes" :key="node">
                <td class="px-6 py-4 whitespace-nowrap font-mono">{{ node }}</td>
                <td class="px-6 py-4 whitespace-nowrap font-mono">{{ times.ve }}</td>
                <td class="px-6 py-4 whitespace-nowrap font-mono">{{ times.vl }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 class="font-bold text-lg">活动时间 (E, L, L-E)</h3>
         <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200 mt-2">
            <thead class="bg-gray-100">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">活动 (边)</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">最早开始 (E)</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">最晚开始 (L)</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">时间余量 (Slack)</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="(times, edge) in activityTimes" :key="edge" :class="{ 'bg-red-100': times.slack === 0 }">
                <td class="px-6 py-4 whitespace-nowrap font-mono">{{ edge.replace('_', ' → ') }}</td>
                <td class="px-6 py-4 whitespace-nowrap font-mono">{{ times.e }}</td>
                <td class="px-6 py-4 whitespace-nowrap font-mono">{{ times.l }}</td>
                <td class="px-6 py-4 whitespace-nowrap font-mono font-semibold" :class="{ 'text-red-600': times.slack === 0 }">{{ times.slack }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

       <div>
        <h3 class="font-bold text-lg">关键路径</h3>
        <div class="flex flex-wrap gap-2 mt-2 bg-red-50 p-3 rounded">
          <template v-for="(node, index) in criticalPathNodes" :key="node">
            <div class="px-3 py-1 bg-red-200 rounded font-mono font-bold">
              {{ node }}
            </div>
            <span v-if="index < criticalPathNodes.length - 1" class="self-center text-red-500">→</span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>