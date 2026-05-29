import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useNotesStore = defineStore('notes', () => {
  const notes = ref([])
  const currentNote = ref(null)
  const categories = ref(['default', '学习', '工作', '生活'])
  const loading = ref(false)
  
  const pinnedNotes = computed(() => notes.value.filter(n => n.is_pinned))
  const unpinnedNotes = computed(() => notes.value.filter(n => !n.is_pinned))
  
  const fetchNotes = async (params = {}) => {
    loading.value = true
    try {
      const { data } = await axios.get('/api/notes', { params })
      notes.value = data.notes
      return data.notes
    } finally {
      loading.value = false
    }
  }
  
  const fetchNote = async (id) => {
    const { data } = await axios.get(`/api/notes/${id}`)
    currentNote.value = data.note
    return data.note
  }
  
  const createNote = async (note) => {
    const { data } = await axios.post('/api/notes', note)
    notes.value.unshift(data.note)
    return data.note
  }
  
  const updateNote = async (id, updates) => {
    const { data } = await axios.put(`/api/notes/${id}`, updates)
    const index = notes.value.findIndex(n => n.id === id)
    if (index !== -1) {
      notes.value[index] = data.note
    }
    if (currentNote.value?.id === id) {
      currentNote.value = data.note
    }
    return data.note
  }
  
  const deleteNote = async (id) => {
    await axios.delete(`/api/notes/${id}`)
    notes.value = notes.value.filter(n => n.id !== id)
  }
  
  const togglePin = async (id) => {
    const { data } = await axios.post(`/api/notes/${id}/pin`)
    const note = notes.value.find(n => n.id === id)
    if (note) {
      note.is_pinned = data.is_pinned ? 1 : 0
    }
  }
  
  const toggleArchive = async (id) => {
    const { data } = await axios.post(`/api/notes/${id}/archive`)
    const note = notes.value.find(n => n.id === id)
    if (note) {
      note.is_archived = data.is_archived ? 1 : 0
    }
  }
  
  return { 
    notes, currentNote, categories, loading,
    pinnedNotes, unpinnedNotes,
    fetchNotes, fetchNote, createNote, updateNote, deleteNote, togglePin, toggleArchive
  }
})
