<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLibraryStore } from '@/stores/library'
import type { Seat, SeatType, SeatStatus } from '@/types'

const libraryStore = useLibraryStore()

const selectedLibraryId = ref<string>(libraryStore.currentLibraryId)
const selectedFloor = ref<number>(1)
const searchKeyword = ref<string>('')
const statusFilter = ref<string>('all')
const typeFilter = ref<string>('all')
const selectedSeats = ref<string[]>([])
const currentPage = ref<number>(1)
const pageSize = ref<number>(10)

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

const paginatedSeats = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredSeats.value.slice(start, start + pageSize.value)
})

const totalCount = computed(() => filteredSeats.value.length)

const isAllSelected = computed(() => {
  return paginatedSeats.value.length > 0 && paginatedSeats.value.every(s => selectedSeats.value.includes(s.id))
})

const isIndeterminate = computed(() => {
  const selectedCount = paginatedSeats.value.filter(s => selectedSeats.value.includes(s.id)).length
  return selectedCount > 0 && selectedCount < paginatedSeats.value.length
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

const seatTypeOptions = [
  { label: '单人座', value: 'single' },
  { label: '双人座', value: 'double' },
  { label: '研讨间', value: 'study_room' },
  { label: '电脑座', value: 'computer' }
]

const featureOptions = [
  { label: '插座', value: '插座' },
  { label: '台灯', value: '台灯' },
  { label: '宽敞', value: '宽敞' },
  { label: '独立空间', value: '独立空间' },
  { label: '白板', value: '白板' },
  { label: '台式电脑', value: '台式电脑' },
  { label: '网络', value: '网络' }
]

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

const showAddDialog = ref(false)
const showBatchAddDialog = ref(false)
const showEditDialog = ref(false)

const addForm = reactive({
  number: '',
  type: 'single' as SeatType,
  features: ['插座', '台灯'] as string[],
  status: 'available' as SeatStatus
})

const batchAddForm = reactive({
  startRow: 1,
  endRow: 6,
  startCol: 1,
  endCol: 5,
  type: 'single' as SeatType,
  features: ['插座', '台灯'] as string[]
})

const editForm = reactive({
  id: '',
  number: '',
  type: 'single' as SeatType,
  features: [] as string[],
  status: 'available' as SeatStatus
})

const handleSelectAll = (value: boolean) => {
  if (value) {
    paginatedSeats.value.forEach(seat => {
      if (!selectedSeats.value.includes(seat.id)) {
        selectedSeats.value.push(seat.id)
      }
    })
  } else {
    paginatedSeats.value.forEach(seat => {
      const index = selectedSeats.value.indexOf(seat.id)
      if (index > -1) {
        selectedSeats.value.splice(index, 1)
      }
    })
  }
}

const handleSelectionChange = (selection: Seat[]) => {
  selectedSeats.value = selection.map(s => s.id)
}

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
    libraryStore.updateSeat(seat.id, { status: 'maintenance' })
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
    libraryStore.updateSeat(seat.id, { status: 'available' })
    ElMessage.success('已设为可用状态')
  }).catch(() => {})
}

const handleBatchMaintenance = () => {
  const targetSeats = selectedSeats.value.length > 0 
    ? selectedSeats.value 
    : filteredSeats.value.map(s => s.id)
  
  if (targetSeats.length === 0) {
    ElMessage.warning('没有可操作的座位')
    return
  }
  
  ElMessageBox.confirm(
    `确定要将选中的 ${targetSeats.length} 个座位设为维护状态吗？`,
    '批量设置维护',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const count = libraryStore.updateSeatsStatusBatch(targetSeats, 'maintenance')
    selectedSeats.value = []
    ElMessage.success(`已成功设置 ${count} 个座位为维护状态`)
  }).catch(() => {})
}

const handleBatchAvailable = () => {
  const targetSeats = selectedSeats.value.length > 0 
    ? selectedSeats.value 
    : filteredSeats.value.filter(s => s.status === 'maintenance').map(s => s.id)
  
  if (targetSeats.length === 0) {
    ElMessage.warning('没有可操作的座位')
    return
  }
  
  ElMessageBox.confirm(
    `确定要将选中的 ${targetSeats.length} 个座位设为可用状态吗？`,
    '批量设置可用',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info'
    }
  ).then(() => {
    const count = libraryStore.updateSeatsStatusBatch(targetSeats, 'available')
    selectedSeats.value = []
    ElMessage.success(`已成功设置 ${count} 个座位为可用状态`)
  }).catch(() => {})
}

