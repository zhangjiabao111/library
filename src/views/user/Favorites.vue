<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLibraryStore } from '@/stores/library'
import { useUserStore } from '@/stores/user'
import type { Seat, Library } from '@/types'

const router = useRouter()
const libraryStore = useLibraryStore()
const userStore = useUserStore()

const libraryFilter = ref<string>('all')

const userFavorites = computed(() => {
  if (!userStore.currentUser) return []
  return libraryStore.getUserFavorites(userStore.currentUser.id)
})

const favoriteSeats = computed(() => {
  return userFavorites.value
    .map(fav => {
      const seat = libraryStore.getSeatById(fav.seatId)
      return { favorite: fav, seat }
    })
    .filter(item => item.seat)
    .filter(item => libraryFilter.value === 'all' || item.seat?.libraryId === libraryFilter.value)
})

const libraries = computed(() => libraryStore.libraries)

const getLibrary = (libraryId: string): Library | undefined => {
  return libraryStore.getLibraryById(libraryId)
}

const seatTypeNames: Record<string, string> = {
  single: '单人座',
  double: '双人座',
  study_room: '研讨间',
  computer: '电脑座'
}

const statusNames: Record<string, string> = {
  available: '可预约',
  reserved: '已预约',
  occupied: '使用中',
  maintenance: '维护中'
}

const handleRemoveFavorite = (seatId: string) => {
  ElMessageBox.confirm(
    '确定要取消收藏此座位吗？',
    '取消收藏',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    if (userStore.currentUser) {
      libraryStore.toggleFavorite(userStore.currentUser.id, seatId)
      ElMessage.success('已取消收藏')
    }
  }).catch(() => {})
}

const handleReserve = (seat: Seat) => {
  if (seat.status !== 'available') {
    ElMessage.warning('该座位当前不可预约')
    return
  }
  router.push('/reservation')
}

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">我的收藏</div>
    
    <div class="action-bar">
      <div class="search-box">
        <el-select v-model="libraryFilter" placeholder="筛选图书馆" clearable style="width: 180px;">
          <el-option label="全部图书馆" value="all" />
          <el-option
            v-for="lib in libraries"
            :key="lib.id"
            :label="lib.name"
            :value="lib.id"
          />
        </el-select>
      </div>
    </div>

    <div v-if="favoriteSeats.length === 0" class="empty-state">
      <el-icon><Star /></el-icon>
      <div style="margin-top: 16px; font-size: 16px;">暂无收藏的座位</div>
      <div style="margin-top: 8px; color: #909399;">
        在<a href="/reservation" style="color: #409eff;">座位预约</a>中收藏喜欢的座位吧
      </div>
    </div>
    
    <div v-else class="quick-stats" style="grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));">
      <div
        v-for="item in favoriteSeats"
        :key="item.favorite.id"
        class="quick-stat-item"
        style="flex-direction: column; align-items: stretch;"
      >
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div
              :class="[
                'quick-stat-icon',
                item.seat?.status === 'available' ? 'bg-green-100 text-green-600' :
                item.seat?.status === 'reserved' ? 'bg-orange-100 text-orange-600' :
                item.seat?.status === 'occupied' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'
              ]"
              style="width: 48px; height: 48px;"
            >
              <el-icon>
                <component :is="item.seat?.type === 'double' ? 'UserFilled' : item.seat?.type === 'study_room' ? 'OfficeBuilding' : item.seat?.type === 'computer' ? 'Monitor' : 'User'" />
              </el-icon>
            </div>
            <div>
              <div style="font-size: 18px; font-weight: bold; color: #333;">
                {{ item.seat?.number }}
              </div>
              <div style="font-size: 12px; color: #909399;">
                {{ getLibrary(item.seat?.libraryId || '')?.name }}
              </div>
            </div>
          </div>
          <el-tag
            :type="
              item.seat?.status === 'available' ? 'success' :
              item.seat?.status === 'reserved' ? 'warning' :
              item.seat?.status === 'occupied' ? 'danger' : 'info'
            "
          >
            {{ statusNames[item.seat?.status || ''] }}
          </el-tag>
        </div>
        
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px;">
          <el-tag size="small" type="info">
            {{ seatTypeNames[item.seat?.type || ''] }}
          </el-tag>
          <el-tag v-for="f in item.seat?.features" :key="f" size="small">
            {{ f }}
          </el-tag>
        </div>
        
        <div style="display: flex; gap: 8px;">
          <el-button
            type="primary"
            size="small"
            :disabled="item.seat?.status !== 'available'"
            @click="item.seat && handleReserve(item.seat)"
            style="flex: 1;"
          >
            立即预约
          </el-button>
          <el-button
            type="danger"
            size="small"
            text
            @click="item.seat && handleRemoveFavorite(item.seat.id)"
          >
            取消收藏
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>
