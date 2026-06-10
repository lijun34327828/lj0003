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
        <div class="h-32 bg-gradient-to-br from-blue-400 to-blue-600">
          <div class="flex h-full items-end p-4">
            <h3 class="text-lg font-semibold text-white">{{ room.name }}</h3>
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Plus, Users, MapPin, Building2 } from 'lucide-vue-next'
import type { Room } from '@/types'
import { useStore } from '@/store'
import { api } from '@/api'

const store = useStore()

const rooms = computed(() => store.rooms.value)
const canManage = computed(() => store.hasPermission('room:create'))

const handleCreate = () => {
  const name = prompt('请输入会议室名称：')
  if (!name) return

  const capacity = prompt('请输入容纳人数：', '10')
  if (!capacity) return

  const location = prompt('请输入位置：', '') || ''
  const description = prompt('请输入描述：', '') || ''
  const facilitiesStr = prompt('请输入设施（用逗号分隔）：', '投影仪,白板') || ''
  const facilities = facilitiesStr.split(',').map(f => f.trim()).filter(f => f)

  api.rooms.create({
    name,
    capacity: parseInt(capacity),
    location,
    description,
    facilities,
  }).then(res => {
    if (res.success) {
      store.loadRooms()
    } else {
      alert(res.error || '创建失败')
    }
  })
}

const handleEdit = (room: Room) => {
  const name = prompt('请输入会议室名称：', room.name)
  if (!name) return

  const capacity = prompt('请输入容纳人数：', String(room.capacity))
  if (!capacity) return

  const location = prompt('请输入位置：', room.location) || ''
  const description = prompt('请输入描述：', room.description || '') || ''
  const facilitiesStr = prompt('请输入设施（用逗号分隔）：', room.facilities.join(', ')) || ''
  const facilities = facilitiesStr.split(',').map(f => f.trim()).filter(f => f)

  api.rooms.update(room.id, {
    name,
    capacity: parseInt(capacity),
    location,
    description,
    facilities,
  }).then(res => {
    if (res.success) {
      store.loadRooms()
    } else {
      alert(res.error || '更新失败')
    }
  })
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
