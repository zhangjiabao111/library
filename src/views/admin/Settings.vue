<script setup lang="ts">
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLibraryStore } from '@/stores/library'
import type { SystemSettings, StatisticsData, RecycleTask, Reservation } from '@/types'

const libraryStore = useLibraryStore()

const activeTab = ref('config')

const settings = reactive<SystemSettings>({
  checkInTimeout: 15,
  autoRecycleEnabled: true,
  maxReservationsPerUser: 3,
  reservationAdvanceDays: 7,
  workingHoursStart: '08:00',
  workingHoursEnd: '22:00',
  weekendWorkingHoursStart: '09:00',
  weekendWorkingHoursEnd: '21:00'
})

const statistics = ref<StatisticsData | null>(null)
const recycleTasks = ref<RecycleTask[]>([])
const pendingReservations = ref<Reservation[]>([])
const currentPage = ref<number>(1)
const pageSize = ref<number>(10)

const paginatedRecycleTasks = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return recycleTasks.value.slice(start, start + pageSize.value)
})

const totalTaskCount = computed(() => recycleTasks.value.length)

const loadSettings = () => {
  Object.assign(settings, libraryStore.systemSettings)
}

const loadStatistics = () => {
  statistics.value = libraryStore.getStatistics()
}

const loadRecycleTasks = () => {
  recycleTasks.value = [...libraryStore.recycleTasks]
}

const loadPendingReservations = () => {
  pendingReservations.value = libraryStore.reservations.filter(r => 
    r.status === 'confirmed' || r.status === 'pending'
  )
}

const saveSettings = () => {
  libraryStore.updateSystemSettings({ ...settings })
  ElMessage.success('设置已保存')
}

const resetSettings = () => {
  ElMessageBox.confirm(
    '确定要重置为默认设置吗？',
    '重置确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    libraryStore.resetSystemSettings()
    loadSettings()
    ElMessage.success('已重置为默认设置')
  }).catch(() => {})
}

const initData = () => {
  ElMessageBox.confirm(
    '确定要初始化数据吗？这将清除所有现有数据并恢复为初始数据。',
    '数据初始化',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    libraryStore.initMockData()
    loadStatistics()
    loadRecycleTasks()
    loadPendingReservations()
    ElMessage.success('数据初始化完成')
  }).catch(() => {})
}

const checkExpiredReservations = () => {
  libraryStore.checkExpiredReservations()
  loadRecycleTasks()
  loadPendingReservations()
  ElMessage.success('已检查过期预约')
}

const manualRecycle = (reservationId: string) => {
  ElMessageBox.confirm(
    '确定要手动回收此预约吗？',
    '手动回收',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    if (libraryStore.manualRecycleReservation(reservationId)) {
      loadRecycleTasks()
      loadPendingReservations()
      ElMessage.success('回收成功')
    } else {
      ElMessage.error('回收失败')
    }
  }).catch(() => {})
}

const getSeatNumber = (seatId: string) => {
  const seat = libraryStore.getSeatById(seatId)
  return seat?.number || seatId
}

const getTimeSlotInfo = (timeSlotId: string) => {
  const timeSlot = libraryStore.getTimeSlotById(timeSlotId)
  if (timeSlot) {
    return `${timeSlot.startTime} - ${timeSlot.endTime}`
  }
  return timeSlotId
}

const statusMap: Record<string, { text: string; type: string }> = {
  pending: { text: '待确认', type: 'info' },
  confirmed: { text: '已确认', type: 'primary' },
  checked_in: { text: '已签到', type: 'success' },
  completed: { text: '已完成', type: '' },
  cancelled: { text: '已取消', type: 'info' },
  expired: { text: '已过期', type: 'danger' }
}

const taskStatusMap: Record<string, { text: string; type: string }> = {
  pending: { text: '待处理', type: 'warning' },
  recycled: { text: '已回收', type: 'success' },
  skipped: { text: '已跳过', type: 'info' }
}

watch(() => libraryStore.systemSettings, (newSettings) => {
  Object.assign(settings, newSettings)
}, { deep: true })

onMounted(() => {
  loadSettings()
  loadStatistics()
  loadRecycleTasks()
  loadPendingReservations()
})
</script>

