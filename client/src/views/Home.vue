<template>
  <a-layout class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <!-- Sidebar -->
    <a-layout-sider :width="280" class="!bg-white dark:!bg-gray-800 border-r border-gray-200 dark:border-gray-700" breakpoint="lg" :collapsed-width="0" :trigger="null" collapsible v-model:collapsed="collapsed">
      <div class="p-4">
        <!-- Logo -->
        <div class="flex items-center mb-6">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-center mr-3">
            <span class="text-xl">📝</span>
          </div>
          <span class="text-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">Note App</span>
        </div>

        <!-- New Note Button -->
        <a-button type="primary" block size="large" @click="createNote" class="mb-6 bg-gradient-to-r from-purple-600 to-indigo-600 border-0">
          <template #icon><PlusOutlined /></template>
          新建笔记
        </a-button>

        <!-- Search -->
        <a-input v-model:value="searchQuery" placeholder="搜索笔记..." class="mb-4" @change="handleSearch">
          <template #prefix><SearchOutlined class="text-gray-400" /></template>
        </a-input>

        <!-- Categories -->
        <div class="mb-6">
          <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">分类</div>
          <a-menu v-model:selectedKeys="selectedCategory" mode="inline" class="!bg-transparent !border-0">
            <a-menu-item key="all" @click="filterByCategory('all')">
              <FolderOutlined />
              <span>全部笔记</span>
              <span class="float-right text-gray-400">{{ notesStore.notes.length }}</span>
            </a-menu-item>
            <a-menu-item v-for="cat in categories" :key="cat" @click="filterByCategory(cat)">
              <FolderOutlined />
              <span>{{ cat }}</span>
              <span class="float-right text-gray-400">{{ getCategoryCount(cat) }}</span>
            </a-menu-item>
          </a-menu>
        </div>

        <!-- Tags -->
        <div class="mb-6">
          <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">标签</div>
          <div class="flex flex-wrap gap-2">
            <a-tag 
              v-for="tag in allTags" 
              :key="tag" 
              :color="selectedTag === tag ? 'purple' : 'default'"
              class="cursor-pointer"
              @click="filterByTag(tag)"
            >
              {{ tag }}
            </a-tag>
          </div>
        </div>
      </div>

      <!-- User Info -->
      <div class="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700">
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <a-avatar class="bg-gradient-to-r from-purple-600 to-indigo-600">
              {{ authStore.user?.username?.[0]?.toUpperCase() }}
            </a-avatar>
            <div class="ml-3">
              <div class="font-medium text-gray-900 dark:text-white">{{ authStore.user?.username }}</div>
              <div class="text-xs text-gray-500">{{ authStore.isAdmin ? '管理员' : '用户' }}</div>
            </div>
          </div>
          <a-dropdown>
            <SettingOutlined class="text-gray-400 hover:text-gray-600 cursor-pointer text-lg" />
            <template #overlay>
              <a-menu>
                <a-menu-item @click="toggleTheme">
                  <BulbOutlined />
                  <span>{{ isDark ? '亮色模式' : '暗色模式' }}</span>
                </a-menu-item>
                <a-menu-item v-if="authStore.isAdmin" @click="$router.push('/users')">
                  <TeamOutlined />
                  <span>用户管理</span>
                </a-menu-item>
                <a-menu-divider />
                <a-menu-item @click="handleLogout">
                  <LogoutOutlined />
                  <span>退出登录</span>
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
      </div>
    </a-layout-sider>

    <!-- Main Content -->
    <a-layout>
      <!-- Header -->
      <a-layout-header class="!bg-white dark:!bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 flex items-center justify-between">
        <div class="flex items-center">
          <a-button type="text" @click="collapsed = !collapsed" class="mr-4 lg:hidden">
            <MenuOutlined />
          </a-button>
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white m-0">
            {{ selectedCategory[0] === 'all' ? '全部笔记' : selectedCategory[0] }}
          </h2>
        </div>
        <div class="flex items-center gap-2">
          <a-radio-group v-model:value="viewMode" button-style="solid" size="small">
            <a-radio-button value="grid"><AppstoreOutlined /></a-radio-button>
            <a-radio-button value="list"><UnorderedListOutlined /></a-radio-button>
          </a-radio-group>
        </div>
      </a-layout-header>

      <!-- Content -->
      <a-layout-content class="p-6">
        <a-spin :spinning="notesStore.loading">
          <!-- Grid View -->
          <div v-if="viewMode === 'grid'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <!-- Pinned Notes -->
            <div v-for="note in notesStore.pinnedNotes" :key="note.id" class="relative">
              <a-card 
                hoverable 
                class="h-full cursor-pointer border-2 border-purple-200 dark:border-purple-800"
                @click="openNote(note.id)"
              >
                <template #title>
                  <div class="flex items-center">
                    <PushpinOutlined class="text-purple-500 mr-2" />
                    <span class="truncate">{{ note.title }}</span>
                  </div>
                </template>
                <template #extra>
                  <a-dropdown @click.stop>
                    <MoreOutlined />
                    <template #overlay>
                      <a-menu>
                        <a-menu-item @click.stop="togglePin(note.id)">
                          <PushpinOutlined />
                          <span>取消置顶</span>
                        </a-menu-item>
                        <a-menu-item @click.stop="toggleArchive(note.id)">
                          <InboxOutlined />
                          <span>归档</span>
                        </a-menu-item>
                        <a-menu-item @click.stop="deleteNote(note.id)" class="text-red-500">
                          <DeleteOutlined />
                          <span>删除</span>
                        </a-menu-item>
                      </a-menu>
                    </template>
                  </a-dropdown>
                </template>
                <p class="text-gray-600 dark:text-gray-400 line-clamp-3 text-sm">
                  {{ getPreview(note.content) }}
                </p>
                <div class="mt-4 flex flex-wrap gap-1">
                  <a-tag v-for="tag in note.tags" :key="tag" color="purple" class="text-xs">{{ tag }}</a-tag>
                </div>
                <div class="mt-3 text-xs text-gray-400">
                  {{ formatDate(note.updated_at) }}
                </div>
              </a-card>
            </div>

            <!-- Unpinned Notes -->
            <div v-for="note in notesStore.unpinnedNotes" :key="note.id">
              <a-card 
                hoverable 
                class="h-full cursor-pointer"
                @click="openNote(note.id)"
              >
                <template #title>
                  <span class="truncate">{{ note.title }}</span>
                </template>
                <template #extra>
                  <a-dropdown @click.stop>
                    <MoreOutlined />
                    <template #overlay>
                      <a-menu>
                        <a-menu-item @click.stop="togglePin(note.id)">
                          <PushpinOutlined />
                          <span>置顶</span>
                        </a-menu-item>
                        <a-menu-item @click.stop="toggleArchive(note.id)">
                          <InboxOutlined />
                          <span>归档</span>
                        </a-menu-item>
                        <a-menu-item @click.stop="deleteNote(note.id)" class="text-red-500">
                          <DeleteOutlined />
                          <span>删除</span>
                        </a-menu-item>
                      </a-menu>
                    </template>
                  </a-dropdown>
                </template>
                <p class="text-gray-600 dark:text-gray-400 line-clamp-3 text-sm">
                  {{ getPreview(note.content) }}
                </p>
                <div class="mt-4 flex flex-wrap gap-1">
                  <a-tag v-for="tag in note.tags" :key="tag" class="text-xs">{{ tag }}</a-tag>
                </div>
                <div class="mt-3 text-xs text-gray-400">
                  {{ formatDate(note.updated_at) }}
                </div>
              </a-card>
            </div>
          </div>

          <!-- List View -->
          <a-list v-else :data-source="notesStore.notes" item-layout="horizontal">
            <template #renderItem="{ item }">
              <a-list-item class="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-colors" @click="openNote(item.id)">
                <template #actions>
                  <a-tooltip title="置顶">
                    <a-button type="text" @click.stop="togglePin(item.id)">
                      <PushpinOutlined :class="{ 'text-purple-500': item.is_pinned }" />
                    </a-button>
                  </a-tooltip>
                  <a-tooltip title="删除">
                    <a-button type="text" danger @click.stop="deleteNote(item.id)">
                      <DeleteOutlined />
                    </a-button>
                  </a-tooltip>
                </template>
                <a-list-item-meta>
                  <template #title>
                    <div class="flex items-center">
                      <PushpinOutlined v-if="item.is_pinned" class="text-purple-500 mr-2" />
                      <span class="font-medium">{{ item.title }}</span>
                    </div>
                  </template>
                  <template #description>
                    <span class="text-gray-500 line-clamp-1">{{ getPreview(item.content) }}</span>
                  </template>
                </a-list-item-meta>
                <div class="flex items-center gap-2">
                  <a-tag v-for="tag in item.tags.slice(0, 2)" :key="tag">{{ tag }}</a-tag>
                  <span class="text-xs text-gray-400">{{ formatDate(item.updated_at) }}</span>
                </div>
              </a-list-item>
            </template>
          </a-list>

          <!-- Empty State -->
          <a-empty v-if="notesStore.notes.length === 0 && !notesStore.loading" description="暂无笔记">
            <a-button type="primary" @click="createNote">创建第一个笔记</a-button>
          </a-empty>
        </a-spin>
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  PlusOutlined, SearchOutlined, FolderOutlined, SettingOutlined,
  BulbOutlined, LogoutOutlined, TeamOutlined, PushpinOutlined,
  MoreOutlined, DeleteOutlined, InboxOutlined, AppstoreOutlined,
  UnorderedListOutlined, MenuOutlined
} from '@ant-design/icons-vue'
import { useAuthStore } from '../stores/auth'
import { useNotesStore } from '../stores/notes'

