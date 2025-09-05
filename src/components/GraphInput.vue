<template>
  <div class="graph-input-container">
    <!-- 使用 Element Plus 的 el-input 组件，类型为 textarea -->
    <el-input
      v-model="graphText"
      type="textarea"
      :rows="15"
      placeholder="请输入图的边和权重，每行一条。&#10;格式: 源节点 目标节点 权重&#10;&#10;例如:&#10;v1 v2 6&#10;v1 v3 4&#10;v2 v4 1&#10;v3 v2 2"
      class="input-textarea"
    />

    <!-- 使用 Element Plus 的 el-button 组件 -->
    <el-button 
      type="primary" 
      @click="createGraph" 
      class="generate-button"
      :loading="isUpdating"
    >
      {{ isUpdating ? '更新中...' : '生成 / 更新图' }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
// 1. 导入 useGraphStore hook
import { useGraphStore } from '@/store/graphStore';

// 2. 获取 store 的实例
const graphStore = useGraphStore();

// 3. 定义一个 ref 来与 textarea 的内容进行双向绑定 (v-model)
//    我们在这里提供了一些默认数据，方便用户测试
const graphText = ref(
`v1 v2 6
v1 v3 4
v2 v4 1
v3 v2 2
v3 v5 2
v4 v6 9
v4 v5 7
v5 v6 4`
);

// 添加更新状态
const isUpdating = ref(false);

/**
 * 点击按钮时调用的函数
 */
async function createGraph() {
  try {
    isUpdating.value = true;
    // 4. 调用 store 中的 action，并将 textarea 的当前值作为参数传入
    //    store 会负责解析文本、更新全局的 nodes 和 edges
    graphStore.buildGraphFromText(graphText.value);
    
    // 显示成功消息
    ElMessage.success('图数据更新成功！');
  } catch (error) {
    // 显示错误消息
    ElMessage.error('图数据更新失败，请检查输入格式');
  } finally {
    isUpdating.value = false;
  }
}

// 5. (可选但推荐) 组件首次加载时，自动根据默认文本生成一次图
//    这样用户一打开页面就能看到一个示例图
createGraph();
</script>

<style scoped>
.graph-input-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.input-textarea {
  /* 让文本框占据大部分可用空间 */
  flex-grow: 1;
  margin-bottom: 16px;
  font-size: 14px;
}

/* Element Plus 的 textarea 默认样式可能需要微调 */
:deep(.el-textarea__inner) {
  height: 100% !important;
  resize: none; /* 禁止用户手动调整大小 */
}

.generate-button {
  width: 100%;
}
</style>
