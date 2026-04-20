<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { mockUsers } from '@/utils/mockData'
import type { User } from '@/types'

const users = ref<User[]>([...mockUsers])
const searchKeyword = ref<string>('')
const roleFilter = ref<string>('all')
const currentPage = ref<number>(1)
const pageSize = ref<number>(10)

const filteredUsers = computed(() => {
  let result = users.value
  
  if (roleFilter.value !== 'all') {
    result = result.filter(u => u.role === roleFilter.value)
  }
  
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(u => 
      u.username.toLowerCase().includes(keyword) ||
      u.name.toLowerCase().includes(keyword) ||
      u.email.toLowerCase().includes(keyword) ||
      u.phone.includes(keyword)
    )
  }
  
  return result
})

const paginatedUsers = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredUsers.value.slice(start, start + pageSize.value)
})

const totalCount = computed(() => filteredUsers.value.length)

const roleMap: Record<string, { text: string; type: string }> = {
  user: { text: '普通用户', type: '' },
  admin: { text: '管理员', type: 'danger' }
}

const roleOptions = [
  { label: '全部角色', value: 'all' },
  { label: '普通用户', value: 'user' },
  { label: '管理员', value: 'admin' }
]

const showAddDialog = ref(false)
const showEditDialog = ref(false)

const addForm = reactive({
  username: '',
  name: '',
  email: '',
  phone: '',
  role: 'user' as 'user' | 'admin'
})

const editForm = reactive({
  id: '',
  username: '',
  name: '',
  email: '',
  phone: '',
  role: 'user' as 'user' | 'admin'
})

const handleAdd = () => {
  showAddDialog.value = true
  Object.assign(addForm, {
    username: '',
    name: '',
    email: '',
    phone: '',
    role: 'user'
  })
}

const handleEdit = (user: User) => {
  showEditDialog.value = true
  Object.assign(editForm, {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role
  })
}

const handleDelete = (user: User) => {
  ElMessageBox.confirm(
    `确定要删除用户 ${user.name} 吗？`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    const index = users.value.findIndex(u => u.id === user.id)
    if (index > -1) {
      users.value.splice(index, 1)
      ElMessage.success('删除成功')
    }
  }).catch(() => {})
}

const handleResetPassword = (user: User) => {
  ElMessageBox.confirm(
    `确定要重置用户 ${user.name} 的密码吗？重置后密码为：user123`,
    '重置密码',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    ElMessage.success('密码已重置')
  }).catch(() => {})
}

const confirmAdd = () => {
  if (!addForm.username || !addForm.name) {
    ElMessage.warning('请填写必填项')
    return
  }
  
  const newUser: User = {
    id: `u${Date.now()}`,
    username: addForm.username,
    name: addForm.name,
    email: addForm.email,
    phone: addForm.phone,
    role: addForm.role
  }
  
  users.value.push(newUser)
  showAddDialog.value = false
  ElMessage.success('添加成功')
}

const confirmEdit = () => {
  const index = users.value.findIndex(u => u.id === editForm.id)
  if (index > -1) {
    users.value[index] = {
      ...users.value[index],
      username: editForm.username,
      name: editForm.name,
      email: editForm.email,
      phone: editForm.phone,
      role: editForm.role
    }
    showEditDialog.value = false
    ElMessage.success('修改成功')
  }
}

onMounted(() => {})
</script>

<template>
  <div>
    <div class="page-title">用户管理</div>
    
    <div class="filter-card">
      <div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end;">
        <div>
          <div style="margin-bottom: 8px; color: #606266; font-size: 14px;">角色筛选</div>
          <el-select v-model="roleFilter" placeholder="选择角色" clearable style="width: 140px;">
            <el-option
              v-for="option in roleOptions"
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
            placeholder="用户名/姓名/邮箱/电话"
            clearable
            style="width: 240px;"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>
        
        <div style="flex: 1; text-align: right;">
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            添加用户
          </el-button>
        </div>
      </div>
    </div>

    <div class="stats-card">
      <el-table :data="paginatedUsers" stripe border>
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="name" label="姓名" width="100" />
        <el-table-column prop="role" label="角色" width="100">
          <template #default="{ row }">
            <el-tag :type="roleMap[row.role].type">
              {{ roleMap[row.role].text }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="email" label="邮箱" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">
              编辑
            </el-button>
            <el-button type="warning" size="small" @click="handleResetPassword(row)">
              重置密码
            </el-button>
            <el-button
              type="danger"
              size="small"
              :disabled="row.role === 'admin'"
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
          :page-sizes="[10, 20, 50]"
          :total="totalCount"
          layout="total, sizes, prev, pager, next"
        />
      </div>
    </div>

    <el-dialog v-model="showAddDialog" title="添加用户" width="500px">
      <el-form :model="addForm" label-width="80px">
        <el-form-item label="用户名" required>
          <el-input v-model="addForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="姓名" required>
          <el-input v-model="addForm.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="addForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="addForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="addForm.role" style="width: 100%;">
            <el-option label="普通用户" value="user" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmAdd">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showEditDialog" title="编辑用户" width="500px">
      <el-form :model="editForm" label-width="80px">
        <el-form-item label="用户名">
          <el-input v-model="editForm.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="editForm.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="editForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="editForm.role" style="width: 100%;">
            <el-option label="普通用户" value="user" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmEdit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
