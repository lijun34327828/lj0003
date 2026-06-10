<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-gray-900">历史归档</h1>
      <button
        @click="runArchive"
        v-if="canManage"
        class="flex items-center rounded-lg bg-gray-600 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
      >
        <Archive class="mr-2 h-4 w-4" />
        执行归档
      </button>
    </div>

    <div class="flex flex-wrap gap-4 rounded-lg bg-white p-4 shadow-sm">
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
          @click="loadArchiveSchedules"
          class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
        >
          查询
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
              状态
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              创建人
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              归档时间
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
                  class="h-3 w-3 flex-shrink-0 rounded-full opacity-60"
                  :style="{ backgroundColor: schedule.color || '#3b82f6' }"
                ></div>
                <span class="ml-3 text-sm text-gray-700">{{ schedule.title }}</span>
              </div>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              <div>{{ formatDate(schedule.startTime) }}</div>
              <div class="text-xs text-gray-400">
                {{ formatTime(schedule.startTime) }} - {{ formatTime(schedule.endTime) }}
              </div>
            </td>
            <td class="whitespace-nowrap px-6 py-4">
              <span
                class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium opacity-75"
                :class="getStatusClass(schedule.status)"
              >
                {{ getStatusLabel(schedule.status) }}
              </span>
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              {{ getUserName(schedule.creatorId) }}
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
              {{ schedule.archivedAt ? formatDateTime(schedule.archivedAt) : '-' }}
            </td>
            <td class="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
              <button
                @click="handleRestore(schedule)"
                class="text-blue-600 hover:text-blue-900"
              >
                恢复
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="schedules.length === 0 && !loading" class="py-12 text-center">
        <Archive class="mx-auto mb-3 h-12 w-12 text-gray-300" />
        <p class="text-gray-500">暂无归档日程</p>
      </div>

      <div v-if="loading" class="py-12 text-center">
        <p class="text-gray-500">加载中...</p>
      </div>
    </div>

    <div v-if="totalPages > 1" class="flex items-center justify-center space-x-2">
      <button
        @click="prevPage"
        :disabled="page <= 1"
        class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
      >
        上一页
      </button>
      <span class="text-sm text-gray-600">
        第 {{ page }} 页 / 共 {{ totalPages }} 页
      </span>
      <button
        @click="nextPage"
        :disabled="page >= totalPages"
        class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
      >
        下一页
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Archive } from 'lucide-vue-next'
import type { Schedule, ScheduleStatus } from '@/types'
import { api } from '@/api'
import { useStore } from '@/store'
import { formatDate, formatTime, formatDateTime } from '@/utils/date'

const store = useStore()

const filter = ref({
  startDate: '',
  endDate: '',
})

const schedules = ref<Schedule[]>([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))
const canManage = computed(() => store.hasPermission('schedule:edit'))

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

const getUserName = (userId: string) => {
  return store.getUserName(userId)
}

const loadArchiveSchedules = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = {
      page: page.value,
      pageSize: pageSize.value,
    }
    if (filter.value.startDate) params.startDate = filter.value.startDate
    if (filter.value.endDate) params.endDate = filter.value.endDate

    const res = await api.archive.listSchedules(params)
    if (res.success && res.data) {
      const data = res.data as any
      schedules.value = data.items || []
      total.value = data.total || 0
    }
  } finally {
    loading.value = false
  }
}

const prevPage = () => {
  if (page.value > 1) {
    page.value--
    loadArchiveSchedules()
  }
}

const nextPage = () => {
  if (page.value < totalPages.value) {
    page.value++
    loadArchiveSchedules()
  }
}

const handleRestore = async (schedule: Schedule) => {
  if (!confirm('确定要恢复这个日程吗？')) return

  const res = await api.archive.restoreSchedule(schedule.id)
  if (res.success) {
    loadArchiveSchedules()
    store.loadSchedules()
  } else {
    alert(res.error || '恢复失败')
  }
}

const runArchive = async () => {
  if (!confirm('确定要执行归档操作吗？这将归档30天前已结束的日程。')) return

  const res = await api.archive.runArchive()
  if (res.success) {
    const count = (res.data as any)?.archivedCount || 0
    alert(`已归档 ${count} 条日程`)
    loadArchiveSchedules()
  } else {
    alert(res.error || '归档失败')
  }
}

loadArchiveSchedules()
</script>
