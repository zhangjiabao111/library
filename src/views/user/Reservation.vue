<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLibraryStore } from '@/stores/library'
import { useUserStore } from '@/stores/user'
import type { Seat, TimeSlot } from '@/types'

const libraryStore = useLibraryStore()
const userStore = useUserStore()

const currentLibrary = computed(() => libraryStore.currentLibrary)
const currentSeats = computed(() => libraryStore.currentSeats)
const timeSlots = computed(() => libraryStore.timeSlots)

const selectedDate = ref(new Date())
const selectedTimeSlot = ref<string>('')
const selectedSeatType = ref<string>('all')
const selectedFloor = ref<number>(1)
const selectedSeat = ref<Seat | null>(null)
const showReservationDialog = ref(false)

const showSeatDrawer = computed({
  get: () => selectedSeat.value !== null,
  set: (val: boolean) => {
    if (!val) {
      selectedSeat.value = null
    }
  }
})

const seatTypes = [
  { label: '全部类型', value: 'all' },
  { label: '单人座', value: 'single' },
  { label: '双人座', value: 'double' },
  { label: '研讨间', value: 'study_room' },
  { label: '电脑座', value: 'computer' }
]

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

const floors = computed(() => {
  if (!currentLibrary.value) return [1]
  const floorList: number[] = []
  for (let i = 1; i <= currentLibrary.value.floors; i++) {
    floorList.push(i)
  }
  return floorList
})

const filteredSeats = computed(() => {
  let seats = libraryStore.getSeatsByFloor(selectedFloor.value)
  if (selectedSeatType.value !== 'all') {
    seats = seats.filter(s => s.type === selectedSeatType.value)
  }
  return seats
})

const stats = computed(() => {
  const seats = currentSeats.value
  return {
    total: seats.length,
    available: seats.filter(s => s.status === 'available').length,
    reserved: seats.filter(s => s.status === 'reserved').length,
    occupied: seats.filter(s => s.status === 'occupied').length
  }
})

const isTimeSlotDisabled = (slot: TimeSlot) => {
  const now = new Date()
  const today = now.toDateString()
  const selectedDateStr = selectedDate.value.toDateString()
  
  if (selectedDateStr > today) return false
  if (selectedDateStr < today) return true
  
  const currentTime = now.getHours() * 60 + now.getMinutes()
  const [startHour] = slot.startTime.split(':').map(Number)
  const startTime = startHour * 60
  return currentTime >= startTime
}

const handleSeatClick = (seat: Seat) => {
  if (seat.status === 'maintenance') {
    ElMessage.warning('该座位正在维护中')
    return
  }
  if (seat.status === 'occupied') {
    ElMessage.warning('该座位正在使用中')
    return
  }
  if (seat.status === 'reserved') {
    ElMessage.warning('该座位已被预约')
    return
  }
  selectedSeat.value = seat
}

const handleReservation = async () => {
  if (!selectedSeat.value) {
    ElMessage.warning('请先选择座位')
    return
  }
  if (!selectedTimeSlot.value) {
    ElMessage.warning('请选择预约时间段')
    return
  }

  try {
    await ElMessageBox.confirm(
      `确认预约 ${selectedSeat.value.number} (${seatTypeNames[selectedSeat.value.type]})？\n预约时间：${selectedDate.value.toLocaleDateString()} ${libraryStore.getTimeSlotById(selectedTimeSlot.value)?.startTime} - ${libraryStore.getTimeSlotById(selectedTimeSlot.value)?.endTime}`,
      '确认预约',
      {
        confirmButtonText: '确认预约',
        cancelButtonText: '取消',
        type: 'info'
      }
    )

    const dateStr = selectedDate.value.toISOString().split('T')[0]
    const reservation = libraryStore.createReservation(
      userStore.currentUser!.id,
      selectedSeat.value.id,
      dateStr,
      selectedTimeSlot.value
    )

    if (reservation) {
      ElMessage.success('预约成功！请在预约时间开始后15分钟内签到')
      selectedSeat.value = null
      showReservationDialog.value = false
    } else {
      ElMessage.error('预约失败，该座位可能已被他人预约')
    }
  } catch {
    // 用户取消
  }
}

