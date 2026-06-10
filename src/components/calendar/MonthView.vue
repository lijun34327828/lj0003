<template>
  <div class="flex h-full flex-col">
    <div class="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
      <div
        v-for="day in weekDays"
        :key="day"
        class="py-2 text-center text-sm font-medium text-gray-500"
      >
        {{ day }}
      </div>
    </div>

    <div class="grid flex-1 grid-cols-7 grid-rows-6">
      <div
        v-for="(day, index) in monthDays"
        :key="index"
        class="group relative border-r border-b border-gray-100 p-1 transition-colors hover:bg-gray-50"
        :class="{
          'bg-gray-50': !isCurrentMonth(day),
          'bg-blue-50/50': isToday(day),
        }"
        @click="handleDayClick(day)"
        @dragover.prevent
        @drop="handleDrop($event, day)"
      >
        <div
          class="mb-1 flex items-center justify-between"
          :class="{
            'text-gray-400': !isCurrentMonth(day),
            'text-gray-900': isCurrentMonth(day),
          }"
        >
          <span
            class="flex h-6 w-6 items-center justify-center text-sm"
            :class="{
              'rounded-full bg-blue-600 text-white': isToday(day),
            }"
          >
            {{ day.getDate() }}
          </span>
        </div>

        <div class="space-y-1">
          <div
            v-for="schedule in getDaySchedules(day).slice(0, 3)"
            :key="schedule.id"
            draggable="true"
            @dragstart="handleDragStart($event, schedule)"
            @click.stop="$emit('click-schedule', schedule)"
            class="cursor-pointer truncate rounded px-1.5 py-0.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
            :style="{ backgroundColor: schedule.color || '#3b82f6' }"
            :class="{
              'opacity-50 line-through': schedule.status === 'cancelled',
              'opacity-70': schedule.status === 'overdue',
            }"
          >
            <span v-if="!schedule.isAllDay" class="mr-1">
              {{ formatTime(schedule.startTime) }}
            </span>
            {{ schedule.title }}
          </div>
          <div
            v-if="getDaySchedules(day).length > 3"
            class="px-1.5 text-xs text-gray-500"
          >
            +{{ getDaySchedules(day).length - 3 }} 更多
          </div>
        </div>

        <button
          @click.stop="$emit('select', { startTime: day, endTime: addHours(day, 1) })"
          class="absolute right-1 top-1 hidden rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600 group-hover:block"
        >
          <Plus class="h-4 w-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from 'lucide-vue-next'
import type { Schedule } from '@/types'
import { getMonthDays, isSameDay, formatTime, addHours } from '@/utils/date'

const props = defineProps<{
  date: Date
  schedules: Schedule[]
}>()

const emit = defineEmits<{
  (e: 'select', data: { startTime: Date; endTime: Date }): void
  (e: 'click-schedule', schedule: Schedule): void
  (e: 'drag-end', data: { schedule: Schedule; startTime: Date; endTime: Date }): void
}>()

const weekDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

const monthDays = computed(() => getMonthDays(props.date))

const isCurrentMonth = (day: Date) => {
  return day.getMonth() === props.date.getMonth() && day.getFullYear() === props.date.getFullYear()
}

const isToday = (day: Date) => isSameDay(day, new Date())

const getDaySchedules = (day: Date) => {
  return props.schedules.filter(s => {
    if (s.isAllDay) {
      const start = new Date(s.startTime)
      const end = new Date(s.endTime)
      return day >= startOfDay(start) && day <= endOfDay(end)
    }
    return isSameDay(s.startTime, day)
  })
}

const startOfDay = (date: Date) => {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

const endOfDay = (date: Date) => {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d
}

const handleDayClick = (day: Date) => {
  const startTime = new Date(day)
  startTime.setHours(9, 0, 0, 0)
  const endTime = new Date(day)
  endTime.setHours(10, 0, 0, 0)
  emit('select', { startTime, endTime })
}

let draggedSchedule: Schedule | null = null

const handleDragStart = (e: DragEvent, schedule: Schedule) => {
  draggedSchedule = schedule
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', schedule.id)
  }
}

const handleDrop = (e: DragEvent, day: Date) => {
  if (!draggedSchedule) return

  const oldStart = new Date(draggedSchedule.startTime)
  const oldEnd = new Date(draggedSchedule.endTime)
  const duration = oldEnd.getTime() - oldStart.getTime()

  const newStart = new Date(day)
  newStart.setHours(oldStart.getHours(), oldStart.getMinutes(), 0, 0)
  const newEnd = new Date(newStart.getTime() + duration)

  emit('drag-end', {
    schedule: draggedSchedule,
    startTime: newStart,
    endTime: newEnd,
  })

  draggedSchedule = null
}
</script>