const router = useRouter()
const authStore = useAuthStore()
const notesStore = useNotesStore()
const toggleTheme = inject('toggleTheme')
const isDark = inject('isDark')

const collapsed = ref(false)
const searchQuery = ref('')
const selectedCategory = ref(['all'])
const selectedTag = ref('')
const viewMode = ref('grid')

const categories = computed(() => {
  const cats = new Set(notesStore.notes.map(n => n.category))
  return Array.from(cats)
})

const allTags = computed(() => {
  const tags = new Set()
  notesStore.notes.forEach(n => {
    (n.tags || []).forEach(t => tags.add(t))
  })
  return Array.from(tags)
})

const getCategoryCount = (cat) => {
  return notesStore.notes.filter(n => n.category === cat).length
}

const getPreview = (content) => {
  if (!content) return '暂无内容'
  return content.replace(/[#*`\[\]]/g, '').substring(0, 100) + (content.length > 100 ? '...' : '')
}

const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  return d.toLocaleDateString('zh-CN')
}

const handleSearch = () => {
  notesStore.fetchNotes({ search: searchQuery.value })
}

const filterByCategory = (cat) => {
  selectedCategory.value = [cat]
  notesStore.fetchNotes({ category: cat === 'all' ? undefined : cat })
}

const filterByTag = (tag) => {
  selectedTag.value = selectedTag.value === tag ? '' : tag
  notesStore.fetchNotes({ tag: selectedTag.value })
}

const createNote = () => {
  router.push('/new')
}

const openNote = (id) => {
  router.push(`/note/${id}`)
}

const togglePin = async (id) => {
  await notesStore.togglePin(id)
  message.success('已更新')
}

const toggleArchive = async (id) => {
  await notesStore.toggleArchive(id)
  notesStore.fetchNotes()
  message.success('已归档')
}

const deleteNote = (id) => {
  Modal.confirm({
    title: '确认删除',
    content: '删除后无法恢复，确定要删除这个笔记吗？',
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    onOk: async () => {
      await notesStore.deleteNote(id)
      message.success('已删除')
    }
  })
}

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}

onMounted(() => {
  notesStore.fetchNotes()
})
</script>
