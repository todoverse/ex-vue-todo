<template>
  <a-config-provider :theme="themeConfig">
    <div :class="{ dark: isDark }" class="min-h-screen">
      <router-view />
    </div>
  </a-config-provider>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const isDark = ref(localStorage.getItem('theme') === 'dark')

const themeConfig = computed(() => ({
  token: {
    colorPrimary: '#7c3aed',
    borderRadius: 8,
  },
  algorithm: isDark.value ? undefined : undefined
}))

const toggleTheme = () => {
  isDark.value = !isDark.value
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

// Provide toggle function globally
import { provide } from 'vue'
provide('toggleTheme', toggleTheme)
provide('isDark', isDark)

// Check auth on mount
onMounted(() => {
  if (!authStore.isLoggedIn && router.currentRoute.value.meta.requiresAuth) {
    router.push('/login')
  }
})
</script>
