<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const activeMenu = ref('dashboard')

const menuItems = [
  { index: 'dashboard', title: '统计概览', icon: 'DataLine' },
  { index: 'libraries', title: '图书馆管理', icon: 'OfficeBuilding' },
  { index: 'seats', title: '座位管理', icon: 'Grid' },
  { index: 'users', title: '用户管理', icon: 'User' }
]

const handleSelect = (index: string) => {
  router.push(`/admin/${index}`)
}

const handleLogout = () => {
  ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    userStore.logout()
    router.push('/login')
  }).catch(() => {})
}
</script>

<template>
  <div class="admin-layout">
    <el-aside class="admin-sidebar">
      <div class="admin-logo">
        <el-icon :size="24"><Setting /></el-icon>
        <span style="margin-left: 8px;">管理后台</span>
      </div>
      
      <el-menu
        v-model="activeMenu"
        class="admin-menu"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
        router
        @select="handleSelect"
      >
        <el-menu-item
          v-for="item in menuItems"
          :key="item.index"
          :index="`/admin/${item.index}`"
        >
          <el-icon>
            <component :is="item.icon" />
          </el-icon>
          <template #title>{{ item.title }}</template>
        </el-menu-item>
      </el-menu>
    </el-aside>
    
    <div class="admin-content">
      <el-header class="admin-header">
        <div style="font-size: 18px; font-weight: bold; color: #333;">
          图书馆座位预约管理系统
        </div>
        
        <div style="display: flex; align-items: center; gap: 16px;">
          <span style="color: #606266;">
            <el-icon><User /></el-icon>
            <span style="margin-left: 4px;">{{ userStore.currentUser?.name }}</span>
          </span>
          <el-button text type="danger" @click="handleLogout">
            <el-icon><SwitchButton /></el-icon>
            退出登录
          </el-button>
        </div>
      </el-header>
      
      <el-main class="admin-main">
        <router-view />
      </el-main>
    </div>
  </div>
</template>
