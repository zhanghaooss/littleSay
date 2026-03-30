import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/HomeView.vue'),
    meta: { title: 'LittleSay' },
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('@/views/SearchView.vue'),
    meta: { title: '搜索结果' },
  },
  {
    path: '/book/:sourceId/:bookId',
    name: 'BookDetail',
    component: () => import('@/views/BookDetailView.vue'),
    meta: { title: '书籍详情' },
  },
  {
    path: '/chapter/:sourceId/:bookId/:chapterId',
    name: 'Chapter',
    component: () => import('@/views/ChapterView.vue'),
    meta: { title: '阅读' },
  },
  {
    path: '/shelf',
    name: 'Shelf',
    component: () => import('@/views/ShelfView.vue'),
    meta: { title: '我的书架' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
})

router.afterEach((to) => {
  if (to.meta.title) {
    document.title = to.meta.title as string
  }
})

export default router
