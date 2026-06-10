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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Plus, Package } from 'lucide-vue-next'
import type { Device } from '@/types'
import { useStore } from '@/store'
import { api } from '@/api'

const store = useStore()

const devices = computed(() => store.devices.value)
const canManage = computed(() => store.hasPermission('device:create'))

const getTypeLabel = (type: string) => {
  const map: Record<string, string> = {
    projector: '投影仪',
    laptop: '笔记本电脑',
    microphone: '麦克风',
    camera: '摄像头',
    speaker: '音响',
    other: '其他',
  }
  return map[type] || type
}

const handleCreate = () => {
  const name = prompt('请输入设备名称：')
  if (!name) return

  const type = prompt('请输入设备类型（projector/laptop/microphone/camera/speaker/other）：', 'other')
  if (!type) return

  const location = prompt('请输入位置：', '') || ''
  const description = prompt('请输入描述：', '') || ''

  api.devices.create({
    name,
    type,
    location,
    description,
  }).then(res => {
    if (res.success) {
      store.loadDevices()
    } else {
      alert(res.error || '创建失败')
    }
  })
}

const handleEdit = (device: Device) => {
  const name = prompt('请输入设备名称：', device.name)
  if (!name) return

  const type = prompt('请输入设备类型：', device.type)
  if (!type) return

  const location = prompt('请输入位置：', device.location) || ''
  const description = prompt('请输入描述：', device.description || '') || ''

  api.devices.update(device.id, {
    name,
    type,
    location,
    description,
  }).then(res => {
    if (res.success) {
      store.loadDevices()
    } else {
      alert(res.error || '更新失败')
    }
  })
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
