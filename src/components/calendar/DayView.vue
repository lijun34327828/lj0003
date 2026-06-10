<template>
  <div class="flex h-full flex-col overflow-hidden">
    <div class="border-b border-gray-200 bg-gray-50 py-2 text-center">
      <div class="text-sm text-gray-500">{{ weekdayLabel }}</div>
      <div
        class="text-2xl font-bold"
        :class="{
          'text-blue-600': isToday(date),
          'text-gray-900': !isToday(date),
        }"
      >
        {{ date.getDate() }}
      </div>
    </div>

    <div class="flex flex-1 overflow-y-auto">
      <div class="w-16 flex-shrink-0 border-r border-gray-200">
        <div
          v-for="hour in hours"
          :key="hour"
          class="h-16 border-b border-gray-100 px-1 text-right text-xs text-gray-400"
        >
          {{ hour.toString().padStart(2, '0') }}:00
        </div>
      </div>

      <div
        class="relative flex-1"
        :class="{ 'bg-blue-50/30': isToday(date) }"
        @click="handleClick"
        @dragover.prevent
        @drop="handleDrop"
      >
        <div
          v-for="hour in hours"
          :key="hour"
          class="h-16 border-b border-gray-100"
        ></div>

        <div
          v-for="schedule in daySchedules"
          :key="schedule.id"
          draggable="true"
          @dragstart="handleDragStart($event, schedule)"
          @click.stop="$emit('click-schedule', schedule)"
          class="absolute left-2 right-2 cursor-pointer overflow-hidden rounded-lg px-3 py-2 text-white transition-opacity hover:opacity-90 hover:shadow-md"
          :style="getScheduleStyle(schedule)"
          :class="{
            'opacity-50 line-through': schedule.status === 'cancelled',
            'opacity-70': schedule.status === 'overdue',
          }"
        >
          <div class="font-medium">{{ schedule.title }}</div>
          <div class="mt-1 text-sm opacity-90">
            {{ formatTime(schedule.startTime) }} - {{ formatTime(schedule.endTime) }}
          </div>
          <div v-if="schedule.location" class="mt-1 text-xs opacity-80">
            📍 {{ schedule.location }}
          </div>
        </div>

        <div v-if="allDaySchedules.length > 0" class="border-b border-gray-200 bg-gray-50 p-2">
          <div class="mb-1 text-xs text-gray-500">全天日程</div>
          <div class="space-y-1">
            <div
              v-for="schedule in allDaySchedules"
              :key="schedule.id"
              @click.stop="$emit('click-schedule', schedule)"
              class="cursor-pointer rounded px-2 py-1 text-sm text-white"
              :style="{ backgroundColor: schedule.color || '#3b82f6' }"
            >
              {{ schedule.title }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Schedule } from '@/types'
import { isSameDay, formatTime } from '@/utils/date'

const props = defineProps<{
  date: Date
  schedules: Schedule[]
}>()

const emit = defineEmits<{
  (e: 'select', data: { startTime: Date; endTime: Date }): void
  (e: 'click-schedule', schedule: Schedule): void
  (e: 'drag-end', data: { schedule: Schedule; startTime: Date; endTime: Date }): void
}>()

const hours = Array.from({ length: 24 }, (_, i) => i)

const isToday = (day: Date) => isSameDay(day, new Date())

const weekdayLabel = computed(() => {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return weekdays[props.date.getDay()]
})

const daySchedules = computed(() => {
  return props.schedules.filter(s => isSameDay(s.startTime, props.date) && !s.isAllDay)
})

const allDaySchedules = computed(() => {
  return props.schedules.filter(s => {
    if (!s.isAllDay) return false
    const start = new Date(s.startTime)
    const end = new Date(s.endTime)
    return props.date >= startOfDay(start) && props.date <= endOfDay(end)
  })
})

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

const getScheduleStyle = (schedule: Schedule) => {
  const start = new Date(schedule.startTime)
  const end = new Date(schedule.endTime)

  const startMinutes = start.getHours() * 60 + start.getMinutes()
  const endMinutes = end.getHours() * 60 + end.getMinutes()
  const duration = endMinutes - startMinutes

  const top = (startMinutes / 60) * 64
  const height = Math.max((duration / 60) * 64, 32)

  return {
    top: `${top}px`,
    height: `${height}px`,
    backgroundColor: schedule.color || '#3b82f6',
  }
}

const handleClick = (event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const y = event.clientY - rect.top
  const hour = Math.floor(y / 64)
  const minute = Math.floor((y % 64) / 16) * 15

  const startTime = new Date(props.date)
  startTime.setHours(hour, minute, 0, 0)
  const endTime = new Date(startTime)
  endTime.setHours(hour + 1, minute, 0, 0)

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

const handleDrop = (e: DragEvent) => {
  if (!draggedSchedule) return

  const target = e.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const y = e.clientY - rect.top
  const hour = Math.floor(y / 64)
  const minute = Math.floor((y % 64) / 16) * 15

  const oldStart = new Date(draggedSchedule.startTime)
  const oldEnd = new Date(draggedSchedule.endTime)
  const duration = oldEnd.getTime() - oldStart.getTime()

  const newStart = new Date(props.date)
  newStart.setHours(hour, minute, 0, 0)
  const newEnd = new Date(newStart.getTime() + duration)

  emit('drag-end', {
    schedule: draggedSchedule,
    startTime: newStart,
    endTime: newEnd,
  })

  draggedSchedule = null
}
</script>
