import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { PermissionKey, UserRole } from '@/types'

export const rolePermissions: Record<UserRole, PermissionKey[]> = {
  user: [
    'seat:view'
  ],
  admin: [
    'seat:view', 'seat:add', 'seat:edit', 'seat:delete', 'seat:batch',
    'user:view', 'user:add', 'user:edit',
    'library:view', 'library:add', 'library:edit',
    'reservation:view', 'reservation:cancel',
    'setting:view', 'setting:edit', 'setting:stats'
  ],
  super_admin: [
    'seat:view', 'seat:add', 'seat:edit', 'seat:delete', 'seat:batch',
    'user:view', 'user:add', 'user:edit', 'user:delete', 'user:role',
    'library:view', 'library:add', 'library:edit', 'library:delete',
    'reservation:view', 'reservation:cancel', 'reservation:recycle',
    'setting:view', 'setting:edit', 'setting:init', 'setting:stats'
  ]
}

export const permissionLabels: Record<PermissionKey, { label: string; group: string }> = {
  'seat:view': { label: '查看座位', group: '座位管理' },
  'seat:add': { label: '添加座位', group: '座位管理' },
  'seat:edit': { label: '编辑座位', group: '座位管理' },
  'seat:delete': { label: '删除座位', group: '座位管理' },
  'seat:batch': { label: '批量操作座位', group: '座位管理' },
  'user:view': { label: '查看用户', group: '用户管理' },
  'user:add': { label: '添加用户', group: '用户管理' },
  'user:edit': { label: '编辑用户', group: '用户管理' },
  'user:delete': { label: '删除用户', group: '用户管理' },
  'user:role': { label: '分配角色权限', group: '用户管理' },
  'library:view': { label: '查看图书馆', group: '图书馆管理' },
  'library:add': { label: '添加图书馆', group: '图书馆管理' },
  'library:edit': { label: '编辑图书馆', group: '图书馆管理' },
  'library:delete': { label: '删除图书馆', group: '图书馆管理' },
  'reservation:view': { label: '查看预约', group: '预约管理' },
  'reservation:cancel': { label: '取消预约', group: '预约管理' },
  'reservation:recycle': { label: '资源回收', group: '预约管理' },
  'setting:view': { label: '查看设置', group: '系统设置' },
  'setting:edit': { label: '修改设置', group: '系统设置' },
  'setting:init': { label: '数据初始化', group: '系统设置' },
  'setting:stats': { label: '统计监控', group: '系统设置' }
}

export const usePermissionStore = defineStore('permission', () => {
  const userPermissions = ref<Record<string, PermissionKey[]>>({})

  const getPermissionsByRole = (role: UserRole): PermissionKey[] => {
    return rolePermissions[role] || []
  }

  const getUserPermissions = (userId: string, role: UserRole): PermissionKey[] => {
    if (userPermissions.value[userId]) {
      return userPermissions.value[userId]
    }
    return getPermissionsByRole(role)
  }

  const setUserPermissions = (userId: string, permissions: PermissionKey[]) => {
    userPermissions.value[userId] = permissions
  }

  const hasPermission = (userId: string, role: UserRole, permission: PermissionKey): boolean => {
    const userPerms = getUserPermissions(userId, role)
    return userPerms.includes(permission)
  }

  const hasAnyPermission = (userId: string, role: UserRole, permissions: PermissionKey[]): boolean => {
    return permissions.some(p => hasPermission(userId, role, p))
  }

  const hasAllPermissions = (userId: string, role: UserRole, permissions: PermissionKey[]): boolean => {
    return permissions.every(p => hasPermission(userId, role, p))
  }

  const getPermissionGroups = (): Record<string, { key: PermissionKey; label: string }[]> => {
    const groups: Record<string, { key: PermissionKey; label: string }[]> = {}
    
    Object.entries(permissionLabels).forEach(([key, value]) => {
      if (!groups[value.group]) {
        groups[value.group] = []
      }
      groups[value.group].push({
        key: key as PermissionKey,
        label: value.label
      })
    })
    
    return groups
  }

  return {
    rolePermissions,
    permissionLabels,
    userPermissions,
    getPermissionsByRole,
    getUserPermissions,
    setUserPermissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    getPermissionGroups
  }
})
