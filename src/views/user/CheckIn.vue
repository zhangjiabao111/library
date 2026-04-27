<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLibraryStore } from '@/stores/library'
import { useUserStore } from '@/stores/user'
import type { Reservation, Seat, TimeSlot, Library } from '@/types'

const libraryStore = useLibraryStore()
const userStore = useUserStore()

const activeTab = ref('current')

const userReservations = computed(() => {
  if (!userStore.currentUser) return []
  return libraryStore.getUserReservations(userStore.currentUser.id)
})

const currentReservations = computed(() => {
  const today = new Date().toISOString().split('T')[0]
  return userReservations.value.filter(
    r => ['pending', 'confirmed', 'checked_in'].includes(r.status) && r.date >= today
  )
})

const pendingReservations = computed(() => {
  return currentReservations.value.filter(r => r.status !== 'checked_in')
})

const historyReservations = computed(() => {
  return userReservations.value.filter(r => ['completed', 'cancelled', 'expired'].includes(r.status))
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

const handleCheckIn = (reservation: Reservation) => {
  ElMessageBox.confirm(
    '确认签到？签到后请按时离开座位。',
    '签到确认',
    {
      confirmButtonText: '确认签到',
      cancelButtonText: '取消',
      type: 'info'
    }
  ).then(() => {
    const success = libraryStore.checkIn(reservation.id)
    if (success) {
      ElMessage.success('签到成功！')
    } else {
      ElMessage.error('签到失败')
    }
  }).catch(() => {})
}

const handleCheckOut = (reservation: Reservation) => {
  ElMessageBox.confirm(
    '确认签退？签退后将结束本次预约。',
    '签退确认',
    {
      confirmButtonText: '确认签退',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const success = libraryStore.checkOut(reservation.id)
    if (success) {
      ElMessage.success('签退成功！')
    } else {
      ElMessage.error('签退失败')
    }
  }).catch(() => {})
}

const handleCancel = (reservation: Reservation) => {
  ElMessageBox.confirm(
    '确定要取消此预约吗？',
    '取消预约',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const success = libraryStore.cancelReservation(reservation.id)
    if (success) {
      ElMessage.success('预约已取消')
    } else {
      ElMessage.error('取消失败')
    }
  }).catch(() => {})
}

const canCheckIn = (reservation: Reservation) => {
  if (reservation.status !== 'confirmed') return false
  const timeSlot = getTimeSlot(reservation.timeSlotId)
  if (!timeSlot) return false
  
  const now = new Date()
  const today = now.toISOString().split('T')[0]
  if (reservation.date !== today) return false
  
  const [startHour, startMin] = timeSlot.startTime.split(':').map(Number)
  const startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), startHour, startMin)
  const fifteenMinutesBefore = new Date(startTime.getTime() - 15 * 60 * 1000)
  const fifteenMinutesAfter = new Date(startTime.getTime() + 15 * 60 * 1000)
  
  return now >= fifteenMinutesBefore && now <= fifteenMinutesAfter
}

const getCheckInHint = (reservation: Reservation) => {
  const timeSlot = getTimeSlot(reservation.timeSlotId)
  if (!timeSlot) return ''
  return `签到时间：${timeSlot.startTime} 前后15分钟`
}

