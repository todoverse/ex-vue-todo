<template>
  <a-layout class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <!-- Header -->
    <a-layout-header class="!bg-white dark:!bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 flex items-center justify-between">
      <div class="flex items-center flex-1">
        <a-button type="text" @click="$router.push('/')" class="mr-4">
          <ArrowLeftOutlined />
        </a-button>
        <a-input 
          v-model:value="form.title" 
          placeholder="笔记标题" 
          class="!text-lg font-semibold !border-0 !bg-transparent flex-1"
          size="large"
        />
      </div>
      <div class="flex items-center gap-2">
        <a-button @click="togglePin" :type="form.is_pinned ? 'primary' : 'default'">
          <PushpinOutlined />
          {{ form.is_pinned ? '已置顶' : '置顶' }}
        </a-button>
        <a-button type="primary" @click="saveNote" :loading="saving" class="bg-gradient-to-r from-purple-600 to-indigo-600 border-0">
          <SaveOutlined />
          保存
        </a-button>
      </div>
    </a-layout-header>

    <a-layout>
      <!-- Sidebar -->
      <a-layout-sider width="250" class="!bg-white dark:!bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-4">
        <div class="space-y-4">
          <!-- Category -->
          <div>
            <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">分类</div>
            <a-select v-model:value="form.category" class="w-full" :options="categoryOptions" />
          </div>

          <!-- Tags -->
          <div>
            <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">标签</div>
            <div class="flex flex-wrap gap-1 mb-2">
              <a-tag v-for="tag in form.tags" :key="tag" closable @close="removeTag(tag)">{{ tag }}</a-tag>
            </div>
            <a-input 
              v-model:value="newTag" 
              placeholder="添加标签" 
              @pressEnter="addTag"
              size="small"
            >
              <template #suffix>
                <PlusOutlined class="text-gray-400 cursor-pointer" @click="addTag" />
              </template>
            </a-input>
          </div>

          <!-- Info -->
          <div class="pt-4 border-t border-gray-200 dark:border-gray-700">
            <div class="text-xs text-gray-500 dark:text-gray-400">
              <p>创建时间：{{ formatDate(note?.created_at) }}</p>
              <p>更新时间：{{ formatDate(note?.updated_at) }}</p>
            </div>
          </div>
        </div>
      </a-layout-sider>

      <!-- Editor -->
      <a-layout-content class="p-6">
        <div ref="editorRef" class="h-full"></div>
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ArrowLeftOutlined, PushpinOutlined, SaveOutlined, PlusOutlined } from '@ant-design/icons-vue'
import { useNotesStore } from '../stores/notes'
import Vditor from 'vditor'
import 'vditor/dist/index.css'

const route = useRoute()
const router = useRouter()
const notesStore = useNotesStore()

const editorRef = ref(null)
const vditor = ref(null)
const saving = ref(false)
const note = ref(null)
const newTag = ref('')

const form = ref({
  title: '',
  content: '',
  category: 'default',
  tags: [],
  is_pinned: 0
})

const categoryOptions = [
  { value: 'default', label: '默认' },
  { value: '学习', label: '学习' },
  { value: '工作', label: '工作' },
  { value: '生活', label: '生活' }
]

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

const addTag = () => {
  if (newTag.value && !form.value.tags.includes(newTag.value)) {
    form.value.tags.push(newTag.value)
    newTag.value = ''
  }
}

const removeTag = (tag) => {
  form.value.tags = form.value.tags.filter(t => t !== tag)
}

const togglePin = () => {
  form.value.is_pinned = form.value.is_pinned ? 0 : 1
}

const saveNote = async () => {
  if (!form.value.title.trim()) {
    message.warning('请输入标题')
    return
  }

  saving.value = true
  try {
    form.value.content = vditor.value?.getValue() || ''
    
    if (route.params.id) {
      await notesStore.updateNote(route.params.id, form.value)
      message.success('保存成功')
    } else {
      const newNote = await notesStore.createNote(form.value)
      message.success('创建成功')
      router.replace(`/note/${newNote.id}`)
    }
  } catch (error) {
    message.error('保存失败')
  } finally {
    saving.value = false
  }
}

const initEditor = async () => {
  await nextTick()
  
  vditor.value = new Vditor(editorRef.value, {
    height: '100%',
    mode: 'ir',
    placeholder: '开始编写您的笔记...',
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'classic',
    toolbar: [
      'headings', 'bold', 'italic', 'strike', '|',
      'line', 'quote', 'list', 'ordered-list', 'check', '|',
      'code', 'inline-code', 'link', 'table', '|',
      'upload', 'record', '|',
      'undo', 'redo', '|',
      'fullscreen', 'edit-mode', 'outline', 'preview'
    ],
    cache: { enable: false },
    after: () => {
      vditor.value.setValue(form.value.content || '')
    }
  })
}

onMounted(async () => {
  if (route.params.id) {
    try {
      note.value = await notesStore.fetchNote(route.params.id)
      form.value = {
        title: note.value.title,
        content: note.value.content,
        category: note.value.category,
        tags: note.value.tags || [],
        is_pinned: note.value.is_pinned
      }
    } catch (error) {
      message.error('笔记不存在')
      router.push('/')
      return
    }
  }
  
  initEditor()
})

onUnmounted(() => {
  vditor.value?.destroy()
})
</script>

<style scoped>
:deep(.vditor) {
  height: calc(100vh - 64px - 48px) !important;
}
</style>
