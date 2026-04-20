<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { useLibraryStore } from '@/stores/library'

const router = useRouter()
const userStore = useUserStore()
const libraryStore = useLibraryStore()

const activeMenu = ref('reservation')

const currentLibraryId = computed({
  get: () => libraryStore.currentLibraryId,
  set: (val) => libraryStore.setCurrentLibrary(val)
})

const libraries = computed(() => libraryStore.libraries)

const menuItems = [
  { index: 'reservation', title: '座位预约', icon: 'Calendar' },
  { index: 'checkin', title: '签到管理', icon: 'Tickets' },
  { index: 'history', title: '预约记录', icon: 'List' },
  { index: 'favorites', title: '我的收藏', icon: 'Star' },
  { index: 'profile', title: '个人中心', icon: 'User' }
]

const handleSelect = (index: string) => {
  router.push(`/${index}`)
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

onMounted(() => {
  const path = router.currentRoute.value.path.substring(1)
  if (menuItems.some(item => item.index === path)) {
    activeMenu.value = path
  }
})
</script>

<template>
  <div class="user-layout">
    <el-header class="user-header" height="60">
      <div style="display: flex; align-items: center; gap: 32px;">
        <div class="user-logo">
          <el-icon :size="28">
            <OfficeBuilding />
          </el-icon>
          <span>图书馆座位预约系统</span>
        </div>
        
        <el-menu
          v-model="activeMenu"
          mode="horizontal"
          background-color="transparent"
          text-color="rgba(255,255,255,0.9)"
          active-text-color="#fff"
          router
          @select="handleSelect"
        >
          <el-menu-item v-for="item in menuItems" :key="item.index" :index="item.index">
            <template #title>
              <el-icon>
                <component :is="item.icon" />
              </el-icon>
              <span>{{ item.title }}</span>
            </template>
          </el-menu-item>
        </el-menu>
      </div>
      
      <div style="display: flex; align-items: center; gap: 24px;">
        <div class="library-selector">
          <el-icon><Location /></el-icon>
          <el-select
            v-model="currentLibraryId"
            placeholder="选择图书馆"
            @change="() => activeMenu = 'reservation'"
          >
            <el-option
              v-for="lib in libraries"
              :key="lib.id"
              :label="lib.name"
              :value="lib.id"
            />
          </el-select>
        </div>
        
        <el-dropdown @command="handleLogout">
          <span class="user-info">
            <el-avatar :size="32">
              <el-icon><User /></el-icon>
            </el-avatar>
            <span>{{ userStore.currentUser?.name }}</span>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>
    
    <el-main class="user-main">
      <router-view />
    </el-main>
  </div>
</template>
