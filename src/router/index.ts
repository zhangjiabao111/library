import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: () => import('@/layouts/UserLayout.vue'),
    redirect: '/reservation',
    meta: { requiresAuth: true, role: 'user' },
    children: [
      {
        path: 'reservation',
        name: 'Reservation',
        component: () => import('@/views/user/Reservation.vue'),
        meta: { title: '座位预约' }
      },
      {
        path: 'checkin',
        name: 'CheckIn',
        component: () => import('@/views/user/CheckIn.vue'),
        meta: { title: '签到管理' }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/user/Profile.vue'),
        meta: { title: '个人中心' }
      },
      {
        path: 'favorites',
        name: 'Favorites',
        component: () => import('@/views/user/Favorites.vue'),
        meta: { title: '我的收藏' }
      },
      {
        path: 'history',
        name: 'History',
        component: () => import('@/views/user/History.vue'),
        meta: { title: '预约记录' }
      }
    ]
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/admin/dashboard',
    meta: { requiresAuth: true, role: 'admin' },
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/Dashboard.vue'),
        meta: { title: '统计概览' }
      },
      {
        path: 'seats',
        name: 'AdminSeats',
        component: () => import('@/views/admin/Seats.vue'),
        meta: { title: '座位管理' }
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/admin/Users.vue'),
        meta: { title: '用户管理' }
      },
      {
        path: 'libraries',
        name: 'AdminLibraries',
        component: () => import('@/views/admin/Libraries.vue'),
        meta: { title: '图书馆管理' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, _from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 图书馆座位预约系统` : '图书馆座位预约系统'
  
  const userStore = useUserStore()
  userStore.initFromStorage()

  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }

  if (to.meta.role && userStore.currentUser?.role !== to.meta.role) {
    if (userStore.currentUser?.role === 'admin') {
      next({ name: 'AdminDashboard' })
    } else {
      next({ name: 'Reservation' })
    }
    return
  }

  if (to.name === 'Login' && userStore.isLoggedIn) {
    if (userStore.currentUser?.role === 'admin') {
      next({ name: 'AdminDashboard' })
    } else {
      next({ name: 'Reservation' })
    }
    return
  }

  next()
})

export default router
