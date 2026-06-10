<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div class="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl">
      <div class="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <h2 class="text-lg font-semibold text-gray-900">
          {{ isEdit ? '编辑日程' : '新建日程' }}
        </h2>
        <button
          @click="$emit('close')"
          class="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="max-h-[70vh] overflow-y-auto px-6 py-4">
        <div v-if="conflicts.length > 0" class="mb-4 rounded-lg border border-red-200 bg-red-50 p-4">
          <div class="mb-2 flex items-center text-red-700">
            <AlertTriangle class="mr-2 h-5 w-5" />
            <span class="font-medium">检测到以下冲突</span>
          </div>
          <ul class="space-y-2 text-sm text-red-600">
            <li v-for="(conflict, index) in conflicts" :key="index" class="flex items-start">
              <span class="mr-2 mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-400"></span>
              <div>
                <span class="font-medium">{{ conflict.conflictWithName }}</span>
                <span class="mx-1 text-red-400">-</span>
                <span>{{ conflict.scheduleTitle }}</span>
                <div class="text-xs text-red-500">
                  {{ formatConflictTime(conflict) }}
                </div>
              </div>
            </li>
          </ul>
        </div>

        <div class="space-y-4">
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">
              日程标题 <span class="text-red-500">*</span>
            </label>
            <input
              v-model="form.title"
              type="text"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="请输入日程标题"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1 block text-sm font-medium text-gray-700">开始时间</label>
              <input
                v-model="startDateTime"
                type="datetime-local"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                @change="handleTimeChange"
              />
            </div>
            <div>
              <label class="mb-1 block text-sm font-medium text-gray-700">结束时间</label>
              <input
                v-model="endDateTime"
                type="datetime-local"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                @change="handleTimeChange"
              />
            </div>
          </div>

          <div class="flex items-center">
            <input
              v-model="form.isAllDay"
              type="checkbox"
              id="allDay"
              class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label for="allDay" class="ml-2 text-sm text-gray-700">全天日程</label>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">会议室</label>
            <select
              v-model="form.roomId"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">不选择会议室</option>
              <option v-for="room in rooms" :key="room.id" :value="room.id">
                {{ room.name }} ({{ room.capacity }}人)
              </option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">设备</label>
            <div class="flex flex-wrap gap-2">
              <label
                v-for="device in devices"
                :key="device.id"
                class="flex items-center rounded-lg border border-gray-300 px-3 py-1.5 text-sm cursor-pointer"
                :class="{ 'border-blue-500 bg-blue-50': form.deviceIds.includes(device.id) }"
              >
                <input
                  type="checkbox"
                  :value="device.id"
                  v-model="form.deviceIds"
                  class="sr-only"
                />
                {{ device.name }}
              </label>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">参与者</label>
            <div class="flex flex-wrap gap-2">
              <label
                v-for="user in users"
                :key="user.id"
                class="flex items-center rounded-lg border border-gray-300 px-3 py-1.5 text-sm cursor-pointer"
                :class="{ 'border-blue-500 bg-blue-50': form.participants.includes(user.id) }"
              >
                <input
                  type="checkbox"
                  :value="user.id"
                  v-model="form.participants"
                  class="sr-only"
                />
                {{ user.name }}
              </label>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">
              重复规则
            </label>
            <select
              v-model="recurrenceType"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="none">不重复</option>
              <option value="daily">每天</option>
              <option value="weekly">每周</option>
              <option value="monthly">每月</option>
              <option value="yearly">每年</option>
            </select>

            <div v-if="recurrenceType !== 'none'" class="mt-3 space-y-3 rounded-lg bg-gray-50 p-3">
              <div class="flex items-center">
                <span class="w-20 text-sm text-gray-600">间隔</span>
                <input
                  v-model.number="recurrenceInterval"
                  type="number"
                  min="1"
                  max="365"
                  class="w-20 rounded border border-gray-300 px-2 py-1 text-sm"
                />
                <span class="ml-2 text-sm text-gray-600">
                  {{ recurrenceUnitLabel }}
                </span>
              </div>

              <div v-if="recurrenceType === 'weekly'" class="flex items-center">
                <span class="w-20 text-sm text-gray-600">星期</span>
                <div class="flex flex-wrap gap-1">
                  <label
                    v-for="day in weekdays"
                    :key="day.value"
                    class="flex h-7 w-7 items-center justify-center rounded text-xs cursor-pointer"
                    :class="{
                      'bg-blue-500 text-white': recurrenceWeekdays.includes(day.value),
                      'bg-gray-200 text-gray-600': !recurrenceWeekdays.includes(day.value),
                    }"
                  >
                    <input
                      type="checkbox"
                      :value="day.value"
                      v-model="recurrenceWeekdays"
                      class="sr-only"
                    />
                    {{ day.label }}
                  </label>
                </div>
              </div>

              <div class="flex items-center">
                <span class="w-20 text-sm text-gray-600">结束</span>
                <select
                  v-model="recurrenceEndType"
                  class="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                >
                  <option value="count">按次数</option>
                  <option value="date">按日期</option>
                  <option value="never">永不结束</option>
                </select>
              </div>

              <div v-if="recurrenceEndType === 'count'" class="flex items-center">
                <span class="w-20 text-sm text-gray-600">次数</span>
                <input
                  v-model.number="recurrenceCount"
                  type="number"
                  min="1"
                  max="365"
                  class="w-20 rounded border border-gray-300 px-2 py-1 text-sm"
                />
                <span class="ml-2 text-sm text-gray-600">次</span>
              </div>

              <div v-if="recurrenceEndType === 'date'" class="flex items-center">
                <span class="w-20 text-sm text-gray-600">截止日期</span>
                <input
                  v-model="recurrenceEndDate"
                  type="date"
                  class="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">颜色标记</label>
            <div class="flex space-x-2">
              <button
                v-for="color in colors"
                :key="color.value"
                @click="form.color = color.value"
                class="h-8 w-8 rounded-full border-2 transition-transform hover:scale-110"
                :class="{
                  'border-gray-900 scale-110': form.color === color.value,
                  'border-transparent': form.color !== color.value,
                }"
                :style="{ backgroundColor: color.value }"
              ></button>
            </div>
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">地点</label>
            <input
              v-model="form.location"
              type="text"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="请输入地点"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700">描述</label>
            <textarea
              v-model="form.description"
              rows="3"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="请输入日程描述"
            ></textarea>
          </div>

          <div v-if="isEdit && schedule?.recurrenceGroupId" class="rounded-lg border border-blue-200 bg-blue-50 p-3">
            <label class="mb-2 block text-sm font-medium text-blue-900">这是一个重复日程，您要修改？</label>
            <div class="space-y-2">
              <label class="flex items-center">
                <input
                  type="radio"
                  value="single"
                  v-model="form.updateMode"
                  class="h-4 w-4 text-blue-600"
                />
                <span class="ml-2 text-sm text-blue-800">仅修改此日程</span>
              </label>
              <label class="flex items-center">
                <input
                  type="radio"
                  value="future"
                  v-model="form.updateMode"
                  class="h-4 w-4 text-blue-600"
                />
                <span class="ml-2 text-sm text-blue-800">修改此日程及后续所有</span>
              </label>
              <label class="flex items-center">
                <input
                  type="radio"
                  value="all"
                  v-model="form.updateMode"
                  class="h-4 w-4 text-blue-600"
                />
                <span class="ml-2 text-sm text-blue-800">修改整个系列</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <div class="flex justify-end space-x-3 border-t border-gray-200 px-6 py-4">
        <button
          @click="$emit('close')"
          class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          取消
        </button>
        <button
          @click="handleSubmit"
          :disabled="isSubmitting || conflicts.length > 0"
          class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span v-if="isSubmitting">保存中...</span>
          <span v-else>{{ isEdit ? '保存' : '创建' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { X, AlertTriangle } from 'lucide-vue-next'
import type { Schedule, ConflictInfo, RecurrenceRule } from '@/types'
import { useStore } from '@/store'
import { api } from '@/api'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  visible: boolean
  schedule?: Schedule | null
  defaultStartTime?: Date
  defaultEndTime?: Date
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved', schedule: Schedule): void
}>()

const store = useStore()
const isSubmitting = ref(false)
const conflicts = ref<ConflictInfo[]>([])

const isEdit = computed(() => !!props.schedule)

const users = computed(() => store.users.value)
const rooms = computed(() => store.activeRooms.value)
const devices = computed(() => store.activeDevices.value)

const colors = [
  { value: '#3b82f6', label: '蓝色' },
  { value: '#10b981', label: '绿色' },
  { value: '#f59e0b', label: '橙色' },
  { value: '#ef4444', label: '红色' },
  { value: '#8b5cf6', label: '紫色' },
  { value: '#ec4899', label: '粉色' },
  { value: '#06b6d4', label: '青色' },
]

const weekdays = [
  { value: 1, label: '一' },
  { value: 2, label: '二' },
  { value: 3, label: '三' },
  { value: 4, label: '四' },
  { value: 5, label: '五' },
  { value: 6, label: '六' },
  { value: 7, label: '日' },
]

const form = ref<any>({
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  isAllDay: false,
  participants: [],
  roomId: '',
  deviceIds: [],
  location: '',
  color: '#3b82f6',
  status: 'confirmed',
  updateMode: 'single',
  deleteMode: 'single',
})

const recurrenceType = ref<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>('none')
const recurrenceInterval = ref(1)
const recurrenceWeekdays = ref<number[]>([])
const recurrenceEndType = ref<'count' | 'date' | 'never'>('count')
const recurrenceCount = ref(10)
const recurrenceEndDate = ref('')

const startDateTime = computed({
  get: () => form.value.startTime ? formatForInput(form.value.startTime) : '',
  set: (val: string) => {
    if (val) {
      form.value.startTime = new Date(val).toISOString()
    }
  },
})

const endDateTime = computed({
  get: () => form.value.endTime ? formatForInput(form.value.endTime) : '',
  set: (val: string) => {
    if (val) {
      form.value.endTime = new Date(val).toISOString()
    }
  },
})

const recurrenceUnitLabel = computed(() => {
  const map: Record<string, string> = {
    daily: '天',
    weekly: '周',
    monthly: '月',
    yearly: '年',
  }
  return map[recurrenceType.value] || ''
})

function formatForInput(dateStr: string): string {
  const d = new Date(dateStr)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

function formatConflictTime(conflict: ConflictInfo): string {
  return `${formatDateTime(conflict.startTime)} - ${formatDateTime(conflict.endTime)}`
}

function handleTimeChange() {
  checkConflicts()
}

async function checkConflicts() {
  if (!form.value.startTime || !form.value.endTime) {
    conflicts.value = []
    return
  }

  const scheduleData = {
    ...form.value,
    participants: form.value.participants.length > 0 ? form.value.participants : [store.currentUser?.id],
  }

  const res = await api.schedules.checkConflicts(scheduleData, props.schedule?.id)
  if (res.success && res.data) {
    conflicts.value = (res.data as any).conflicts || []
  }
}

watch(
  () => [form.value.roomId, form.value.deviceIds, form.value.participants],
  () => {
    checkConflicts()
  },
  { deep: true },
)

watch(
  () => props.visible,
  (val) => {
    if (val) {
      initForm()
    }
  },
  { immediate: true },
)

function initForm() {
  if (props.schedule) {
    form.value = {
      title: props.schedule.title,
      description: props.schedule.description || '',
      startTime: props.schedule.startTime,
      endTime: props.schedule.endTime,
      isAllDay: props.schedule.isAllDay,
      participants: [...props.schedule.participants],
      roomId: props.schedule.roomId || '',
      deviceIds: [...props.schedule.deviceIds],
      location: props.schedule.location || '',
      color: props.schedule.color || '#3b82f6',
      status: props.schedule.status,
      updateMode: 'single',
    }

    if (props.schedule.recurrenceRule) {
      const rule = props.schedule.recurrenceRule
      recurrenceType.value = rule.type
      recurrenceInterval.value = rule.interval || 1
      recurrenceWeekdays.value = rule.weekdays || []
      if (rule.count) {
        recurrenceEndType.value = 'count'
        recurrenceCount.value = rule.count
      } else if (rule.endDate) {
        recurrenceEndType.value = 'date'
        recurrenceEndDate.value = rule.endDate
      } else {
        recurrenceEndType.value = 'never'
      }
    } else {
      recurrenceType.value = 'none'
    }
  } else {
    const now = new Date()
    const start = props.defaultStartTime || now
    const end = props.defaultEndTime || new Date(now.getTime() + 60 * 60 * 1000)

    form.value = {
      title: '',
      description: '',
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      isAllDay: false,
      participants: [store.currentUser?.id || ''],
      roomId: '',
      deviceIds: [],
      location: '',
      color: '#3b82f6',
      status: 'confirmed',
      updateMode: 'single',
    }
    recurrenceType.value = 'none'
    recurrenceInterval.value = 1
    recurrenceWeekdays.value = []
    recurrenceEndType.value = 'count'
    recurrenceCount.value = 10
    recurrenceEndDate.value = ''
  }

  conflicts.value = []
}

function buildRecurrenceRule(): RecurrenceRule | undefined {
  if (recurrenceType.value === 'none') return undefined

  const rule: RecurrenceRule = {
    type: recurrenceType.value,
    interval: recurrenceInterval.value,
  }

  if (recurrenceType.value === 'weekly' && recurrenceWeekdays.value.length > 0) {
    rule.weekdays = [...recurrenceWeekdays.value]
  }

  if (recurrenceEndType.value === 'count') {
    rule.count = recurrenceCount.value
  } else if (recurrenceEndType.value === 'date' && recurrenceEndDate.value) {
    rule.endDate = recurrenceEndDate.value
  }

  return rule
}

async function handleSubmit() {
  if (!form.value.title) {
    alert('请输入日程标题')
    return
  }

  if (!form.value.startTime || !form.value.endTime) {
    alert('请选择开始和结束时间')
    return
  }

  if (new Date(form.value.startTime) >= new Date(form.value.endTime)) {
    alert('结束时间必须晚于开始时间')
    return
  }

  if (conflicts.value.length > 0) {
    return
  }

  isSubmitting.value = true

  try {
    const submitData = {
      ...form.value,
      recurrenceRule: buildRecurrenceRule(),
    }

    let res
    if (isEdit.value && props.schedule) {
      res = await api.schedules.update(props.schedule.id, submitData)
    } else {
      res = await api.schedules.create(submitData)
    }

    if (res.success) {
      emit('saved', res.data as Schedule)
      emit('close')
    } else {
      if (res.error && (res as any).data?.conflicts) {
        conflicts.value = (res as any).data.conflicts
      } else {
        alert(res.error || '保存失败')
      }
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>
