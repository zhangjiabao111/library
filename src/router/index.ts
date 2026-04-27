import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/',
    component: () => import('@/layouts/UserLayout.vue'),
    redirect: '/reservation',
    children: [
      {
        path: 'reservation',
        name: 'Reservation',
        component: () => import('@/views/user/Reservation.vue'),
        meta: { title: '座位预约', requiresAuth: true, role: 'user' }
      },
      {
        path: 'checkin',
        name: 'CheckIn',
        component: () => import('@/views/user/CheckIn.vue'),
        meta: { title: '签到管理', requiresAuth: true, role: 'user' }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/user/Profile.vue'),
        meta: { title: '个人中心', requiresAuth: true, role: 'user' }
      },
      {
        path: 'favorites',
        name: 'Favorites',
        component: () => import('@/views/user/Favorites.vue'),
        meta: { title: '我的收藏', requiresAuth: true, role: 'user' }
      },
      {
        path: 'history',
        name: 'History',
        component: () => import('@/views/user/History.vue'),
        meta: { title: '预约记录', requiresAuth: true, role: 'user' }
      }
    ]
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/Dashboard.vue'),
        meta: { title: '统计概览', requiresAuth: true, role: 'admin' }
      },
      {
        path: 'seats',
        name: 'AdminSeats',
        component: () => import('@/views/admin/Seats.vue'),
        meta: { title: '座位管理', requiresAuth: true, role: 'admin' }
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/admin/Users.vue'),
        meta: { title: '用户管理', requiresAuth: true, role: 'admin' }
      },
      {
        path: 'libraries',
        name: 'AdminLibraries',
        component: () => import('@/views/admin/Libraries.vue'),
        meta: { title: '图书馆管理', requiresAuth: true, role: 'admin' }
      },
      {
        path: 'settings',
        name: 'AdminSettings',
        component: () => import('@/views/admin/Settings.vue'),
        meta: { title: '系统设置', requiresAuth: true, role: 'admin' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from) => {
  document.title = to.meta.title ? `${to.meta.title} - 图书馆座位预约系统` : '图书馆座位预约系统'

  const userStore = useUserStore()
  userStore.initFromStorage()

  const userRole = userStore.currentUser?.role as string | undefined
  const isLoggedIn = userStore.isLoggedIn
  const requiresAuth = to.meta.requiresAuth as boolean | undefined
  const requiredRole = to.meta.role as string | undefined

  if (to.name === 'Login' && isLoggedIn) {
    if (userRole === 'admin' || userRole === 'super_admin') {
      if (from.name !== 'AdminDashboard') {
        return { name: 'AdminDashboard' }
      }
    } else {
      if (from.name !== 'Reservation') {
        return { name: 'Reservation' }
      }
    }
    return false
  }

  if (requiresAuth && !isLoggedIn) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }

  if (requiresAuth && requiredRole && isLoggedIn) {
    const canAccess = (requiredRole === 'admin' && (userRole === 'admin' || userRole === 'super_admin')) ||
                     (requiredRole === 'user' && (userRole === 'user' || userRole === 'admin' || userRole === 'super_admin')) ||
                     userRole === requiredRole

    if (!canAccess) {
      if (userRole === 'admin' || userRole === 'super_admin') {
        if (to.name !== 'AdminDashboard') {
          return { name: 'AdminDashboard' }
        }
      } else {
        if (to.name !== 'Reservation') {
          return { name: 'Reservation' }
        }
      }
      return false
    }
  }

  return true
})

export default router
