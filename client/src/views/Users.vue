<template>
  <a-layout class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <a-layout-header class="!bg-white dark:!bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 flex items-center">
      <a-button type="text" @click="$router.push('/')" class="mr-4">
        <ArrowLeftOutlined />
      </a-button>
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white m-0">用户管理</h2>
    </a-layout-header>

    <a-layout-content class="p-6">
      <a-card>
        <a-table :columns="columns" :data-source="users" :loading="loading" row-key="id">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'username'">
              <div class="flex items-center">
                <a-avatar class="bg-gradient-to-r from-purple-600 to-indigo-600 mr-2">
                  {{ record.username[0].toUpperCase() }}
                </a-avatar>
                <div>
                  <div class="font-medium">{{ record.username }}</div>
                  <div class="text-xs text-gray-500">{{ record.email }}</div>
                </div>
              </div>
            </template>
            <template v-if="column.key === 'role'">
              <a-tag :color="record.is_admin ? 'purple' : 'default'">
                {{ record.is_admin ? '管理员' : '用户' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'status'">
              <a-tag :color="record.is_active ? 'green' : 'red'">
                {{ record.is_active ? '活跃' : '禁用' }}
              </a-tag>
            </template>
            <template v-if="column.key === 'created_at'">
              {{ new Date(record.created_at).toLocaleDateString('zh-CN') }}
            </template>
            <template v-if="column.key === 'actions'">
              <a-space>
                <a-button type="link" @click="editUser(record)">
                  <EditOutlined />
                </a-button>
                <a-popconfirm 
                  title="确定删除此用户？" 
                  @confirm="deleteUser(record.id)"
                  :disabled="record.id === authStore.user?.id"
                >
                  <a-button type="link" danger :disabled="record.id === authStore.user?.id">
                    <DeleteOutlined />
                  </a-button>
                </a-popconfirm>
              </a-space>
            </template>
          </template>
        </a-table>
      </a-card>
    </a-layout-content>

    <!-- Edit Modal -->
    <a-modal v-model:open="modalVisible" :title="editingUser ? '编辑用户' : '创建用户'" @ok="handleSave">
      <a-form :model="userForm" layout="vertical">
        <a-form-item label="用户名" required>
          <a-input v-model:value="userForm.username" />
        </a-form-item>
        <a-form-item label="邮箱" required>
          <a-input v-model:value="userForm.email" />
        </a-form-item>
        <a-form-item label="密码" :help="editingUser ? '留空则不修改' : ''">
          <a-input-password v-model:value="userForm.password" />
        </a-form-item>
        <a-form-item label="权限">
          <a-switch v-model:checked="userForm.is_admin" /> 管理员
        </a-form-item>
        <a-form-item label="状态">
          <a-switch v-model:checked="userForm.is_active" /> 启用
        </a-form-item>
      </a-form>
    </a-modal>
  </a-layout>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ArrowLeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons-vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const users = ref([])
const loading = ref(false)
const modalVisible = ref(false)
const editingUser = ref(null)
const userForm = ref({
  username: '',
  email: '',
  password: '',
  is_admin: false,
  is_active: true
})

const columns = [
  { title: '用户', key: 'username' },
  { title: '角色', key: 'role', width: 100 },
  { title: '状态', key: 'status', width: 100 },
  { title: '注册时间', key: 'created_at', width: 150 },
  { title: '操作', key: 'actions', width: 120 }
]

const fetchUsers = async () => {
  loading.value = true
  try {
    const { data } = await axios.get('/api/users')
    users.value = data.users
  } catch (error) {
    message.error('获取用户列表失败')
  } finally {
    loading.value = false
  }
}

const editUser = (user) => {
  editingUser.value = user
  userForm.value = {
    username: user.username,
    email: user.email,
    password: '',
    is_admin: user.is_admin === 1,
    is_active: user.is_active === 1
  }
  modalVisible.value = true
}

const handleSave = async () => {
  try {
    if (editingUser.value) {
      await axios.put(`/api/users/${editingUser.value.id}`, userForm.value)
      message.success('保存成功')
    }
    modalVisible.value = false
    fetchUsers()
  } catch (error) {
    message.error(error.response?.data?.error || '保存失败')
  }
}

const deleteUser = async (id) => {
  try {
    await axios.delete(`/api/users/${id}`)
    message.success('删除成功')
    fetchUsers()
  } catch (error) {
    message.error(error.response?.data?.error || '删除失败')
  }
}

onMounted(fetchUsers)
</script>
