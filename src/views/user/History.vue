<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useLibraryStore } from '@/stores/library'
import { useUserStore } from '@/stores/user'
import type { Reservation, Seat, TimeSlot, Library } from '@/types'

const libraryStore = useLibraryStore()
const userStore = useUserStore()

const statusFilter = ref<string>('all')

const userReservations = computed(() => {
  if (!userStore.currentUser) return []
  let reservations = libraryStore.getUserReservations(userStore.currentUser.id)
  if (statusFilter.value !== 'all') {
    reservations = reservations.filter(r => r.status === statusFilter.value)
  }
  return reservations
})

const getSeat = (seatId: string): Seat | undefined => {
  return libraryStore.getSeatById(seatId)
}

const getTimeSlot = (timeSlotId: string): TimeSlot | undefined => {
  return libraryStore.getTimeSlotById(timeSlotId)
}

const getLibrary = (libraryId: string): Library | undefined => {
  return libraryStore.getLibraryById(libraryId)
}

const statusMap: Record<string, { text: string; class: string }> = {
  pending: { text: '待确认', class: 'status-pending' },
  confirmed: { text: '已确认', class: 'status-confirmed' },
  checked_in: { text: '已签到', class: 'status-checked_in' },
  completed: { text: '已完成', class: 'status-completed' },
  cancelled: { text: '已取消', class: 'status-cancelled' },
  expired: { text: '已过期', class: 'status-expired' }
}

const statusOptions = [
  { label: '全部状态', value: 'all' },
  { label: '待确认', value: 'pending' },
  { label: '已确认', value: 'confirmed' },
  { label: '已签到', value: 'checked_in' },
  { label: '已完成', value: 'completed' },
  { label: '已取消', value: 'cancelled' }
]

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">预约记录</div>
    
    <div class="action-bar">
      <div class="search-box">
        <el-select v-model="statusFilter" placeholder="筛选状态" clearable style="width: 140px;">
          <el-option
            v-for="option in statusOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>
    </div>

    <div v-if="userReservations.length === 0" class="empty-state">
      <el-icon><DocumentRemove /></el-icon>
      <div style="margin-top: 16px; font-size: 16px;">暂无预约记录</div>
      <div style="margin-top: 8px; color: #909399;">
        去<a href="/reservation" style="color: #409eff;">预约座位</a>吧
      </div>
    </div>
    
    <div v-else>
      <div
        v-for="reservation in userReservations"
        :key="reservation.id"
        class="reservation-card"
      >
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div style="flex: 1;">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
              <span class="status-tag" :class="statusMap[reservation.status].class">
                {{ statusMap[reservation.status].text }}
              </span>
              <span style="font-size: 14px; color: #909399;">
                <el-icon><OfficeBuilding /></el-icon>
                {{ getLibrary(reservation.libraryId)?.name }}
              </span>
            </div>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px;">
              <div>
                <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">座位编号</div>
                <div style="font-size: 16px; font-weight: 500; color: #333;">
                  {{ getSeat(reservation.seatId)?.number }}
                </div>
              </div>
              <div>
                <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">预约日期</div>
                <div style="font-size: 16px; color: #333;">{{ reservation.date }}</div>
              </div>
              <div>
                <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">时间段</div>
                <div style="font-size: 16px; color: #333;">
                  {{ getTimeSlot(reservation.timeSlotId)?.startTime }} - {{ getTimeSlot(reservation.timeSlotId)?.endTime }}
                </div>
              </div>
              <div v-if="reservation.checkInTime">
                <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">签到时间</div>
                <div style="font-size: 16px; color: #67c23a;">{{ reservation.checkInTime }}</div>
              </div>
              <div v-if="reservation.checkOutTime">
                <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">签退时间</div>
                <div style="font-size: 16px; color: #909399;">{{ reservation.checkOutTime }}</div>
              </div>
            </div>
          </div>
          
          <div style="margin-left: 16px;">
            <el-tag type="info" style="font-size: 12px;">
              预约号：{{ reservation.id }}
            </el-tag>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
