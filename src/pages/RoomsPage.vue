<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-gray-900">会议室管理</h1>
      <button
        @click="handleCreate"
        v-if="canManage"
        class="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        <Plus class="mr-2 h-4 w-4" />
        新增会议室
      </button>
    </div>

    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="room in rooms"
        :key="room.id"
        class="overflow-hidden rounded-xl bg-white shadow-sm transition-shadow hover:shadow-md"
      >
        <div :class="room.isActive ? 'h-32 bg-gradient-to-br from-blue-400 to-blue-600' : 'h-32 bg-gradient-to-br from-gray-400 to-gray-600'">
          <div class="flex h-full items-end justify-between p-4">
            <h3 class="text-lg font-semibold text-white">{{ room.name }}</h3>
            <span
              class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
              :class="room.isActive ? 'bg-white/20 text-white' : 'bg-white/20 text-white'"
            >
              {{ room.isActive ? '可用' : '停用' }}
            </span>
          </div>
        </div>
        <div class="p-4">
          <div class="space-y-2 text-sm text-gray-600">
            <div class="flex items-center">
              <Users class="mr-2 h-4 w-4 text-gray-400" />
              容纳 {{ room.capacity }} 人
            </div>
            <div class="flex items-center">
              <MapPin class="mr-2 h-4 w-4 text-gray-400" />
              {{ room.location }}
            </div>
            <div v-if="room.description" class="text-gray-500">
              {{ room.description }}
            </div>
          </div>

          <div class="mt-4 flex flex-wrap gap-1">
            <span
              v-for="facility in room.facilities.slice(0, 4)"
              :key="facility"
              class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600"
            >
              {{ facility }}
            </span>
            <span
              v-if="room.facilities.length > 4"
              class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600"
            >
              +{{ room.facilities.length - 4 }}
            </span>
          </div>

          <div v-if="canManage" class="mt-4 flex space-x-2 border-t border-gray-100 pt-3">
            <button
              @click="handleEdit(room)"
              class="flex-1 rounded-lg border border-gray-300 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
            >
              编辑
            </button>
            <button
              @click="handleDelete(room)"
              class="flex-1 rounded-lg border border-red-300 py-1.5 text-sm text-red-600 hover:bg-red-50"
            >
              删除
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="rooms.length === 0" class="rounded-lg bg-white py-12 text-center shadow-sm">
      <Building2 class="mx-auto mb-3 h-12 w-12 text-gray-300" />
      <p class="text-gray-500">暂无会议室</p>
    </div>

    <!-- 会议室编辑/新增弹窗 -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 class="text-lg font-semibold text-gray-900">
            {{ editingId ? '编辑会议室' : '新增会议室' }}
          </h2>
          <button @click="closeModal" class="text-gray-400 hover:text-gray-600">
            <X class="h-5 w-5" />
          </button>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4 px-6 py-5">
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">会议室名称 *</label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="请输入会议室名称"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">容纳人数 *</label>
            <input
              v-model.number="form.capacity"
              type="number"
              min="1"
              required
              placeholder="请输入容纳人数"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">位置</label>
            <input
              v-model="form.location"
              type="text"
              placeholder="请输入会议室位置"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">设施（用逗号分隔）</label>
            <input
              v-model="facilitiesInput"
              type="text"
              placeholder="例如：投影仪,白板,视频会议"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <p class="mt-1 text-xs text-gray-500">多个设施用英文或中文逗号分隔</p>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">描述</label>
            <textarea
              v-model="form.description"
              rows="3"
              placeholder="请输入会议室描述"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            ></textarea>
          </div>

          <div class="flex items-center">
            <input
              id="room-active"
              v-model="form.isActive"
              type="checkbox"
              class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label for="room-active" class="ml-2 text-sm text-gray-700">会议室可用</label>
          </div>

          <p v-if="errorMsg" class="text-sm text-red-600">{{ errorMsg }}</p>

          <div class="flex justify-end space-x-2 border-t border-gray-100 pt-4">
            <button
              type="button"
              @click="closeModal"
              class="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              取消
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {{ saving ? '保存中...' : '保存' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Plus, Users, MapPin, Building2, X } from 'lucide-vue-next'
import type { Room } from '@/types'
import { useStore } from '@/store'
import { api } from '@/api'

const store = useStore()

const rooms = computed(() => store.rooms.value)
const canManage = computed(() => store.hasPermission('room:create'))

const showModal = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const errorMsg = ref('')
const facilitiesInput = ref('')

const form = reactive({
  name: '',
  capacity: 10,
  location: '',
  description: '',
  isActive: true,
})

const resetForm = () => {
  form.name = ''
  form.capacity = 10
  form.location = ''
  form.description = ''
  form.isActive = true
  facilitiesInput.value = ''
  errorMsg.value = ''
}

const parseFacilities = (input: string): string[] => {
  return input
    .split(/[,，]/)
    .map(f => f.trim())
    .filter(f => f)
}

const handleCreate = () => {
  editingId.value = null
  resetForm()
  showModal.value = true
}

const handleEdit = (room: Room) => {
  editingId.value = room.id
  form.name = room.name
  form.capacity = room.capacity
  form.location = room.location
  form.description = room.description || ''
  form.isActive = room.isActive
  facilitiesInput.value = room.facilities.join(', ')
  errorMsg.value = ''
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
}

const handleSubmit = async () => {
  if (!form.name.trim()) {
    errorMsg.value = '请输入会议室名称'
    return
  }

  if (!form.capacity || form.capacity < 1) {
    errorMsg.value = '请输入有效的容纳人数'
    return
  }

  saving.value = true
  errorMsg.value = ''

  const facilities = parseFacilities(facilitiesInput.value)

  const payload = {
    name: form.name.trim(),
    capacity: form.capacity,
    location: form.location.trim(),
    description: form.description.trim(),
    facilities,
    isActive: form.isActive,
  }

  try {
    const res = editingId.value
      ? await api.rooms.update(editingId.value, payload)
      : await api.rooms.create(payload)

    if (res.success) {
      await store.loadRooms()
      showModal.value = false
    } else {
      errorMsg.value = res.error || '保存失败'
    }
  } catch (e) {
    errorMsg.value = '保存失败，请稍后重试'
  } finally {
    saving.value = false
  }
}

const handleDelete = (room: Room) => {
  if (!confirm(`确定要删除会议室「${room.name}」吗？`)) return

  api.rooms.remove(room.id).then(res => {
    if (res.success) {
      store.loadRooms()
    } else {
      alert(res.error || '删除失败')
    }
  })
}

onMounted(() => {
  store.loadRooms()
})
</script>
