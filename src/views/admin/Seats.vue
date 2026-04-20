<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLibraryStore } from '@/stores/library'
import type { Seat } from '@/types'

const libraryStore = useLibraryStore()

const selectedLibraryId = ref<string>(libraryStore.currentLibraryId)
const selectedFloor = ref<number>(1)
const searchKeyword = ref<string>('')
const statusFilter = ref<string>('all')
const typeFilter = ref<string>('all')

const libraries = computed(() => libraryStore.libraries)

const floors = computed(() => {
  const lib = libraries.value.find(l => l.id === selectedLibraryId.value)
  if (!lib) return [1]
  return Array.from({ length: lib.floors }, (_, i) => i + 1)
})

const filteredSeats = computed(() => {
  let seats = libraryStore.seats.filter(s => s.libraryId === selectedLibraryId.value && s.floor === selectedFloor.value)
  
  if (statusFilter.value !== 'all') {
    seats = seats.filter(s => s.status === statusFilter.value)
  }
  
  if (typeFilter.value !== 'all') {
    seats = seats.filter(s => s.type === typeFilter.value)
  }
  
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    seats = seats.filter(s => 
      s.number.toLowerCase().includes(keyword) ||
      s.id.toLowerCase().includes(keyword)
    )
  }
  
  return seats
})

const statusMap: Record<string, { text: string; type: string }> = {
  available: { text: '可预约', type: 'success' },
  reserved: { text: '已预约', type: 'warning' },
  occupied: { text: '使用中', type: 'danger' },
  maintenance: { text: '维护中', type: 'info' }
}

const seatTypeNames: Record<string, string> = {
  single: '单人座',
  double: '双人座',
  study_room: '研讨间',
  computer: '电脑座'
}

const statusOptions = [
  { label: '全部状态', value: 'all' },
  { label: '可预约', value: 'available' },
  { label: '已预约', value: 'reserved' },
  { label: '使用中', value: 'occupied' },
  { label: '维护中', value: 'maintenance' }
]

const typeOptions = [
  { label: '全部类型', value: 'all' },
  { label: '单人座', value: 'single' },
  { label: '双人座', value: 'double' },
  { label: '研讨间', value: 'study_room' },
  { label: '电脑座', value: 'computer' }
]

const handleSetMaintenance = (seat: Seat) => {
  ElMessageBox.confirm(
    `确定要将座位 ${seat.number} 设为维护状态吗？`,
    '设置维护',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    seat.status = 'maintenance'
    ElMessage.success('已设为维护状态')
  }).catch(() => {})
}

const handleSetAvailable = (seat: Seat) => {
  ElMessageBox.confirm(
    `确定要将座位 ${seat.number} 设为可用状态吗？`,
    '设置可用',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info'
    }
  ).then(() => {
    seat.status = 'available'
    ElMessage.success('已设为可用状态')
  }).catch(() => {})
}

const handleBatchMaintenance = () => {
  ElMessageBox.confirm(
    '确定要将当前筛选的所有座位设为维护状态吗？',
    '批量设置维护',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    filteredSeats.value.forEach(seat => {
      seat.status = 'maintenance'
    })
    ElMessage.success('批量设置成功')
  }).catch(() => {})
}

const handleBatchAvailable = () => {
  ElMessageBox.confirm(
    '确定要将当前筛选的所有维护中座位设为可用状态吗？',
    '批量设置可用',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info'
    }
  ).then(() => {
    filteredSeats.value
      .filter(s => s.status === 'maintenance')
      .forEach(seat => {
        seat.status = 'available'
      })
    ElMessage.success('批量设置成功')
  }).catch(() => {})
}

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">座位管理</div>
    
    <div class="filter-card">
      <div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end;">
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">图书馆</div>
          <el-select v-model="selectedLibraryId" placeholder="选择图书馆" style="width: 180px;">
            <el-option
              v-for="lib in libraries"
              :key="lib.id"
              :label="lib.name"
              :value="lib.id"
            />
          </el-select>
        </div>
        
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">楼层</div>
          <el-select v-model="selectedFloor" placeholder="选择楼层" style="width: 120px;">
            <el-option
              v-for="floor in floors"
              :key="floor"
              :label="floor + '楼'"
              :value="floor"
            />
          </el-select>
        </div>
        
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">座位状态</div>
          <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width: 120px;">
            <el-option
              v-for="option in statusOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </div>
        
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">座位类型</div>
          <el-select v-model="typeFilter" placeholder="类型筛选" clearable style="width: 120px;">
            <el-option
              v-for="option in typeOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </div>
        
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">搜索</div>
          <el-input
            v-model="searchKeyword"
            placeholder="座位号/ID"
            clearable
            style="width: 180px;"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>
        
        <div style="flex: 1; text-align: right;">
          <el-button type="success" @click="handleBatchAvailable">
            <el-icon><CircleCheck /></el-icon>
            批量设为可用
          </el-button>
          <el-button type="warning" @click="handleBatchMaintenance" style="margin-left: 8px;">
            <el-icon><Tools /></el-icon>
            批量设为维护
          </el-button>
        </div>
      </div>
    </div>

    <div class="stats-card">
      <el-table :data="filteredSeats" stripe border>
        <el-table-column prop="number" label="座位编号" width="150" />
        <el-table-column prop="floor" label="楼层" width="80">
          <template #default="{ row }">
            {{ row.floor }}楼
          </template>
        </el-table-column>
        <el-table-column prop="type" label="座位类型" width="100">
          <template #default="{ row }">
            {{ seatTypeNames[row.type] }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status].type">
              {{ statusMap[row.status].text }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="features" label="配套设施">
          <template #default="{ row }">
            <el-tag
              v-for="f in row.features"
              :key="f"
              size="small"
              type="info"
              style="margin-right: 4px;"
            >
              {{ f }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'maintenance'"
              type="success"
              size="small"
              @click="handleSetAvailable(row)"
            >
              设为可用
            </el-button>
            <el-button
              v-else-if="row.status !== 'occupied'"
              type="warning"
              size="small"
              @click="handleSetMaintenance(row)"
            >
              设为维护
            </el-button>
            <el-button
              v-else
              type="text"
              disabled
              size="small"
            >
              使用中
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>
