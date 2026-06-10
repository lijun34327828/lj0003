import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/components/layout/MainLayout.vue'
import CalendarPage from '@/pages/CalendarPage.vue'

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      {
        path: '',
        name: 'calendar',
        component: CalendarPage,
      },
      {
        path: 'schedules',
        name: 'schedules',
        component: () => import('@/pages/SchedulesPage.vue'),
      },
      {
        path: 'rooms',
        name: 'rooms',
        component: () => import('@/pages/RoomsPage.vue'),
      },
      {
        path: 'devices',
        name: 'devices',
        component: () => import('@/pages/DevicesPage.vue'),
      },
      {
        path: 'team',
        name: 'team',
        component: () => import('@/pages/TeamPage.vue'),
      },
      {
        path: 'archive',
        name: 'archive',
        component: () => import('@/pages/ArchivePage.vue'),
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
