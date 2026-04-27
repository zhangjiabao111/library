<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const activeMenu = ref('')

const menuItems = [
  { index: '/admin/dashboard', title: '统计概览', icon: 'DataLine' },
  { index: '/admin/libraries', title: '图书馆管理', icon: 'OfficeBuilding' },
  { index: '/admin/seats', title: '座位管理', icon: 'Grid' },
  { index: '/admin/users', title: '用户管理', icon: 'User' },
  { index: '/admin/settings', title: '系统设置', icon: 'Setting' }
]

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

onMounted(() => {
  activeMenu.value = route.path
})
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
      >
        <el-menu-item
          v-for="item in menuItems"
          :key="item.index"
          :index="item.index"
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
          <el-button link type="danger" @click="handleLogout">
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
