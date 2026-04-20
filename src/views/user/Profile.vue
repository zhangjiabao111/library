<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useLibraryStore } from '@/stores/library'

const userStore = useUserStore()
const libraryStore = useLibraryStore()

const activeTab = ref('info')

const studyStats = computed(() => libraryStore.studyStats)

const userReservations = computed(() => {
  if (!userStore.currentUser) return []
  return libraryStore.getUserReservations(userStore.currentUser.id)
})

const stats = computed(() => {
  const reservations = userReservations.value
  const completed = reservations.filter(r => r.status === 'completed').length
  const cancelled = reservations.filter(r => r.status === 'cancelled').length
  const totalHours = studyStats.value.totalHours
  const currentStreak = studyStats.value.currentStreak
  const longestStreak = studyStats.value.longestStreak
  
  return {
    totalReservations: reservations.length,
    completed,
    cancelled,
    totalHours,
    currentStreak,
    longestStreak
  }
})

const chartData = computed(() => {
  return studyStats.value.monthlyData.map(item => ({
    month: item.month.split('-')[1] + '月',
    hours: item.hours,
    days: item.days
  }))
})

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">个人中心</div>
    
    <div class="quick-stats" style="margin-bottom: 20px;">
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #ecf5ff; color: #409eff;">
          <el-icon><Timer /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.totalHours.toFixed(1) }}h</div>
          <div class="stat-label">学习时长</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #e6f7e6; color: #67c23a;">
          <el-icon><Calendar /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.totalReservations }}</div>
          <div class="stat-label">总预约次数</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fdf6ec; color: #e6a23c;">
          <el-icon><TrendCharts /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.currentStreak }}天</div>
          <div class="stat-label">当前连续学习</div>
        </div>
      </div>
      <div class="quick-stat-item">
        <div class="quick-stat-icon" style="background: #fef0f0; color: #f56c6c;">
          <el-icon><Trophy /></el-icon>
        </div>
        <div class="quick-stat-info">
          <div class="stat-value">{{ stats.longestStreak }}天</div>
          <div class="stat-label">最长连续学习</div>
        </div>
      </div>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="个人信息" name="info">
        <div class="stats-card">
          <div style="display: flex; align-items: center; gap: 24px; margin-bottom: 24px; padding-bottom: 24px; border-bottom: 1px solid #ebeef5;">
            <el-avatar :size="80">
              <el-icon :size="40"><User /></el-icon>
            </el-avatar>
            <div>
              <div style="font-size: 24px; font-weight: bold; color: #333;">
                {{ userStore.currentUser?.name }}
              </div>
              <div style="margin-top: 8px; color: #909399;">
                用户名：{{ userStore.currentUser?.username }}
              </div>
              <div style="margin-top: 4px;">
                <el-tag type="success">普通用户</el-tag>
              </div>
            </div>
          </div>
          
          <el-descriptions :column="2" border>
            <el-descriptions-item label="邮箱">
              {{ userStore.currentUser?.email || '未设置' }}
            </el-descriptions-item>
            <el-descriptions-item label="手机号">
              {{ userStore.currentUser?.phone || '未设置' }}
            </el-descriptions-item>
          </el-descriptions>
          
          <div style="margin-top: 24px; text-align: center;">
            <el-button type="primary">
              <el-icon><Edit /></el-icon>
              编辑资料
            </el-button>
            <el-button type="danger" style="margin-left: 12px;">
              <el-icon><Lock /></el-icon>
              修改密码
            </el-button>
          </div>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="学习统计" name="stats">
        <div style="margin-bottom: 20px;">
          <div class="streak-badge">
            <el-icon :size="20"><Fire /></el-icon>
            <span>已连续学习 {{ stats.currentStreak }} 天</span>
          </div>
        </div>
        
        <div class="quick-stats" style="margin-bottom: 20px;">
          <div class="quick-stat-item">
            <div class="quick-stat-icon" style="background: #ecf5ff; color: #409eff;">
              <el-icon><Timer /></el-icon>
            </div>
            <div class="quick-stat-info">
              <div class="stat-value">{{ stats.totalHours.toFixed(1) }}</div>
              <div class="stat-label">总学习时长 (小时)</div>
            </div>
          </div>
          <div class="quick-stat-item">
            <div class="quick-stat-icon" style="background: #e6f7e6; color: #67c23a;">
              <el-icon><Calendar /></el-icon>
            </div>
            <div class="quick-stat-info">
              <div class="stat-value">{{ studyStats.totalDays }}</div>
              <div class="stat-label">学习天数</div>
            </div>
          </div>
          <div class="quick-stat-item">
            <div class="quick-stat-icon" style="background: #fdf6ec; color: #e6a23c;">
              <el-icon><CircleCheck /></el-icon>
            </div>
            <div class="quick-stat-info">
              <div class="stat-value">{{ stats.completed }}</div>
              <div class="stat-label">完成预约</div>
            </div>
          </div>
          <div class="quick-stat-item">
            <div class="quick-stat-icon" style="background: #fef0f0; color: #f56c6c;">
              <el-icon><Close /></el-icon>
            </div>
            <div class="quick-stat-info">
              <div class="stat-value">{{ stats.cancelled }}</div>
              <div class="stat-label">取消预约</div>
            </div>
          </div>
        </div>
        
        <div class="chart-container">
          <div style="font-size: 16px; font-weight: bold; color: #333; margin-bottom: 20px;">
            近4个月学习趋势
          </div>
          
          <div style="display: flex; gap: 16px;">
            <div
              v-for="item in chartData"
              :key="item.month"
              style="flex: 1; text-align: center;"
            >
              <div style="font-weight: bold; color: #333; margin-bottom: 12px;">
                {{ item.month }}
              </div>
              <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
                <div style="width: 100%; max-width: 60px;">
                  <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">
                    {{ item.hours }}h
                  </div>
                  <div
                    style="height: 120px; background: #f0f2f5; border-radius: 4px; position: relative; overflow: hidden;"
                  >
                    <div
                      style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 4px 4px 0 0; transition: all 0.3s;"
                      :style="{ height: (item.hours / 60 * 100) + '%' }"
                    ></div>
                  </div>
                  <div style="margin-top: 8px; font-size: 12px; color: #606266;">
                    学习时长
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