<template>
  <div>
    <div class="page-title">系统设置</div>
    
    <el-tabs v-model="activeTab">
      <el-tab-pane label="参数配置" name="config">
        <div class="stats-card">
          <el-form :model="settings" label-width="180px" style="max-width: 600px;">
            <el-form-item label="签到超时时间（分钟）">
              <el-input-number v-model="settings.checkInTimeout" :min="5" :max="60" />
              <span style="margin-left: 8px; color: #909399;">超过此时间未签到将自动释放座位</span>
            </el-form-item>
            
            <el-form-item label="自动资源回收">
              <el-switch v-model="settings.autoRecycleEnabled" active-text="开启" inactive-text="关闭" />
              <span style="margin-left: 8px; color: #909399;">开启后系统将自动检查并回收超时未签到预约</span>
            </el-form-item>
            
            <el-form-item label="每人最大预约数">
              <el-input-number v-model="settings.maxReservationsPerUser" :min="1" :max="10" />
            </el-form-item>
            
            <el-form-item label="预约提前天数">
              <el-input-number v-model="settings.reservationAdvanceDays" :min="1" :max="30" />
              <span style="margin-left: 8px; color: #909399;">用户最多可提前多少天预约</span>
            </el-form-item>
            
            <el-form-item label="工作日开放时间">
              <el-time-select v-model="settings.workingHoursStart" placeholder="开始时间" style="width: 120px;" />
              <span style="margin: 0 8px;">至</span>
              <el-time-select v-model="settings.workingHoursEnd" placeholder="结束时间" style="width: 120px;" />
            </el-form-item>
            
            <el-form-item label="周末开放时间">
              <el-time-select v-model="settings.weekendWorkingHoursStart" placeholder="开始时间" style="width: 120px;" />
              <span style="margin: 0 8px;">至</span>
              <el-time-select v-model="settings.weekendWorkingHoursEnd" placeholder="结束时间" style="width: 120px;" />
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="saveSettings">
                <el-icon><Check /></el-icon>
                保存设置
              </el-button>
              <el-button @click="resetSettings">
                <el-icon><Refresh /></el-icon>
                重置默认
              </el-button>
            </el-form-item>
          </el-form>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="数据初始化" name="init">
        <div class="stats-card">
          <el-alert
            title="数据初始化将清除所有现有数据并恢复为初始数据"
            type="warning"
            :closable="false"
            style="margin-bottom: 24px;"
          />
          
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 16px; background: #f5f7fa; border-radius: 8px;">
              <div>
                <div style="font-weight: bold; color: #333; margin-bottom: 4px;">初始化所有数据</div>
                <div style="font-size: 12px; color: #909399;">包括图书馆、座位、预约记录等所有数据</div>
              </div>
              <el-button type="danger" @click="initData">
                <el-icon><Warning /></el-icon>
                初始化数据
              </el-button>
            </div>
          </div>
          
          <div style="margin-top: 32px;">
            <div style="font-size: 16px; font-weight: bold; color: #333; margin-bottom: 16px;">当前数据统计</div>
            <div class="quick-stats" style="grid-template-columns: repeat(4, 1fr);">
              <div class="quick-stat-item" style="flex-direction: column;">
                <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">图书馆数量</div>
                <div style="font-size: 24px; font-weight: bold; color: #409eff;">
                  {{ libraryStore.libraries.length }}
                </div>
              </div>
              <div class="quick-stat-item" style="flex-direction: column;">
                <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">座位总数</div>
                <div style="font-size: 24px; font-weight: bold; color: #67c23a;">
                  {{ libraryStore.seats.length }}
                </div>
              </div>
              <div class="quick-stat-item" style="flex-direction: column;">
                <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">预约记录</div>
                <div style="font-size: 24px; font-weight: bold; color: #e6a23c;">
                  {{ libraryStore.reservations.length }}
                </div>
              </div>
              <div class="quick-stat-item" style="flex-direction: column;">
                <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">回收任务</div>
                <div style="font-size: 24px; font-weight: bold; color: #f56c6c;">
                  {{ libraryStore.recycleTasks.length }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="统计监控" name="stats">
        <div v-if="statistics" class="stats-card">
          <div style="font-size: 16px; font-weight: bold; color: #333; margin-bottom: 20px;">系统运行统计</div>
          
          <div class="quick-stats" style="grid-template-columns: repeat(4, 1fr); margin-bottom: 24px;">
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">总用户数</div>
              <div style="font-size: 24px; font-weight: bold; color: #409eff;">
                {{ statistics.totalUsers }}
              </div>
            </div>
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">今日活跃用户</div>
              <div style="font-size: 24px; font-weight: bold; color: #67c23a;">
                {{ statistics.activeUsersToday }}
              </div>
            </div>
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">总预约数</div>
              <div style="font-size: 24px; font-weight: bold; color: #e6a23c;">
                {{ statistics.totalReservations }}
              </div>
            </div>
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">平均签到率</div>
              <div style="font-size: 24px; font-weight: bold; color: #909399;">
                {{ statistics.averageCheckInRate }}%
              </div>
            </div>
          </div>
          
          <div class="quick-stats" style="grid-template-columns: repeat(4, 1fr); margin-bottom: 24px;">
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">今日预约</div>
              <div style="font-size: 20px; font-weight: bold; color: #409eff;">
                {{ statistics.todayReservations }}
              </div>
            </div>
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">已完成</div>
              <div style="font-size: 20px; font-weight: bold; color: #67c23a;">
                {{ statistics.completedReservations }}
              </div>
            </div>
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">已取消</div>
              <div style="font-size: 20px; font-weight: bold; color: #909399;">
                {{ statistics.cancelledReservations }}
              </div>
            </div>
            <div class="quick-stat-item" style="flex-direction: column;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 8px;">已过期</div>
              <div style="font-size: 20px; font-weight: bold; color: #f56c6c;">
                {{ statistics.expiredReservations }}
              </div>
            </div>
          </div>
          
          <div style="margin-bottom: 24px;">
            <div style="font-size: 14px; font-weight: bold; color: #333; margin-bottom: 12px;">高峰时段</div>
            <div style="display: flex; gap: 12px; flex-wrap: wrap;">
              <el-tag v-for="hour in statistics.peakHours" :key="hour" type="warning" size="large">
                {{ hour }}
              </el-tag>
            </div>
          </div>
          
          <div>
            <div style="font-size: 14px; font-weight: bold; color: #333; margin-bottom: 12px;">热门座位 TOP 5</div>
            <el-table :data="statistics.popularSeats" stripe border>
              <el-table-column prop="seatNumber" label="座位编号" />
              <el-table-column prop="reservationCount" label="预约次数" width="120">
                <template #default="{ row }">
                  <el-tag type="primary">{{ row.reservationCount }}次</el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="资源回收" name="recycle">
        <div class="stats-card">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
            <div style="font-size: 16px; font-weight: bold; color: #333;">待处理预约</div>
            <el-button type="primary" @click="checkExpiredReservations">
              <el-icon><Refresh /></el-icon>
              检查过期预约
            </el-button>
          </div>
          
          <el-table :data="pendingReservations" stripe border style="margin-bottom: 24px;">
            <el-table-column prop="date" label="预约日期" width="120" />
            <el-table-column prop="timeSlotId" label="时间段" width="150">
              <template #default="{ row }">
                {{ getTimeSlotInfo(row.timeSlotId) }}
              </template>
            </el-table-column>
            <el-table-column prop="seatId" label="座位">
              <template #default="{ row }">
                {{ getSeatNumber(row.seatId) }}
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="statusMap[row.status]?.type">
                  {{ statusMap[row.status]?.text }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="createdAt" label="创建时间">
              <template #default="{ row }">
                {{ new Date(row.createdAt).toLocaleString() }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button 
                  v-if="row.status === 'confirmed'"
                  type="danger" 
                  size="small" 
                  @click="manualRecycle(row.id)"
                >
                  手动回收
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <div style="font-size: 16px; font-weight: bold; color: #333; margin-bottom: 16px;">回收记录</div>
          
          <el-table :data="paginatedRecycleTasks" stripe border v-if="recycleTasks.length > 0">
            <el-table-column prop="seatNumber" label="座位编号" />
            <el-table-column prop="userId" label="用户ID" width="120" />
            <el-table-column prop="expireTime" label="过期时间">
              <template #default="{ row }">
                {{ new Date(row.expireTime).toLocaleString() }}
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="taskStatusMap[row.status]?.type">
                  {{ taskStatusMap[row.status]?.text }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty v-else description="暂无回收记录" />
          
          <div v-if="recycleTasks.length > 0" style="margin-top: 20px; text-align: right;">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50]"
              :total="totalTaskCount"
              layout="total, sizes, prev, pager, next"
            />
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>
