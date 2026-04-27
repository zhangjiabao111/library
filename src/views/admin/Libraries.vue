<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useLibraryStore } from '@/stores/library'
import type { Library } from '@/types'

const libraryStore = useLibraryStore()

const searchKeyword = ref<string>('')

const filteredLibraries = computed(() => {
  if (!searchKeyword.value) return libraryStore.libraries
  const keyword = searchKeyword.value.toLowerCase()
  return libraryStore.libraries.filter(l => 
    l.name.toLowerCase().includes(keyword) ||
    l.address.toLowerCase().includes(keyword)
  )
})

const showAddDialog = ref(false)
const showEditDialog = ref(false)

const addForm = ref({
  name: '',
  address: '',
  description: '',
  openTime: '08:00',
  closeTime: '22:00',
  floors: 5
})

const editForm = ref({
  id: '',
  name: '',
  address: '',
  description: '',
  openTime: '',
  closeTime: '',
  floors: 0
})

const handleAdd = () => {
  showAddDialog.value = true
  addForm.value = {
    name: '',
    address: '',
    description: '',
    openTime: '08:00',
    closeTime: '22:00',
    floors: 5
  }
}

const handleEdit = (library: Library) => {
  showEditDialog.value = true
  editForm.value = {
    id: library.id,
    name: library.name,
    address: library.address,
    description: library.description,
    openTime: library.openTime,
    closeTime: library.closeTime,
    floors: library.floors
  }
}

const handleDelete = (library: Library) => {
  ElMessageBox.confirm(
    `确定要删除图书馆 ${library.name} 吗？删除后将无法恢复相关数据。`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const index = libraryStore.libraries.findIndex(l => l.id === library.id)
    if (index > -1) {
      libraryStore.libraries.splice(index, 1)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

const confirmAdd = () => {
  if (!addForm.value.name || !addForm.value.address) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  const newLibrary: Library = {
    id: `lib${Date.now()}`,
    name: addForm.value.name,
    address: addForm.value.address,
    description: addForm.value.description,
    openTime: addForm.value.openTime,
    closeTime: addForm.value.closeTime,
    floors: addForm.value.floors
  }
  
  libraryStore.libraries.push(newLibrary)
  showAddDialog.value = false
  ElMessage.success('添加成功')
}

const confirmEdit = () => {
  const index = libraryStore.libraries.findIndex(l => l.id === editForm.value.id)
  if (index > -1) {
    libraryStore.libraries[index] = {
      ...libraryStore.libraries[index],
      name: editForm.value.name,
      address: editForm.value.address,
      description: editForm.value.description,
      openTime: editForm.value.openTime,
      closeTime: editForm.value.closeTime,
      floors: editForm.value.floors
    }
    showEditDialog.value = false
    ElMessage.success('修改成功')
  }
}

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">图书馆管理</div>
    
    <div class="filter-card">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索图书馆名称/地址"
          clearable
          style="width: 300px;"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          添加图书馆
        </el-button>
      </div>
    </div>

    <div class="quick-stats" style="grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));">
      <div
        v-for="library in filteredLibraries"
        :key="library.id"
        class="quick-stat-item"
        style="flex-direction: column; align-items: stretch;"
      >
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div
              class="quick-stat-icon"
              style="width: 48px; height: 48px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);"
            >
              <el-icon :size="24" style="color: #fff;"><OfficeBuilding /></el-icon>
            </div>
            <div>
              <div style="font-size: 18px; font-weight: bold; color: #333;">
                {{ library.name }}
              </div>
              <div style="font-size: 12px; color: #909399; margin-top: 4px;">
                <el-icon><Location /></el-icon>
                {{ library.address }}
              </div>
            </div>
          </div>
        </div>
        
        <div style="display: flex; flex-wrap: wrap; gap: 24px; padding: 16px 0; border-top: 1px solid #ebeef5; border-bottom: 1px solid #ebeef5;">
          <div>
            <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">开放时间</div>
            <div style="font-size: 14px; color: #333; font-weight: 500;">
              {{ library.openTime }} - {{ library.closeTime }}
            </div>
          </div>
          <div>
            <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">楼层数</div>
            <div style="font-size: 14px; color: #333; font-weight: 500;">
              {{ library.floors }}层
            </div>
          </div>
        </div>
        
        <div v-if="library.description" style="margin-top: 16px;">
          <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">描述</div>
          <div style="font-size: 13px; color: #606266;">
            {{ library.description }}
          </div>
        </div>
        
        <div style="margin-top: 16px; display: flex; gap: 8px; justify-content: flex-end;">
          <el-button type="primary" size="small" @click="handleEdit(library)">
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
          <el-button type="danger" size="small" @click="handleDelete(library)">
            <el-icon><Delete /></el-icon>
            删除
          </el-button>
        </div>
      </div>
    </div>

    <el-dialog v-model="showAddDialog" title="添加图书馆" width="500px">
      <el-form :model="addForm" label-width="100px">
        <el-form-item label="图书馆名称" required>
          <el-input v-model="addForm.name" placeholder="请输入图书馆名称" />
        </el-form-item>
        <el-form-item label="地址" required>
          <el-input v-model="addForm.address" placeholder="请输入地址" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="addForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入描述"
          />
        </el-form-item>
        <el-form-item label="开放时间">
          <el-time-select
            v-model="addForm.openTime"
            placeholder="开始时间"
            style="width: 120px;"
          />
          <span style="margin: 0 8px;">-</span>
          <el-time-select
            v-model="addForm.closeTime"
            placeholder="结束时间"
            style="width: 120px;"
          />
        </el-form-item>
        <el-form-item label="楼层数">
          <el-input-number v-model="addForm.floors" :min="1" :max="20" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmAdd">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showEditDialog" title="编辑图书馆" width="500px">
      <el-form :model="editForm" label-width="100px">
        <el-form-item label="图书馆名称">
          <el-input v-model="editForm.name" placeholder="请输入图书馆名称" />
        </el-form-item>
        <el-form-item label="地址">
          <el-input v-model="editForm.address" placeholder="请输入地址" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="editForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入描述"
          />
        </el-form-item>
        <el-form-item label="开放时间">
          <el-time-select
            v-model="editForm.openTime"
            placeholder="开始时间"
            style="width: 120px;"
          />
          <span style="margin: 0 8px;">-</span>
          <el-time-select
            v-model="editForm.closeTime"
            placeholder="结束时间"
            style="width: 120px;"
          />
        </el-form-item>
        <el-form-item label="楼层数">
          <el-input-number v-model="editForm.floors" :min="1" :max="20" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmEdit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
