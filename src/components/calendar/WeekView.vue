<template>
  <div class="flex h-full flex-col overflow-hidden">
    <div class="grid grid-cols-8 border-b border-gray-200 bg-gray-50">
      <div class="w-16 border-r border-gray-200"></div>
      <div
        v-for="day in weekDays"
        :key="day.date.toISOString()"
        class="py-2 text-center"
        :class="{ 'bg-blue-50/50': isToday(day.date) }"
      >
        <div class="text-xs text-gray-500">{{ day.weekday }}</div>
        <div
          class="mt-0.5 text-lg font-semibold"
          :class="{
            'text-blue-600': isToday(day.date),
            'text-gray-900': !isToday(day.date),
          }"
        >
          {{ day.date.getDate() }}
        </div>
      </div>
    </div>

    <div class="flex flex-1 overflow-y-auto">
      <div class="w-16 flex-shrink-0 border-r border-gray-200">
        <div
          v-for="hour in hours"
          :key="hour"
          class="h-12 border-b border-gray-100 px-1 text-right text-xs text-gray-400"
        >
          {{ hour.toString().padStart(2, '0') }}:00
        </div>
      </div>

      <div class="relative flex-1 grid grid-cols-7">
        <div
          v-for="day in weekDays"
          :key="day.date.toISOString()"
          class="relative border-r border-gray-100"
          :class="{ 'bg-blue-50/30': isToday(day.date) }"
          @click="handleDayClick(day.date, $event)"
          @dragover.prevent
          @drop="handleDrop($event, day.date)"
        >
          <div
            v-for="hour in hours"
            :key="hour"
            class="h-12 border-b border-gray-100"
          ></div>

          <div
            v-for="schedule in getDaySchedules(day.date)"
            :key="schedule.id"
            draggable="true"
            @dragstart="handleDragStart($event, schedule)"
            @click.stop="$emit('click-schedule', schedule)"
            class="absolute left-1 right-1 cursor-pointer overflow-hidden rounded px-2 py-1 text-xs text-white transition-opacity hover:opacity-90"
            :style="getScheduleStyle(schedule)"
            :class="{
              'opacity-50 line-through': schedule.status === 'cancelled',
              'opacity-70': schedule.status === 'overdue',
            }"
          >
            <div class="font-medium">{{ schedule.title }}</div>
            <div class="opacity-80">
              {{ formatTime(schedule.startTime) }} - {{ formatTime(schedule.endTime) }}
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
import { getWeekDays, isSameDay, formatTime } from '@/utils/date'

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

const weekDays = computed(() => {
  const days = getWeekDays(props.date, 1)
  const weekdayNames = ['一', '二', '三', '四', '五', '六', '日']
  return days.map((d, i) => ({
    date: d,
    weekday: '周' + weekdayNames[i],
  }))
})

const isToday = (day: Date) => isSameDay(day, new Date())

const getDaySchedules = (day: Date) => {
  return props.schedules.filter(s => isSameDay(s.startTime, day) && !s.isAllDay)
}

const getScheduleStyle = (schedule: Schedule) => {
  const start = new Date(schedule.startTime)
  const end = new Date(schedule.endTime)

  const startMinutes = start.getHours() * 60 + start.getMinutes()
  const endMinutes = end.getHours() * 60 + end.getMinutes()
  const duration = endMinutes - startMinutes

  const top = (startMinutes / 60) * 48
  const height = Math.max((duration / 60) * 48, 20)

  return {
    top: `${top}px`,
    height: `${height}px`,
    backgroundColor: schedule.color || '#3b82f6',
  }
}

const handleDayClick = (day: Date, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const y = event.clientY - rect.top
  const hour = Math.floor(y / 48)

  const startTime = new Date(day)
  startTime.setHours(hour, 0, 0, 0)
  const endTime = new Date(startTime)
  endTime.setHours(hour + 1, 0, 0, 0)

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

  const target = e.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const y = e.clientY - rect.top
  const hour = Math.floor(y / 48)
  const minute = Math.floor((y % 48) / 12) * 15

  const oldStart = new Date(draggedSchedule.startTime)
  const oldEnd = new Date(draggedSchedule.endTime)
  const duration = oldEnd.getTime() - oldStart.getTime()

  const newStart = new Date(day)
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
