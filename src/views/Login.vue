<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const form = reactive({
  username: '',
  password: ''
})

const loading = ref(false)

const handleLogin = async () => {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }

  loading.value = true
  
  setTimeout(() => {
    const success = userStore.login(form.username, form.password)
    loading.value = false
    
    if (success) {
      ElMessage.success('登录成功')
      const redirect = route.query.redirect as string
      if (redirect) {
        router.push(redirect)
      } else if (userStore.currentUser?.role === 'admin') {
        router.push('/admin/dashboard')
      } else {
        router.push('/reservation')
      }
    } else {
      ElMessage.error('用户名或密码错误')
    }
  }, 500)
}
</script>

<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-title">
        <el-icon :size="32" color="#667eea">
          <OfficeBuilding />
        </el-icon>
        <div style="margin-top: 16px;">图书馆座位预约系统</div>
      </div>
      
      <el-form class="login-form" @submit.prevent="handleLogin">
        <el-form-item>
          <el-input
            v-model="form.username"
            placeholder="用户名"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item>
          <el-input
            v-model="form.password"
            type="password"
            placeholder="密码"
            prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            @click="handleLogin"
            style="width: 100%"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>
      
      <div style="margin-top: 20px; font-size: 12px; color: #909399; text-align: center;">
        <div>测试账号：</div>
        <div>用户: student1 / user123</div>
        <div>管理员: admin / admin123</div>
      </div>
    </div>
  </div>
</template>
