<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 px-4">
    <div class="w-full max-w-md">
      <!-- Logo -->
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-r from-purple-600 to-indigo-600 mb-4 shadow-xl shadow-purple-500/30">
          <span class="text-4xl">📝</span>
        </div>
        <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-2">创建账户</h1>
        <p class="text-gray-600 dark:text-gray-400">开始记录您的想法</p>
      </div>

      <!-- Form -->
      <div class="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-xl border border-gray-200 dark:border-gray-700">
        <a-form :model="form" @finish="handleRegister" layout="vertical">
          <a-form-item name="username" :rules="[{ required: true, message: '请输入用户名' }]">
            <a-input v-model:value="form.username" placeholder="用户名" size="large">
              <template #prefix><UserOutlined class="text-gray-400" /></template>
            </a-input>
          </a-form-item>

          <a-form-item name="email" :rules="[{ required: true, type: 'email', message: '请输入有效邮箱' }]">
            <a-input v-model:value="form.email" placeholder="邮箱" size="large">
              <template #prefix><MailOutlined class="text-gray-400" /></template>
            </a-input>
          </a-form-item>

          <a-form-item name="password" :rules="[{ required: true, min: 6, message: '密码至少6位' }]">
            <a-input-password v-model:value="form.password" placeholder="密码" size="large">
              <template #prefix><LockOutlined class="text-gray-400" /></template>
            </a-input-password>
          </a-form-item>

          <a-form-item name="confirm" :rules="[{ required: true, message: '请确认密码' }, { validator: validateConfirm }]">
            <a-input-password v-model:value="form.confirm" placeholder="确认密码" size="large">
              <template #prefix><LockOutlined class="text-gray-400" /></template>
            </a-input-password>
          </a-form-item>

          <a-form-item>
            <a-button type="primary" html-type="submit" :loading="loading" block size="large" class="bg-gradient-to-r from-purple-600 to-indigo-600 border-0">
              注册
            </a-button>
          </a-form-item>
        </a-form>

        <div class="text-center">
          <span class="text-gray-600 dark:text-gray-400">已有账户？</span>
          <router-link to="/login" class="text-purple-600 dark:text-purple-400 hover:underline ml-1">立即登录</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons-vue'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const form = ref({
  username: '',
  email: '',
  password: '',
  confirm: ''
})
const loading = ref(false)

const validateConfirm = async (rule, value) => {
  if (value !== form.value.password) {
    throw new Error('两次密码不一致')
  }
}

const handleRegister = async () => {
  loading.value = true
  try {
    await authStore.register(form.value.username, form.value.email, form.value.password)
    message.success('注册成功')
    router.push('/')
  } catch (error) {
    message.error(error.response?.data?.error || '注册失败')
  } finally {
    loading.value = false
  }
}
</script>
