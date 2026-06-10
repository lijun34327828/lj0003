<template>
  <div class="h-full flex flex-col">
    <CalendarView
      :date="selectedDate"
      :current-view="calendarView"
      :schedules="schedules"
      @prev="handlePrev"
      @next="handleNext"
      @today="handleToday"
      @change-view="handleChangeView"
      @create="handleCreate"
      @click-schedule="handleClickSchedule"
      @drag-end="handleDragEnd"
    />

    <ScheduleForm
      v-if="showForm"
      :visible="showForm"
      :schedule="editingSchedule"
      :default-start-time="formDefaultStart"
      :default-end-time="formDefaultEnd"
      @close="showForm = false"
      @saved="handleSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useStore } from '@/store'
import { api } from '@/api'
import CalendarView from '@/components/calendar/CalendarView.vue'
import ScheduleForm from '@/components/schedule/ScheduleForm.vue'
import type { Schedule, CalendarView as CalendarViewType } from '@/types'
import { addDays, addWeeks, addMonths } from '@/utils/date'

const store = useStore()

const selectedDate = ref(new Date())
const calendarView = ref<CalendarViewType>('month')
const showForm = ref(false)
const editingSchedule = ref<Schedule | null>(null)
const formDefaultStart = ref<Date>(new Date())
const formDefaultEnd = ref<Date>(new Date())

const schedules = computed(() => store.schedules.value)

const handlePrev = () => {
  const d = new Date(selectedDate.value)
  if (calendarView.value === 'month') {
    selectedDate.value = addMonths(d, -1)
  } else if (calendarView.value === 'week') {
    selectedDate.value = addWeeks(d, -1)
  } else {
    selectedDate.value = addDays(d, -1)
  }
  loadSchedules()
}

const handleNext = () => {
  const d = new Date(selectedDate.value)
  if (calendarView.value === 'month') {
    selectedDate.value = addMonths(d, 1)
  } else if (calendarView.value === 'week') {
    selectedDate.value = addWeeks(d, 1)
  } else {
    selectedDate.value = addDays(d, 1)
  }
  loadSchedules()
}

const handleToday = () => {
  selectedDate.value = new Date()
  loadSchedules()
}

const handleChangeView = (view: CalendarViewType) => {
  calendarView.value = view
  loadSchedules()
}

const handleCreate = ({ startTime, endTime }: { startTime: Date; endTime: Date }) => {
  editingSchedule.value = null
  formDefaultStart.value = startTime
  formDefaultEnd.value = endTime
  showForm.value = true
}

const handleClickSchedule = (schedule: Schedule) => {
  editingSchedule.value = schedule
  showForm.value = true
}

const handleDragEnd = async ({ schedule, startTime, endTime }: { schedule: Schedule; startTime: Date; endTime: Date }) => {
  const tempSchedule = {
    ...schedule,
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
  }

  const conflictRes = await api.schedules.checkConflicts(tempSchedule, schedule.id)
  if (conflictRes.success && conflictRes.data && (conflictRes.data as any).hasConflict) {
    alert('移动后存在时间冲突，请调整时间')
    return
  }

  const updateData: any = {
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    updateMode: 'single',
  }

  if (schedule.recurrenceGroupId) {
    updateData.updateMode = 'single'
  }

  const res = await api.schedules.update(schedule.id, updateData)
  if (res.success) {
    store.loadSchedules()
  } else {
    alert(res.error || '更新失败')
  }
}

const handleSaved = () => {
  store.loadSchedules()
}

const loadSchedules = () => {
  const d = selectedDate.value
  let start, end

  if (calendarView.value === 'month') {
    start = new Date(d.getFullYear(), d.getMonth(), 1)
    end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
  } else if (calendarView.value === 'week') {
    const day = d.getDay() || 7
    start = new Date(d)
    start.setDate(d.getDate() - (day - 1))
    start.setHours(0, 0, 0, 0)
    end = new Date(start)
    end.setDate(start.getDate() + 6)
    end.setHours(23, 59, 59, 999)
  } else {
    start = new Date(d)
    start.setHours(0, 0, 0, 0)
    end = new Date(d)
    end.setHours(23, 59, 59, 999)
  }

  store.loadSchedules({
    startDate: start.toISOString(),
    endDate: end.toISOString(),
  })
}
</script>