const toggleFavorite = (seat: Seat, event: MouseEvent) => {
  event.stopPropagation()
  if (!userStore.currentUser) return
  libraryStore.toggleFavorite(userStore.currentUser.id, seat.id)
  ElMessage.success(libraryStore.isFavorite(userStore.currentUser.id, seat.id) ? '已添加收藏' : '已取消收藏')
}

const isFavorite = (seatId: string) => {
  if (!userStore.currentUser) return false
  return libraryStore.isFavorite(userStore.currentUser.id, seatId)
}

onMounted(() => {
  if (timeSlots.value.length > 0) {
    const availableSlot = timeSlots.value.find(slot => !isTimeSlotDisabled(slot))
    if (availableSlot) {
      selectedTimeSlot.value = availableSlot.id
    }
  }
})

watch(libraryStore.currentLibraryId, () => {
  selectedFloor.value = 1
  selectedSeat.value = null
})
</script>

<template>
  <div>
    <div class="page-title">座位预约</div>
    
    <div class="quick-stats">
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #ecf5ff; color: #409eff;">
          <el-icon><Grid /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">总座位数</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #e6f7e6; color: #67c23a;">
          <el-icon><CircleCheck /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value" style="color: #67c23a;">{{ stats.available }}</div>
          <div class="stat-label">可预约</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fdf6ec; color: #e6a23c;">
          <el-icon><Clock /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value" style="color: #e6a23c;">{{ stats.reserved }}</div>
          <div class="stat-label">已预约</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fef0f0; color: #f56c6c;">
          <el-icon><User /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value" style="color: #f56c6c;">{{ stats.occupied }}</div>
          <div class="stat-label">使用中</div>
        </div>
      </div>
    </div>

    <div class="filter-card">
      <div style="display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-end;">
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">选择日期</div>
          <el-date-picker
            v-model="selectedDate"
            type="date"
            placeholder="选择日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :disabled-date="(date: Date) => date < new Date(new Date().setHours(0, 0, 0, 0) - 1)"
          />
        </div>
        
        <div style="flex: 1; min-width: 300px;">
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">选择时间段</div>
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            <div
              v-for="slot in timeSlots"
              :key="slot.id"
              :class="[
                'time-slot',
                { selected: selectedTimeSlot === slot.id, disabled: isTimeSlotDisabled(slot) }
              ]"
              @click="!isTimeSlotDisabled(slot) && (selectedTimeSlot = slot.id)"
            >
              {{ slot.startTime }} - {{ slot.endTime }}
            </div>
          </div>
        </div>
        
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">座位类型</div>
          <el-select v-model="selectedSeatType" placeholder="座位类型" style="width: 120px;">
            <el-option
              v-for="type in seatTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
        </div>
      </div>
    </div>

    <div class="filter-card">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div class="floor-nav">
          <div
            v-for="floor in floors"
            :key="floor"
            :class="['floor-nav-item', { active: selectedFloor === floor }]"
            @click="selectedFloor = floor"
          >
            {{ floor }}楼
          </div>
        </div>
        
        <div style="display: flex; gap: 24px; align-items: center;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 16px; height: 16px; border-radius: 4px; background: #e6f7e6; border: 2px solid #67c23a;"></div>
            <span style="font-size: 12px; color: #606266;">可预约</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 16px; height: 16px; border-radius: 4px; background: #fdf6ec; border: 2px solid #e6a23c;"></div>
            <span style="font-size: 12px; color: #606266;">已预约</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 16px; height: 16px; border-radius: 4px; background: #fef0f0; border: 2px solid #f56c6c;"></div>
            <span style="font-size: 12px; color: #606266;">使用中</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 16px; height: 16px; border-radius: 4px; background: #f4f4f5; border: 2px solid #909399;"></div>
            <span style="font-size: 12px; color: #606266;">维护中</span>
          </div>
        </div>
      </div>
    </div>

    <div class="seat-grid">
      <div
        v-for="seat in filteredSeats"
        :key="seat.id"
        :class="[
          'seat-item',
          `seat-${seat.status}`,
          { 'seat-selected': selectedSeat?.id === seat.id }
        ]"
        @click="handleSeatClick(seat)"
      >
        <div class="favorite-btn" @click="toggleFavorite(seat, $event)">
          <el-icon :color="isFavorite(seat.id) ? '#f56c6c' : '#c0c4cc'">
            <component :is="isFavorite(seat.id) ? 'StarFilled' : 'Star'" />
          </el-icon>
        </div>
        <el-icon :size="20">
          <component :is="seat.type === 'double' ? 'UserFilled' : seat.type === 'study_room' ? 'OfficeBuilding' : seat.type === 'computer' ? 'Monitor' : 'User'" />
        </el-icon>
        <div style="font-size: 10px; margin-top: 4px;">{{ seat.number.split('-').slice(-2).join('-') }}</div>
      </div>
    </div>

    <el-dialog v-model="showReservationDialog" title="预约详情" width="500px">
      <div v-if="selectedSeat" style="padding: 20px 0;">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="座位编号">{{ selectedSeat.number }}</el-descriptions-item>
          <el-descriptions-item label="座位类型">{{ seatTypeNames[selectedSeat.type] }}</el-descriptions-item>
          <el-descriptions-item label="座位状态">{{ statusNames[selectedSeat.status] }}</el-descriptions-item>
          <el-descriptions-item label="配套设施">
            <el-tag v-for="f in selectedSeat.features" :key="f" size="small" style="margin-right: 4px;">{{ f }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="预约日期">{{ selectedDate.toLocaleDateString() }}</el-descriptions-item>
          <el-descriptions-item label="预约时间段">
            {{ libraryStore.getTimeSlotById(selectedTimeSlot)?.startTime }} - {{ libraryStore.getTimeSlotById(selectedTimeSlot)?.endTime }}
          </el-descriptions-item>
        </el-descriptions>
        
        <el-alert
          type="info"
          style="margin-top: 20px;"
          :closable="false"
          show-icon
          title="温馨提示"
          description="请在预约时间段开始后15分钟内完成签到，否则预约将自动取消。"
        />
      </div>
      <template #footer>
        <el-button @click="showReservationDialog = false">取消</el-button>
        <el-button type="primary" @click="handleReservation">确认预约</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="showSeatDrawer" title="座位详情" size="400px">
      <div v-if="selectedSeat" style="padding: 20px 0;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 32px; font-weight: bold; color: #333;">{{ selectedSeat.number }}</div>
          <div style="margin-top: 8px;">
            <el-tag :type="selectedSeat.status === 'available' ? 'success' : selectedSeat.status === 'reserved' ? 'warning' : 'danger'">
              {{ statusNames[selectedSeat.status] }}
            </el-tag>
          </div>
        </div>
        
        <el-descriptions :column="1" border>
          <el-descriptions-item label="座位类型">{{ seatTypeNames[selectedSeat.type] }}</el-descriptions-item>
          <el-descriptions-item label="所在楼层">{{ selectedSeat.floor }}楼</el-descriptions-item>
          <el-descriptions-item label="配套设施">
            <div v-if="selectedSeat.features.length > 0">
              <el-tag v-for="f in selectedSeat.features" :key="f" size="small" style="margin-right: 4px; margin-bottom: 4px;">{{ f }}</el-tag>
            </div>
            <span v-else style="color: #909399;">无</span>
          </el-descriptions-item>
        </el-descriptions>
        
        <div style="margin-top: 24px;">
          <el-button
            type="primary"
            :disabled="selectedSeat.status !== 'available'"
            style="width: 100%;"
            @click="() => {
              if (selectedSeat.status !== 'available') return
              if (!selectedTimeSlot) {
                ElMessage.warning('请先选择时间段')
                return
              }
              showReservationDialog = true
            }"
          >
            {{ selectedSeat.status === 'available' ? '立即预约' : '当前座位不可预约' }}
          </el-button>
          
          <el-button
            style="width: 100%; margin-top: 12px;"
            :type="isFavorite(selectedSeat.id) ? 'danger' : 'default'"
            @click="() => {
              toggleFavorite(selectedSeat, { stopPropagation: () => {} } as MouseEvent)
            }"
          >
            <el-icon><component :is="isFavorite(selectedSeat.id) ? 'StarFilled' : 'Star'" /></el-icon>
            {{ isFavorite(selectedSeat.id) ? '取消收藏' : '收藏座位' }}
          </el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>