const handleAdd = () => {
  showAddDialog.value = true
  Object.assign(addForm, {
    number: '',
    type: 'single',
    features: ['插座', '台灯'],
    status: 'available'
  })
}

const handleBatchAdd = () => {
  showBatchAddDialog.value = true
  Object.assign(batchAddForm, {
    startRow: 1,
    endRow: 6,
    startCol: 1,
    endCol: 5,
    type: 'single',
    features: ['插座', '台灯']
  })
}

const handleEdit = (seat: Seat) => {
  showEditDialog.value = true
  Object.assign(editForm, {
    id: seat.id,
    number: seat.number,
    type: seat.type,
    features: [...seat.features],
    status: seat.status
  })
}

const handleDelete = (seat: Seat) => {
  if (seat.status === 'occupied') {
    ElMessage.warning('使用中的座位无法删除')
    return
  }
  
  ElMessageBox.confirm(
    `确定要删除座位 ${seat.number} 吗？删除后无法恢复。`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    if (libraryStore.deleteSeat(seat.id)) {
      ElMessage.success('删除成功')
    } else {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

const handleBatchDelete = () => {
  if (selectedSeats.value.length === 0) {
    ElMessage.warning('请先选择要删除的座位')
    return
  }
  
  const canDeleteSeats = selectedSeats.value.filter(id => {
    const seat = libraryStore.getSeatById(id)
    return seat && seat.status !== 'occupied'
  })
  
  if (canDeleteSeats.length === 0) {
    ElMessage.warning('选中的座位中没有可删除的座位（使用中的座位无法删除）')
    return
  }
  
  ElMessageBox.confirm(
    `确定要删除选中的 ${canDeleteSeats.length} 个座位吗？删除后无法恢复。`,
    '批量删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const deletedCount = libraryStore.deleteSeatsBatch(canDeleteSeats)
    selectedSeats.value = []
    ElMessage.success(`已成功删除 ${deletedCount} 个座位`)
  }).catch(() => {})
}

const confirmAdd = () => {
  if (!addForm.number) {
    ElMessage.warning('请填写座位编号')
    return
  }
  
  libraryStore.addSeat({
    libraryId: selectedLibraryId.value,
    floor: selectedFloor.value,
    number: addForm.number,
    type: addForm.type,
    status: addForm.status,
    features: [...addForm.features]
  })
  
  showAddDialog.value = false
  ElMessage.success('添加成功')
}

const confirmBatchAdd = () => {
  if (batchAddForm.startRow > batchAddForm.endRow) {
    ElMessage.warning('起始排数不能大于结束排数')
    return
  }
  if (batchAddForm.startCol > batchAddForm.endCol) {
    ElMessage.warning('起始列数不能大于结束列数')
    return
  }
  
  const newSeats = libraryStore.addSeatsBatch(
    selectedLibraryId.value,
    selectedFloor.value,
    batchAddForm.startRow,
    batchAddForm.endRow,
    batchAddForm.startCol,
    batchAddForm.endCol,
    batchAddForm.type,
    [...batchAddForm.features]
  )
  
  showBatchAddDialog.value = false
  ElMessage.success(`批量添加成功，共添加 ${newSeats.length} 个座位`)
}

const confirmEdit = () => {
  if (!editForm.number) {
    ElMessage.warning('请填写座位编号')
    return
  }
  
  if (libraryStore.updateSeat(editForm.id, {
    number: editForm.number,
    type: editForm.type,
    status: editForm.status,
    features: [...editForm.features]
  })) {
    showEditDialog.value = false
    ElMessage.success('修改成功')
  } else {
    ElMessage.error('修改失败')
  }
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
      </div>
    </div>

    <div class="action-bar" style="margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
      <div style="display: flex; gap: 8px;">
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          添加座位
        </el-button>
        <el-button type="success" @click="handleBatchAdd">
          <el-icon><DocumentAdd /></el-icon>
          批量添加
        </el-button>
        <el-button type="danger" @click="handleBatchDelete" :disabled="selectedSeats.length === 0">
          <el-icon><Delete /></el-icon>
          批量删除
          <span v-if="selectedSeats.length > 0" style="margin-left: 4px;">({{ selectedSeats.length }})</span>
        </el-button>
      </div>
      <div style="display: flex; gap: 8px;">
        <el-button type="success" @click="handleBatchAvailable">
          <el-icon><CircleCheck /></el-icon>
          批量设为可用
        </el-button>
        <el-button type="warning" @click="handleBatchMaintenance">
          <el-icon><Tools /></el-icon>
          批量设为维护
        </el-button>
      </div>
    </div>

    <div class="stats-card">
      <el-table 
        :data="paginatedSeats" 
        stripe 
        border
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50">
          <template #header>
            <el-checkbox
              v-model="isAllSelected"
              :indeterminate="isIndeterminate"
              @change="handleSelectAll"
            />
          </template>
        </el-table-column>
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
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">
              编辑
            </el-button>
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
              :disabled="row.status === 'occupied'"
              type="danger"
              size="small"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <div style="margin-top: 20px; text-align: right;">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="totalCount"
          layout="total, sizes, prev, pager, next"
        />
      </div>
    </div>

    <el-dialog v-model="showAddDialog" title="添加座位" width="500px">
      <el-form :model="addForm" label-width="100px">
        <el-form-item label="座位编号" required>
          <el-input v-model="addForm.number" placeholder="例如：1楼-1排-1号" />
        </el-form-item>
        <el-form-item label="座位类型">
          <el-select v-model="addForm.type" style="width: 100%;">
            <el-option
              v-for="option in seatTypeOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="addForm.status" style="width: 100%;">
            <el-option label="可预约" value="available" />
            <el-option label="维护中" value="maintenance" />
          </el-select>
        </el-form-item>
        <el-form-item label="配套设施">
          <el-checkbox-group v-model="addForm.features">
            <el-checkbox
              v-for="option in featureOptions"
              :key="option.value"
              :label="option.value"
            >
              {{ option.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmAdd">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showBatchAddDialog" title="批量添加座位" width="600px">
      <el-form :model="batchAddForm" label-width="120px">
        <el-form-item label="排数范围">
          <el-input-number v-model="batchAddForm.startRow" :min="1" :max="100" style="width: 100px;" />
          <span style="margin: 0 8px;">至</span>
          <el-input-number v-model="batchAddForm.endRow" :min="1" :max="100" style="width: 100px;" />
          <span style="margin-left: 8px; color: #909399;">排</span>
        </el-form-item>
        <el-form-item label="列数范围">
          <el-input-number v-model="batchAddForm.startCol" :min="1" :max="50" style="width: 100px;" />
          <span style="margin: 0 8px;">至</span>
          <el-input-number v-model="batchAddForm.endCol" :min="1" :max="50" style="width: 100px;" />
          <span style="margin-left: 8px; color: #909399;">列</span>
        </el-form-item>
        <el-form-item label="座位类型">
          <el-select v-model="batchAddForm.type" style="width: 100%;">
            <el-option
              v-for="option in seatTypeOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="配套设施">
          <el-checkbox-group v-model="batchAddForm.features">
            <el-checkbox
              v-for="option in featureOptions"
              :key="option.value"
              :label="option.value"
            >
              {{ option.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item>
          <el-alert
            title="座位编号将自动生成为：楼层楼-排数排-列数列"
            type="info"
            :closable="false"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showBatchAddDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmBatchAdd">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showEditDialog" title="编辑座位" width="500px">
      <el-form :model="editForm" label-width="100px">
        <el-form-item label="座位编号">
          <el-input v-model="editForm.number" placeholder="例如：1楼-1排-1号" />
        </el-form-item>
        <el-form-item label="座位类型">
          <el-select v-model="editForm.type" style="width: 100%;">
            <el-option
              v-for="option in seatTypeOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editForm.status" style="width: 100%;">
            <el-option label="可预约" value="available" />
            <el-option label="维护中" value="maintenance" />
          </el-select>
        </el-form-item>
        <el-form-item label="配套设施">
          <el-checkbox-group v-model="editForm.features">
            <el-checkbox
              v-for="option in featureOptions"
              :key="option.value"
              :label="option.value"
            >
              {{ option.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmEdit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
