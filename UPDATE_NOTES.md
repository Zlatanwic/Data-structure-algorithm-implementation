# 数据更新即时响应问题修复

## 问题描述
在原始版本中，当用户在左侧输入框点击"生成/更新图"按钮后，需要重新切换到各个界面才能看到更新后的数据。这是因为各个页面的组件没有正确监听store中数据的变化。

## 修复方案

### 1. 拓扑排序页面 (TopoSortPage.vue)
- **添加了 `watch` 监听器**：监听 `graphStore.nodes` 和 `graphStore.edges` 的变化
- **优化了 Cytoscape 初始化**：在数据变化时先销毁旧的图实例，再重新创建
- **重置算法状态**：当数据更新时，自动重置拓扑排序的结果

```typescript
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
```

### 2. 关键路径页面 (CriticalPathPage.vue)
- **添加了 `watch` 监听器**：监听数据变化并重新初始化图
- **优化了 Cytoscape 实例管理**：确保在重新初始化前正确销毁旧实例
- **重置计算结果**：当数据更新时，清除之前的关键路径计算结果

```typescript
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
```

### 3. 邻接表页面 (AdjacencyListPage.vue)
- **使用 `storeToRefs`**：确保响应式数据的正确绑定
- **优化了数据绑定**：直接绑定 `nodes` 和 `edges` 的响应式引用

```typescript
// 使用 storeToRefs 确保响应式
const { nodes, edges } = storeToRefs(graphStore);
```

### 4. 图数据输入组件 (GraphInput.vue)
- **添加了加载状态**：在更新过程中显示加载动画
- **添加了用户反馈**：成功和失败的消息提示
- **优化了错误处理**：使用 try-catch 包装更新逻辑

```typescript
async function createGraph() {
  try {
    isUpdating.value = true;
    graphStore.buildGraphFromText(graphText.value);
    ElMessage.success('图数据更新成功！');
  } catch (error) {
    ElMessage.error('图数据更新失败，请检查输入格式');
  } finally {
    isUpdating.value = false;
  }
}
```

## 修复效果

现在当用户点击"生成/更新图"按钮时：

1. **即时更新**：所有页面的数据会立即更新，无需切换页面
2. **视觉反馈**：用户可以看到加载状态和成功提示
3. **状态重置**：算法相关的状态会自动重置，确保数据一致性
4. **图重新渲染**：Cytoscape 图会正确重新渲染，显示新的图结构

## 技术要点

- 使用 Vue 3 的 `watch` API 监听响应式数据变化
- 使用 `nextTick` 确保 DOM 更新完成后再执行操作
- 正确管理 Cytoscape 实例的生命周期
- 使用 Pinia 的 `storeToRefs` 确保响应式绑定
- 添加适当的错误处理和用户反馈
