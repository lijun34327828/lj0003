<template>
  <div class="flex h-full flex-col">
    <div class="mb-4 flex items-center justify-between">
      <div class="flex items-center space-x-2">
        <button
          @click="$emit('prev')"
          class="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
        >
          <ChevronLeft class="h-5 w-5" />
        </button>
        <button
          @click="$emit('today')"
          class="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          今天
        </button>
        <button
          @click="$emit('next')"
          class="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
        >
          <ChevronRight class="h-5 w-5" />
        </button>
        <h2 class="ml-2 text-lg font-semibold text-gray-900">{{ title }}</h2>
      </div>

      <div class="flex items-center space-x-1 rounded-lg border border-gray-300 bg-gray-50 p-1">
        <button
          v-for="view in views"
          :key="view.value"
          @click="$emit('change-view', view.value)"
          class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
          :class="{
            'bg-white text-blue-600 shadow-sm': currentView === view.value,
            'text-gray-600 hover:text-gray-900': currentView !== view.value,
          }"
        >
          {{ view.label }}
        </button>
      </div>

      <button
        @click="$emit('create')"
        v-if="canCreate"
        class="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        <Plus class="mr-2 h-4 w-4" />
        新建日程
      </button>
    </div>

    <div class="flex-1 overflow-hidden rounded-lg border border-gray-200 bg-white">
      <MonthView
        v-if="currentView === 'month'"
        :date="date"
        :schedules="schedules"
        @select="handleSelect"
        @click-schedule="$emit('click-schedule', $event)"
        @drag-end="handleDragEnd"
      />
      <WeekView
        v-else-if="currentView === 'week'"
        :date="date"
        :schedules="schedules"
        @select="handleSelect"
        @click-schedule="$emit('click-schedule', $event)"
        @drag-end="handleDragEnd"
      />
      <DayView
        v-else-if="currentView === 'day'"
        :date="date"
        :schedules="schedules"
        @select="handleSelect"
        @click-schedule="$emit('click-schedule', $event)"
        @drag-end="handleDragEnd"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-vue-next'
import type { Schedule, CalendarView } from '@/types'
import { useStore } from '@/store'
import MonthView from './MonthView.vue'
import WeekView from './WeekView.vue'
import DayView from './DayView.vue'

const props = defineProps<{
  date: Date
  currentView: CalendarView
  schedules: Schedule[]
}>()

const emit = defineEmits<{
  (e: 'prev'): void
  (e: 'next'): void
  (e: 'today'): void
  (e: 'change-view', view: CalendarView): void
  (e: 'create', data: { startTime: Date; endTime: Date }): void
  (e: 'click-schedule', schedule: Schedule): void
  (e: 'drag-end', data: { schedule: Schedule; startTime: Date; endTime: Date }): void
}>()

const store = useStore()

const views = [
  { value: 'month' as const, label: '月' },
  { value: 'week' as const, label: '周' },
  { value: 'day' as const, label: '日' },
]

const canCreate = computed(() => store.hasPermission('schedule:create'))

const title = computed(() => {
  const d = props.date
  if (props.currentView === 'month') {
    return `${d.getFullYear()}年${d.getMonth() + 1}月`
  } else if (props.currentView === 'week') {
    const start = new Date(d)
    start.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return `${start.getFullYear()}年${start.getMonth() + 1}月${start.getDate()}日 - ${end.getMonth() + 1}月${end.getDate()}日`
  } else {
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
  }
})

const handleSelect = ({ startTime, endTime }: { startTime: Date; endTime: Date }) => {
  emit('create', { startTime, endTime })
}

const handleDragEnd = (data: { schedule: Schedule; startTime: Date; endTime: Date }) => {
  emit('drag-end', data)
}
</script>
