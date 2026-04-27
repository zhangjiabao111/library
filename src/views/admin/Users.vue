<script setup lang="ts">
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { mockUsers } from '@/utils/mockData'
import { usePermissionStore, permissionLabels } from '@/stores/permission'
import type { User, UserRole, PermissionKey } from '@/types'

const permissionStore = usePermissionStore()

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
  admin: { text: '管理员', type: 'danger' },
  super_admin: { text: '超级管理员', type: 'warning' }
}

const roleOptions = [
  { label: '全部角色', value: 'all' },
  { label: '普通用户', value: 'user' },
  { label: '管理员', value: 'admin' },
  { label: '超级管理员', value: 'super_admin' }
]

const roleSelectOptions = [
  { label: '普通用户', value: 'user' },
  { label: '管理员', value: 'admin' },
  { label: '超级管理员', value: 'super_admin' }
]

const permissionGroups = computed(() => {
  return permissionStore.getPermissionGroups()
})

const showAddDialog = ref(false)
const showEditDialog = ref(false)
const showPermissionDialog = ref(false)

const addForm = reactive({
  username: '',
  name: '',
  email: '',
  phone: '',
  role: 'user' as UserRole
})

const editForm = reactive({
  id: '',
  username: '',
  name: '',
  email: '',
  phone: '',
  role: 'user' as UserRole
})

const permissionForm = reactive({
  userId: '',
  userName: '',
  role: 'user' as UserRole,
  permissions: [] as PermissionKey[]
})

const groupSelectionState = computed(() => {
  const state: Record<string, { isIndeterminate: boolean; isAllSelected: boolean }> = {}
  
  const groups = permissionGroups.value
  Object.entries(groups).forEach(([groupName, permissions]) => {
    const selectedCount = permissions.filter(p => permissionForm.permissions.includes(p.key)).length
    const totalCount = permissions.length
    
    state[groupName] = {
      isIndeterminate: selectedCount > 0 && selectedCount < totalCount,
      isAllSelected: selectedCount === totalCount && totalCount > 0
    }
  })
  
  return state
})

const handleGroupChange = (groupName: string, value: boolean) => {
  const groups = permissionGroups.value
  const permissions = groups[groupName]
  
  if (!permissions) return
  
  if (value) {
    permissions.forEach(p => {
      if (!permissionForm.permissions.includes(p.key)) {
        permissionForm.permissions.push(p.key)
      }
    })
  } else {
    permissions.forEach(p => {
      const index = permissionForm.permissions.indexOf(p.key)
      if (index > -1) {
        permissionForm.permissions.splice(index, 1)
      }
    })
  }
}

const getUserPermissionDisplay = (user: User): string => {
  const perms = permissionStore.getUserPermissions(user.id, user.role)
  if (perms.length >= Object.keys(permissionLabels).length) {
    return '全部权限'
  }
  if (perms.length > 0) {
    const groups = new Set(perms.map(p => permissionLabels[p]?.group))
    return Array.from(groups).join(', ')
  }
  return '无权限'
}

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

const handlePermission = (user: User) => {
  permissionForm.userId = user.id
  permissionForm.userName = user.name
  permissionForm.role = user.role
  permissionForm.permissions = [...permissionStore.getUserPermissions(user.id, user.role)]
  showPermissionDialog.value = true
}

const handleRoleChange = (newRole: UserRole) => {
  permissionForm.role = newRole
  permissionForm.permissions = [...permissionStore.getPermissionsByRole(newRole)]
}

const handleDelete = (user: User) => {
  if (user.role === 'super_admin') {
    ElMessage.warning('超级管理员无法删除')
    return
  }
  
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
    role: addForm.role,
    createdAt: new Date().toISOString()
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

const confirmPermission = () => {
  permissionStore.setUserPermissions(permissionForm.userId, [...permissionForm.permissions])
  showPermissionDialog.value = false
  ElMessage.success('权限已更新')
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
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="roleMap[row.role]?.type">
              {{ roleMap[row.role]?.text }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="权限摘要">
          <template #default="{ row }">
            <el-tag type="info" size="small">
              {{ getUserPermissionDisplay(row) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="email" label="邮箱" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEdit(row)">
              编辑
            </el-button>
            <el-button type="success" size="small" @click="handlePermission(row)">
              权限
            </el-button>
            <el-button type="warning" size="small" @click="handleResetPassword(row)">
              重置密码
            </el-button>
            <el-button
              type="danger"
              size="small"
              :disabled="row.role === 'super_admin'"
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
            <el-option
              v-for="option in roleSelectOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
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
            <el-option
              v-for="option in roleSelectOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmEdit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showPermissionDialog" title="权限配置" width="600px">
      <div style="margin-bottom: 16px;">
        <el-alert
          :title="'用户：' + permissionForm.userName"
          type="info"
          :closable="false"
          style="margin-bottom: 16px;"
        />
        <el-form label-width="80px">
          <el-form-item label="角色">
            <el-select 
              v-model="permissionForm.role" 
              style="width: 100%;"
              @change="handleRoleChange"
            >
              <el-option
                v-for="option in roleSelectOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
            <div style="margin-top: 8px; font-size: 12px; color: #909399;">
              切换角色将恢复该角色的默认权限
            </div>
          </el-form-item>
        </el-form>
      </div>
      
      <div style="max-height: 400px; overflow-y: auto;">
        <div
          v-for="(permissions, groupName) in permissionGroups"
          :key="groupName"
          style="margin-bottom: 20px;"
        >
          <div style="display: flex; align-items: center; margin-bottom: 12px;">
            <el-checkbox
              :model-value="groupSelectionState[groupName]?.isAllSelected || false"
              :indeterminate="groupSelectionState[groupName]?.isIndeterminate || false"
              @change="(val: boolean) => handleGroupChange(groupName, val)"
              style="font-weight: bold; font-size: 14px;"
            >
              {{ groupName }}
            </el-checkbox>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 16px; padding-left: 24px;">
            <el-checkbox-group v-model="permissionForm.permissions">
              <el-checkbox
                v-for="perm in permissions"
                :key="perm.key"
                :value="perm.key"
              >
                {{ perm.label }}
              </el-checkbox>
            </el-checkbox-group>
          </div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="showPermissionDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmPermission">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
