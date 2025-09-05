import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Node, Edge, AdjacencyListItem } from '@/types/graph';

// 使用 defineStore 创建一个 store
// 第一个参数是 store 的唯一 ID，Pinia 会用它来连接 devtools
export const useGraphStore = defineStore('graph', () => {
  // 1. STATE (状态)
  // ----------------------------------------------------------------
  // 使用 ref() 来定义 store 的核心数据
  
  /**
   * 图的所有节点数组
   */
  const nodes = ref<Node[]>([]);

  /**
   * 图的所有边数组
   */
  const edges = ref<Edge[]>([]);

  /**
   * 一个状态标志，用于记录图是否无环（在拓扑排序后更新）
   */
  const isAcyclic = ref<boolean>(true);


  // 2. GETTERS (获取器)
  // ----------------------------------------------------------------
  // 使用 computed() 来定义派生状态
  
  /**
   * 邻接表。
   * 当 nodes 或 edges 变化时，它会自动重新计算。
   */
  const adjacencyList = computed(() => {
    const adjList = new Map<string, AdjacencyListItem[]>();
    // 先为每个节点初始化一个空数组
    nodes.value.forEach(node => {
      adjList.set(node.id, []);
    });
    // 遍历所有边，填充邻接表
    edges.value.forEach(edge => {
      // 使用 '!' 断言 adjList.get(edge.source) 一定存在
      adjList.get(edge.source)!.push({ target: edge.target, weight: edge.weight });
    });
    return adjList;
  });


  // 3. ACTIONS (动作)
  // ----------------------------------------------------------------
  // 定义用来修改 state 的函数

  /**
   * 重置所有节点的状态和算法相关数据。
   * 在每次运行新算法前调用，确保一个干净的环境。
   */
  function resetAlgorithmStates() {
    nodes.value.forEach(node => {
      node.status = 'normal';
      node.ve = 0;
      node.vl = Infinity; // 最晚发生时间初始设为无穷大
      node.inDegree = 0;
    });
    edges.value.forEach(edge => {
      edge.status = 'normal';
    });
    isAcyclic.value = true;
  }

  /**
   * 从文本输入构建图。
   * 这是应用中数据产生的源头。
   * @param text - 用户在 textarea 中输入的字符串
   */
  function buildGraphFromText(text: string) {
    const newNodes = new Map<string, Node>();
    const newEdges: Edge[] = [];
    const lines = text.trim().split('\n');

    lines.forEach(line => {
      const parts = line.trim().split(/\s+/);
      if (parts.length === 3) {
        const [sourceId, targetId, weightStr] = parts;
        const weight = parseInt(weightStr, 10);

        // 如果节点不存在，则创建并添加到 Map 中
        if (!newNodes.has(sourceId)) {
          newNodes.set(sourceId, { id: sourceId, label: sourceId, inDegree: 0, ve: 0, vl: Infinity, status: 'normal' });
        }
        if (!newNodes.has(targetId)) {
          newNodes.set(targetId, { id: targetId, label: targetId, inDegree: 0, ve: 0, vl: Infinity, status: 'normal' });
        }
        
        // 添加边
        if (!isNaN(weight)) {
          newEdges.push({ source: sourceId, target: targetId, weight, status: 'normal' });
        }
      }
    });
    
    // 批量更新 state，Vue 会高效地处理
    nodes.value = Array.from(newNodes.values());
    edges.value = newEdges;
    
    // 构建新图后，重置所有算法状态
    resetAlgorithmStates();
  }

  // 最后，必须返回所有需要暴露给外部使用的 state, getters, 和 actions
  return {
    // State
    nodes,
    edges,
    isAcyclic,
    // Getters
    adjacencyList,
    // Actions
    buildGraphFromText,
    resetAlgorithmStates,
  };
});
