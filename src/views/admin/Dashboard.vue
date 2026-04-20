<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useLibraryStore } from '@/stores/library'

const libraryStore = useLibraryStore()

const selectedLibraryId = ref<string>(libraryStore.currentLibraryId)

const libraries = computed(() => libraryStore.libraries)

const currentSeats = computed(() => {
  return libraryStore.seats.filter(s => s.libraryId === selectedLibraryId.value)
})

const stats = computed(() => {
  const seats = currentSeats.value
  const reservations = libraryStore.reservations.filter(r => r.libraryId === selectedLibraryId.value)
  const today = new Date().toISOString().split('T')[0]
  
  const todayReservations = reservations.filter(r => r.date === today)
  const completedReservations = reservations.filter(r => r.status === 'completed')
  
  return {
    totalSeats: seats.length,
    availableSeats: seats.filter(s => s.status === 'available').length,
    reservedSeats: seats.filter(s => s.status === 'reserved').length,
    occupiedSeats: seats.filter(s => s.status === 'occupied').length,
    maintenanceSeats: seats.filter(s => s.status === 'maintenance').length,
    todayReservations: todayReservations.length,
    completedReservations: completedReservations.length,
    checkInRate: completedReservations.length > 0 
      ? Math.round((reservations.filter(r => r.status === 'checked_in' || r.status === 'completed').length / completedReservations.length) * 100)
      : 0
  }
})

const seatTypeStats = computed(() => {
  const seats = currentSeats.value
  const types: Record<string, { total: number; available: number }> = {
    single: { total: 0, available: 0 },
    double: { total: 0, available: 0 },
    study_room: { total: 0, available: 0 },
    computer: { total: 0, available: 0 }
  }
  
  seats.forEach(seat => {
    if (types[seat.type]) {
      types[seat.type].total++
      if (seat.status === 'available') {
        types[seat.type].available++
      }
    }
  })
  
  return types
})

const seatTypeNames: Record<string, string> = {
  single: '单人座',
  double: '双人座',
  study_room: '研讨间',
  computer: '电脑座'
}

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">统计概览</div>
    
    <div class="action-bar">
      <el-select v-model="selectedLibraryId" placeholder="选择图书馆" style="width: 200px;">
        <el-option
          v-for="lib in libraries"
          :key="lib.id"
          :label="lib.name"
          :value="lib.id"
        />
      </el-select>
    </div>

    <div class="quick-stats">
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #ecf5ff; color: #409eff;">
          <el-icon><Grid /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.totalSeats }}</div>
          <div class="stat-label">总座位数</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #e6f7e6; color: #67c23a;">
          <el-icon><CircleCheck /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value" style="color: #67c23a;">{{ stats.availableSeats }}</div>
          <div class="stat-label">可预约座位</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fdf6ec; color: #e6a23c;">
          <el-icon><User /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value" style="color: #e6a23c;">{{ stats.occupiedSeats + stats.reservedSeats }}</div>
          <div class="stat-label">已使用座位</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fef0f0; color: #f56c6c;">
          <el-icon><Tools /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value" style="color: #f56c6c;">{{ stats.maintenanceSeats }}</div>
          <div class="stat-label">维护中座位</div>
        </div>
      </div>
    </div>

    <div class="quick-stats">
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #ecf5ff; color: #409eff;">
          <el-icon><Calendar /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.todayReservations }}</div>
          <div class="stat-label">今日预约数</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #e6f7e6; color: #67c23a;">
          <el-icon><CircleCheck /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.completedReservations }}</div>
          <div class="stat-label">总完成预约</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fdf6ec; color: #e6a23c;">
          <el-icon><DataLine /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.checkInRate }}%</div>
          <div class="stat-label">签到率</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fef0f0; color: #f56c6c;">
          <el-icon><OfficeBuilding /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ libraries.length }}</div>
          <div class="stat-label">管理图书馆数</div>
        </div>
      </div>
    </div>

    <div class="chart-container">
      <div style="font-size: 16px; font-weight: bold; color: #333; margin-bottom: 20px;">
        座位类型分布
      </div>
      
      <div class="quick-stats" style="grid-template-columns: repeat(4, 1fr);">
        <div
          v-for="(data, type) in seatTypeStats"
          :key="type"
          class="quick-stat-item"
          style="flex-direction: column;"
        >
          <div style="font-size: 14px; color: #606266; margin-bottom: 12px;">
            {{ seatTypeNames[type] }}
          </div>
          <div style="width: 100%; max-width: 120px;">
            <div style="height: 120px; background: #f0f2f5; border-radius: 8px; position: relative; overflow: hidden;">
              <div
                style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px 8px 0 0;"
                :style="{ height: (data.available / data.total * 100) + '%' }"
              ></div>
            </div>
          </div>
          <div style="margin-top: 12px; text-align: center;">
            <div style="font-size: 18px; font-weight: bold; color: #333;">
              {{ data.available }} / {{ data.total }}
            </div>
            <div style="font-size: 12px; color: #909399; margin-top: 4px;">
              可用 / 总数
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="chart-container" style="margin-top: 20px;">
      <div style="font-size: 16px; font-weight: bold; color: #333; margin-bottom: 20px;">
        楼层座位分布
      </div>
      
      <div v-if="libraries.find(l => l.id === selectedLibraryId)">
        <div style="display: flex; gap: 16px;">
          <div
            v-for="floor in Array.from({ length: libraries.find(l => l.id === selectedLibraryId)?.floors || 1 }, (_, i) => i + 1)"
            :key="floor"
            style="flex: 1; text-align: center;"
          >
            <div style="font-weight: bold; color: #333; margin-bottom: 12px;">
              {{ floor }}楼
            </div>
            <div style="display: flex; flex-direction: column; align-items: center;">
              <div style="width: 100%; max-width: 80px;">
                <div style="height: 150px; background: #f0f2f5; border-radius: 8px; position: relative; overflow: hidden;">
                  <div
                    v-for="seat in currentSeats.filter(s => s.floor === floor)"
                    :key="seat.id"
                    style="position: absolute; width: 12px; height: 12px; border-radius: 2px;"
                    :style="{
                      left: (Math.random() * 80) + '%',
                      top: (Math.random() * 90) + '%',
                      background: seat.status === 'available' ? '#67c23a' : 
                                 seat.status === 'reserved' ? '#e6a23c' :
                                 seat.status === 'occupied' ? '#f56c6c' : '#909399'
                    }"
                  ></div>
                </div>
              </div>
              <div style="margin-top: 12px;">
                <div style="font-size: 20px; font-weight: bold; color: #333;">
                  {{ currentSeats.filter(s => s.floor === floor).length }}
                </div>
                <div style="font-size: 12px; color: #909399;">座位数</div>
              </div>
            </div>
          </div>
        </div>
        
        <div style="display: flex; justify-content: center; gap: 24px; margin-top: 24px; padding-top: 24px; border-top: 1px solid #ebeef5;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 12px; height: 12px; background: #67c23a; border-radius: 2px;"></div>
            <span style="font-size: 12px; color: #606266;">可预约</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 12px; height: 12px; background: #e6a23c; border-radius: 2px;"></div>
            <span style="font-size: 12px; color: #606266;">已预约</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 12px; height: 12px; background: #f56c6c; border-radius: 2px;"></div>
            <span style="font-size: 12px; color: #606266;">使用中</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <div style="width: 12px; height: 12px; background: #909399; border-radius: 2px;"></div>
            <span style="font-size: 12px; color: #606266;">维护中</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
