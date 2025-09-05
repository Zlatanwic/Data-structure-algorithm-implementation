<template>
  <el-container class="app-container">
    <!-- 左侧边栏 -->
    <el-aside width="320px" class="sidebar">
      <div class="sidebar-header">
        <h2>图数据输入</h2>
      </div>
      <GraphInput />
    </el-aside>

    <!-- 右侧主内容区 -->
    <el-container class="main-content-container">
      <!-- 顶部导航栏 -->
      <el-header class="main-header">
        <el-menu
          :default-active="activePath"
          class="top-nav-menu"
          mode="horizontal"
          :ellipsis="false"
          router
        >
          <el-menu-item index="/adjacencyList">邻接表</el-menu-item>
          <el-menu-item index="/topoSort">拓扑排序</el-menu-item>
          <el-menu-item index="/criticalPath">关键路径</el-menu-item>
        </el-menu>
        
        <el-button color="#626aef" plain style="position: relative; left: -10px;">2353113李阔的数据结构可视化交互界面</el-button>
      </el-header>

      <!-- 页面内容 -->
      <el-main class="main-content">
        <!-- 
          ==============  
          关键修改在这里: 
          我们移除了 <transition> 标签来解决报错
          ==============
        -->
        <router-view v-slot="{ Component, route }">
          <component :is="Component" :key="route.fullPath" />
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import GraphInput from './components/GraphInput.vue';

// 获取当前路由实例
const route = useRoute();

// 计算当前激活的菜单路径，确保菜单高亮与URL同步
const activePath = computed(() => route.path);
</script>

<style scoped>
.app-container {
  height: 100vh;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', '微软雅黑', Arial, sans-serif;
}

/* 侧边栏样式 */
.sidebar {
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e6e6e6;
  background-color: #fafafa;
  padding: 20px;
}

.sidebar-header {
  padding-bottom: 20px;
  margin-bottom: 20px;
  border-bottom: 1px solid #e6e6e6;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 1.5rem;
  color: #303133;
}

/* 主内容区容器 */
.main-content-container {
  display: flex;
  flex-direction: column;
}

/* 顶部导航栏样式 */
.main-header {
  display: flex;
  align-items: center;
  padding: 0;
  border-bottom: 1px solid #e6e6e6;
}

.top-nav-menu {
  width: 100%;
  border-bottom: none; /* 移除 el-menu 默认的下边框 */
}

/* 主内容区域样式 */
.main-content {
  padding: 24px;
  background-color: #f5f7fa;
  height: 100%;
  overflow-y: auto;
}

/* 路由切换动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
