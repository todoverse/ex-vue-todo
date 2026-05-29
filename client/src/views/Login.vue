<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 px-4">
    <div class="w-full max-w-md">
      <!-- Logo -->
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-r from-purple-600 to-indigo-600 mb-4 shadow-xl shadow-purple-500/30">
          <span class="text-4xl">📝</span>
        </div>
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">Note App</h1>
        <p class="text-gray-600 dark:text-gray-400">Markdown 笔记应用</p>
      </div>

      <!-- Form -->
      <div class="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-200 dark:border-gray-700">
        <a-form
          :model="form"
          @finish="handleLogin"
          layout="vertical"
        >
          <a-form-item name="username" :rules="[{ required: true, message: '请输入用户名' }]">
            <a-input v-model:value="form.username" placeholder="用户名" size="large">
              <template #prefix><UserOutlined class="text-gray-400" /></template>
            </a-input>
          </a-form-item>

          <a-form-item name="password" :rules="[{ required: true, message: '请输入密码' }]">
            <a-input-password v-model:value="form.password" placeholder="密码" size="large">
              <template #prefix><LockOutlined class="text-gray-400" /></template>
            </a-input-password>
          </a-form-item>

          <a-form-item>
            <a-button type="primary" html-type="submit" :loading="loading" block size="large" class="bg-gradient-to-r from-purple-600 to-indigo-600 border-0">
              登录
            </a-button>
          </a-form-item>
        </a-form>

        <div class="text-center">
          <span class="text-gray-600 dark:text-gray-400">还没有账户？</span>
          <router-link to="/register" class="text-purple-600 dark:text-purple-400 hover:underline ml-1">立即注册</router-link>
        </div>
      </div>

      <!-- Theme Toggle -->
      <div class="mt-6 text-center">
        <a-button @click="toggleTheme" class="dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300">
          <template #icon>
            <BulbOutlined v-if="isDark" class="text-yellow-400" />
            <BulbFilled v-else class="text-indigo-500" />
          </template>
          {{ isDark ? '亮色模式' : '暗色模式' }}
        </a-button>
      </div>

      <!-- Test accounts -->
      <div class="mt-6 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
        <p class="text-sm text-gray-600 dark:text-gray-400">
          测试账户：testuser / test123<br>
          管理员：admin / admin123
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, inject } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { UserOutlined, LockOutlined, BulbOutlined, BulbFilled } from '@ant-design/icons-vue'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const toggleTheme = inject('toggleTheme')
const isDark = inject('isDark')

const form = ref({
  username: '',
  password: ''
})
const loading = ref(false)

const handleLogin = async () => {
  loading.value = true
  try {
    await authStore.login(form.value.username, form.value.password)
    message.success('登录成功')
    router.push('/')
  } catch (error) {
    message.error(error.response?.data?.error || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>
