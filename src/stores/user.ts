import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User } from '@/types'
import { mockUsers } from '@/utils/mockData'

export const useUserStore = defineStore('user', () => {
  const currentUser = ref<User | null>(null)
  const isLoggedIn = ref(false)

  const login = (username: string, password: string): boolean => {
    if (username === 'superadmin' && password === 'super123') {
      const superAdmin = mockUsers.find(u => u.role === 'super_admin')
      if (superAdmin) {
        currentUser.value = superAdmin
        isLoggedIn.value = true
        localStorage.setItem('token', 'mock-super-admin-token')
        localStorage.setItem('user', JSON.stringify(superAdmin))
        return true
      }
    }
    if (username === 'admin' && password === 'admin123') {
      const admin = mockUsers.find(u => u.role === 'admin')
      if (admin) {
        currentUser.value = admin
        isLoggedIn.value = true
        localStorage.setItem('token', 'mock-admin-token')
        localStorage.setItem('user', JSON.stringify(admin))
        return true
      }
    }
    if (username === 'student1' && password === 'user123') {
      const user = mockUsers.find(u => u.role === 'user')
      if (user) {
        currentUser.value = user
        isLoggedIn.value = true
        localStorage.setItem('token', 'mock-user-token')
        localStorage.setItem('user', JSON.stringify(user))
        return true
      }
    }
    return false
  }

  const logout = () => {
    currentUser.value = null
    isLoggedIn.value = false
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  const initFromStorage = () => {
    const userStr = localStorage.getItem('user')
    if (userStr) {
      try {
        currentUser.value = JSON.parse(userStr) as User
        isLoggedIn.value = true
      } catch {
        localStorage.removeItem('user')
        localStorage.removeItem('token')
      }
    }
  }

  return {
    currentUser,
    isLoggedIn,
    login,
    logout,
    initFromStorage
  }
})
