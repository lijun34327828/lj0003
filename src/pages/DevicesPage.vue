<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-gray-900">设备管理</h1>
      <button
        @click="handleCreate"
        v-if="canManage"
        class="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        <Plus class="mr-2 h-4 w-4" />
        新增设备
      </button>
    </div>

    <div class="overflow-hidden rounded-lg bg-white shadow-sm">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              设备名称
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              类型
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              位置
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              状态
            </th>
            <th class="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
              操作
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          <tr v-for="device in devices" :key="device.id" class="hover:bg-gray-50">
            <td class="whitespace-nowrap px-6 py-4">
              <div class="flex items-center">
                <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                  <Package class="h-5 w-5 text-blue-600" />
                </div>
                <div class="ml-3">
                  <div class="text-sm font-medium text-gray-900">{{ device.name }}</div>
                  <div v-if="device.description" class="text-xs text-gray-500">
                    {{ device.description }}
                  </div>
                </div>
              </div>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              {{ getTypeLabel(device.type) }}
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              {{ device.location }}
            </td>
            <td class="whitespace-nowrap px-6 py-4">
              <span
                class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="device.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'"
              >
                {{ device.isActive ? '可用' : '停用' }}
              </span>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
              <button
                @click="handleEdit(device)"
                v-if="canManage"
                class="mr-3 text-blue-600 hover:text-blue-900"
              >
                编辑
              </button>
              <button
                @click="handleDelete(device)"
                v-if="canManage"
                class="text-red-600 hover:text-red-900"
              >
                删除
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="devices.length === 0" class="py-12 text-center">
        <Package class="mx-auto mb-3 h-12 w-12 text-gray-300" />
        <p class="text-gray-500">暂无设备</p>
      </div>
    </div>

    <!-- 设备编辑/新增弹窗 -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 class="text-lg font-semibold text-gray-900">
            {{ editingId ? '编辑设备' : '新增设备' }}
          </h2>
          <button @click="closeModal" class="text-gray-400 hover:text-gray-600">
            <X class="h-5 w-5" />
          </button>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4 px-6 py-5">
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">设备名称 *</label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="请输入设备名称"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">设备类型 *</label>
            <select
              v-model="form.type"
              required
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">位置</label>
            <input
              v-model="form.location"
              type="text"
              placeholder="请输入设备所在位置"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">描述</label>
            <textarea
              v-model="form.description"
              rows="3"
              placeholder="请输入设备描述"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            ></textarea>
          </div>

          <div class="flex items-center">
            <input
              id="device-active"
              v-model="form.isActive"
              type="checkbox"
              class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label for="device-active" class="ml-2 text-sm text-gray-700">设备可用</label>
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
import { Plus, Package, X } from 'lucide-vue-next'
import type { Device } from '@/types'
import { useStore } from '@/store'
import { api } from '@/api'

const store = useStore()

const devices = computed(() => store.devices.value)
const canManage = computed(() => store.hasPermission('device:create'))

const typeOptions = [
  { value: 'projector', label: '投影仪' },
  { value: 'laptop', label: '笔记本电脑' },
  { value: 'microphone', label: '麦克风' },
  { value: 'camera', label: '摄像头' },
  { value: 'speaker', label: '音响' },
  { value: 'other', label: '其他' },
]

const getTypeLabel = (type: string) => {
  const found = typeOptions.find(o => o.value === type)
  return found ? found.label : type
}

const showModal = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const errorMsg = ref('')

const form = reactive({
  name: '',
  type: 'other',
  location: '',
  description: '',
  isActive: true,
})

const resetForm = () => {
  form.name = ''
  form.type = 'other'
  form.location = ''
  form.description = ''
  form.isActive = true
  errorMsg.value = ''
}

const handleCreate = () => {
  editingId.value = null
  resetForm()
  showModal.value = true
}

const handleEdit = (device: Device) => {
  editingId.value = device.id
  form.name = device.name
  form.type = device.type
  form.location = device.location || ''
  form.description = device.description || ''
  form.isActive = device.isActive
  errorMsg.value = ''
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
}

const handleSubmit = async () => {
  if (!form.name.trim()) {
    errorMsg.value = '请输入设备名称'
    return
  }

  saving.value = true
  errorMsg.value = ''

  const payload = {
    name: form.name.trim(),
    type: form.type,
    location: form.location.trim(),
    description: form.description.trim(),
    isActive: form.isActive,
  }

  try {
    const res = editingId.value
      ? await api.devices.update(editingId.value, payload)
      : await api.devices.create(payload)

    if (res.success) {
      await store.loadDevices()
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

const handleDelete = (device: Device) => {
  if (!confirm(`确定要删除设备「${device.name}」吗？`)) return

  api.devices.remove(device.id).then(res => {
    if (res.success) {
      store.loadDevices()
    } else {
      alert(res.error || '删除失败')
    }
  })
}

onMounted(() => {
  store.loadDevices()
})
</script>
