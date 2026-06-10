<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-gray-900">日程管理</h1>
      <button
        @click="handleCreate"
        v-if="canCreate"
        class="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        <Plus class="mr-2 h-4 w-4" />
        新建日程
      </button>
    </div>

    <div class="flex flex-wrap gap-4 rounded-lg bg-white p-4 shadow-sm">
      <div>
        <label class="mb-1 block text-sm text-gray-600">状态筛选</label>
        <select
          v-model="filter.status"
          class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">全部状态</option>
          <option value="confirmed">已确认</option>
          <option value="draft">草稿</option>
          <option value="cancelled">已取消</option>
          <option value="completed">已完成</option>
          <option value="overdue">已逾期</option>
        </select>
      </div>
      <div>
        <label class="mb-1 block text-sm text-gray-600">开始日期</label>
        <input
          v-model="filter.startDate"
          type="date"
          class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label class="mb-1 block text-sm text-gray-600">结束日期</label>
        <input
          v-model="filter.endDate"
          type="date"
          class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </div>
      <div class="flex items-end">
        <button
          @click="loadSchedules"
          class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
        >
          搜索
        </button>
      </div>
    </div>

    <div class="overflow-hidden rounded-lg bg-white shadow-sm">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              日程标题
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              时间
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              地点/会议室
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              状态
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              重复
            </th>
            <th class="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
              操作
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          <tr v-for="schedule in schedules" :key="schedule.id" class="hover:bg-gray-50">
            <td class="whitespace-nowrap px-6 py-4">
              <div class="flex items-center">
                <div
                  class="h-3 w-3 flex-shrink-0 rounded-full"
                  :style="{ backgroundColor: schedule.color || '#3b82f6' }"
                ></div>
                <span class="ml-3 text-sm font-medium text-gray-900">{{ schedule.title }}</span>
              </div>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              <div>{{ formatDate(schedule.startTime) }}</div>
              <div class="text-xs text-gray-400">
                {{ formatTime(schedule.startTime) }} - {{ formatTime(schedule.endTime) }}
              </div>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              {{ getRoomName(schedule.roomId) || schedule.location || '-' }}
            </td>
            <td class="whitespace-nowrap px-6 py-4">
              <span
                class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="getStatusClass(schedule.status)"
              >
                {{ getStatusLabel(schedule.status) }}
              </span>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              <span v-if="schedule.recurrenceRule">
                {{ getRecurrenceLabel(schedule.recurrenceRule.type) }}
              </span>
              <span v-else>-</span>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
              <button
                @click="handleEdit(schedule)"
                v-if="canEdit(schedule)"
                class="mr-3 text-blue-600 hover:text-blue-900"
              >
                编辑
              </button>
              <button
                @click="handleDelete(schedule)"
                v-if="canDelete(schedule)"
                class="text-red-600 hover:text-red-900"
              >
                删除
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="schedules.length === 0" class="py-12 text-center">
        <Calendar class="mx-auto mb-3 h-12 w-12 text-gray-300" />
        <p class="text-gray-500">暂无日程</p>
      </div>
    </div>

    <ScheduleForm
      v-if="showForm"
      :visible="showForm"
      :schedule="editingSchedule"
      @close="showForm = false"
      @saved="handleSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus, Calendar } from 'lucide-vue-next'
import type { Schedule, ScheduleStatus } from '@/types'
import { useStore } from '@/store'
import { api } from '@/api'
import ScheduleForm from '@/components/schedule/ScheduleForm.vue'
import { formatDate, formatTime } from '@/utils/date'

const store = useStore()

const filter = ref({
  status: '',
  startDate: '',
  endDate: '',
})

const showForm = ref(false)
const editingSchedule = ref<Schedule | null>(null)

const canCreate = computed(() => store.hasPermission('schedule:create'))

const schedules = computed(() => {
  let list = store.schedules.value

  if (filter.value.status) {
    list = list.filter(s => s.status === filter.value.status)
  }

  if (filter.value.startDate) {
    list = list.filter(s => new Date(s.endTime) >= new Date(filter.value.startDate))
  }

  if (filter.value.endDate) {
    const end = new Date(filter.value.endDate)
    end.setHours(23, 59, 59, 999)
    list = list.filter(s => new Date(s.startTime) <= end)
  }

  return list.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
})

const canEdit = (schedule: Schedule) => {
  if (store.hasPermission('schedule:edit_all')) return true
  return schedule.creatorId === store.currentUser?.id
}

const canDelete = (schedule: Schedule) => {
  if (store.hasPermission('schedule:delete_all')) return true
  return schedule.creatorId === store.currentUser?.id
}

const getRoomName = (roomId?: string) => {
  if (!roomId) return ''
  return store.getRoomName(roomId)
}

const getStatusClass = (status: ScheduleStatus) => {
  const map: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    confirmed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
    completed: 'bg-blue-100 text-blue-800',
    overdue: 'bg-orange-100 text-orange-800',
  }
  return map[status] || 'bg-gray-100 text-gray-800'
}

const getStatusLabel = (status: ScheduleStatus) => {
  const map: Record<string, string> = {
    draft: '草稿',
    confirmed: '已确认',
    cancelled: '已取消',
    completed: '已完成',
    overdue: '已逾期',
  }
  return map[status] || status
}

const getRecurrenceLabel = (type: string) => {
  const map: Record<string, string> = {
    none: '不重复',
    daily: '每天',
    weekly: '每周',
    monthly: '每月',
    yearly: '每年',
  }
  return map[type] || type
}

const handleCreate = () => {
  editingSchedule.value = null
  showForm.value = true
}

const handleEdit = (schedule: Schedule) => {
  editingSchedule.value = schedule
  showForm.value = true
}

const handleDelete = async (schedule: Schedule) => {
  let deleteMode = 'single'
  
  if (schedule.recurrenceGroupId) {
    const choice = confirm('这是一个重复日程，选择删除范围：\n1. 仅删除此日程\n2. 删除此日程及后续所有\n3. 删除整个系列')
    if (!choice) return
    
    if (choice === '2') deleteMode = 'future'
    else if (choice === '3') deleteMode = 'all'
    else deleteMode = 'single'
  } else {
    if (!confirm('确定要删除这个日程吗？')) return
  }

  const res = await api.schedules.remove(schedule.id, { deleteMode })
  if (res.success) {
    loadSchedules()
  } else {
    alert(res.error || '删除失败')
  }
}

const handleSaved = () => {
  loadSchedules()
}

const loadSchedules = () => {
  const params: Record<string, any> = {}
  if (filter.value.startDate) params.startDate = filter.value.startDate
  if (filter.value.endDate) params.endDate = filter.value.endDate
  if (filter.value.status) params.status = filter.value.status
  store.loadSchedules(params)
}

onMounted(() => {
  loadSchedules()
})
</script>