const checkedInReservation = computed(() => {
  return currentReservations.value.find(r => r.status === 'checked_in')
})

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">签到管理</div>
    
    <div v-if="checkedInReservation" class="checkin-card">
      <div style="font-size: 16px; opacity: 0.9;">当前预约</div>
      <div class="seat-number">
        {{ getSeat(checkedInReservation.seatId)?.number }}
      </div>
      <div style="font-size: 16px; margin-bottom: 8px;">
        {{ getLibrary(checkedInReservation.libraryId)?.name }}
      </div>
      <div style="opacity: 0.8;">
        {{ checkedInReservation.date }}
        <span style="margin: 0 12px;">|</span>
        {{ getTimeSlot(checkedInReservation.timeSlotId)?.startTime }} - {{ getTimeSlot(checkedInReservation.timeSlotId)?.endTime }}
      </div>
      <div class="checkin-time" style="margin-top: 16px;">
        签到时间：{{ checkedInReservation.checkInTime }}
      </div>
      <el-button
        type="danger"
        size="large"
        style="margin-top: 24px;"
        @click="handleCheckOut(checkedInReservation)"
      >
        <el-icon><SwitchButton /></el-icon>
        签退
      </el-button>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="当前预约" name="current">
        <div v-if="currentReservations.length === 0" class="empty-state">
          <el-icon><DocumentRemove /></el-icon>
          <div style="margin-top: 16px; font-size: 16px;">暂无当前预约</div>
          <div style="margin-top: 8px; color: #909399;">
            去<a href="/reservation" style="color: #409eff;">预约座位</a>吧
          </div>
        </div>
        
        <div v-else>
          <div
            v-for="reservation in pendingReservations"
            :key="reservation.id"
            class="reservation-card"
          >
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
              <div style="flex: 1;">
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                  <span class="status-tag" :class="statusMap[reservation.status].class">
                    {{ statusMap[reservation.status].text }}
                  </span>
                  <span style="font-size: 14px; color: #909399;">
                    {{ getLibrary(reservation.libraryId)?.name }}
                  </span>
                </div>
                
                <div style="display: flex; flex-wrap: wrap; gap: 24px; margin-bottom: 12px;">
                  <div>
                    <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">座位</div>
                    <div style="font-size: 16px; font-weight: 500; color: #333;">
                      {{ getSeat(reservation.seatId)?.number }}
                    </div>
                  </div>
                  <div>
                    <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">日期</div>
                    <div style="font-size: 16px; color: #333;">{{ reservation.date }}</div>
                  </div>
                  <div>
                    <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">时间段</div>
                    <div style="font-size: 16px; color: #333;">
                      {{ getTimeSlot(reservation.timeSlotId)?.startTime }} - {{ getTimeSlot(reservation.timeSlotId)?.endTime }}
                    </div>
                  </div>
                </div>
                
                <div v-if="reservation.status === 'confirmed'" style="font-size: 12px; color: #e6a23c;">
                  <el-icon><Warning /></el-icon>
                  {{ getCheckInHint(reservation) }}
                </div>
              </div>
              
              <div style="display: flex; flex-direction: column; gap: 8px;">
                <el-button
                  v-if="reservation.status === 'confirmed'"
                  type="primary"
                  :disabled="!canCheckIn(reservation)"
                  @click="handleCheckIn(reservation)"
                >
                  <el-icon><CircleCheck /></el-icon>
                  签到
                </el-button>
                <el-button
                  v-if="['pending', 'confirmed'].includes(reservation.status)"
                  type="danger"
                  link
                  @click="handleCancel(reservation)"
                >
                  取消预约
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="预约记录" name="history">
        <div v-if="historyReservations.length === 0" class="empty-state">
          <el-icon><DocumentRemove /></el-icon>
          <div style="margin-top: 16px; font-size: 16px;">暂无历史记录</div>
        </div>
        
        <div v-else>
          <div
            v-for="reservation in historyReservations"
            :key="reservation.id"
            class="reservation-card"
          >
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
              <div style="flex: 1;">
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                  <span class="status-tag" :class="statusMap[reservation.status].class">
                    {{ statusMap[reservation.status].text }}
                  </span>
                  <span style="font-size: 14px; color: #909399;">
                    {{ getLibrary(reservation.libraryId)?.name }}
                  </span>
                </div>
                
                <div style="display: flex; flex-wrap: wrap; gap: 24px;">
                  <div>
                    <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">座位</div>
                    <div style="font-size: 16px; color: #333;">
                      {{ getSeat(reservation.seatId)?.number }}
                    </div>
                  </div>
                  <div>
                    <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">日期</div>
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
                    <div style="font-size: 16px; color: #333;">{{ reservation.checkInTime }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>
