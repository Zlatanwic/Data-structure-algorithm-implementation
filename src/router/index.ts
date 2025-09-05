import { createRouter, createWebHistory } from 'vue-router'
import AdjacencyListPage from '@/views/AdjacencyListPage.vue';
import TopoSortPage from '@/views/TopoSortPage.vue';
import CriticalPathPage from '@/views/CriticalPathPage.vue';

const routes = [
  {
    path: '/',
    redirect: '/adjacencyList' // 当用户访问根路径时，自动跳转到 /adjacencyList
  },
  {
    path: '/adjacencyList',
    component: AdjacencyListPage
  },
  {
    path:'/topoSort',
    component: TopoSortPage
  },
  {
    path:'/criticalPath',
    component: CriticalPathPage
  }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router