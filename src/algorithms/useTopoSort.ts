import { ref } from "vue";
import { useGraphStore } from "@/store/graphStore";
import type { Node } from "@/types/graph";

export function useTopoSort() {
  const graphStore = useGraphStore();

  // 拓扑排序结果
  const topoOrder = ref<string[]>([]);
  // 步骤快照
  const steps = ref<
    { indegree: Record<string, number>; queue: string[]; result: string[] }[]
  >([]);

  /**
   * 初始化入度表
   */
  function computeIndegree() {
    const indeg: Record<string, number> = {};
    graphStore.nodes.forEach((node: Node) => {
      indeg[node.id] = 0;
    });
    graphStore.edges.forEach((edge) => {
      indeg[edge.target] = (indeg[edge.target] || 0) + 1;
    });
    return indeg;
  }

  /**
   * 执行拓扑排序（带动画步骤）
   */
  async function topoSort() {
    // 重置状态
    graphStore.resetAlgorithmStates();
    topoOrder.value = [];
    steps.value = [];

    const indegree = computeIndegree();

    // 初始化入度到 store
    graphStore.nodes.forEach((node) => {
      node.inDegree = indegree[node.id] || 0;
    });

    // 初始队列
    const queue: string[] = graphStore.nodes
      .filter((n) => n.inDegree === 0)
      .map((n) => n.id);

    while (queue.length > 0) {
      const nodeId = queue.shift()!;
      topoOrder.value.push(nodeId);

      // 更新节点状态
      const node = graphStore.nodes.find((n) => n.id === nodeId);
      if (node) node.status = "processing";

      // 遍历邻居，减少入度
      const neighbors = graphStore.adjacencyList.get(nodeId) || [];
      neighbors.forEach((nei) => {
        indegree[nei.target]--;
        const targetNode = graphStore.nodes.find((n) => n.id === nei.target);
        if (targetNode) targetNode.inDegree = indegree[nei.target];
        if (indegree[nei.target] === 0) {
          queue.push(nei.target);
        }
      });

      // 处理完，标记 done
      if (node) node.status = "done";

      // 保存快照
      steps.value.push({
        indegree: { ...indegree },
        queue: [...queue],
        result: [...topoOrder.value],
      });

      // 模拟动画延迟
      await new Promise((res) => setTimeout(res, 1000));
    }

    // 判断是否无环（结果数 ≠ 节点数 => 有环）
    graphStore.isAcyclic =
      topoOrder.value.length === graphStore.nodes.length;
  }

  return {
    topoOrder,
    steps,
    topoSort,
  };
}
