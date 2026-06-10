<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-gray-900">团队成员</h1>
      <div class="flex items-center space-x-2">
        <select
          v-model="selectedTeam"
          class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option v-for="team in teams" :key="team.id" :value="team.id">
            {{ team.name }}
          </option>
        </select>
      </div>
    </div>

    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="user in members"
        :key="user.id"
        class="flex items-center rounded-xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
      >
        <div class="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-600">
          <User class="h-7 w-7 text-white" />
        </div>
        <div class="ml-4 flex-1">
          <h3 class="font-semibold text-gray-900">{{ user.name }}</h3>
          <p class="text-sm text-gray-500">{{ user.email }}</p>
          <span
            class="mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
            :class="getRoleClass(user.role)"
          >
            {{ getRoleLabel(user.role) }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="members.length === 0" class="rounded-lg bg-white py-12 text-center shadow-sm">
      <Users class="mx-auto mb-3 h-12 w-12 text-gray-300" />
      <p class="text-gray-500">暂无团队成员</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { User, Users } from 'lucide-vue-next'
import type { User as UserType, Team } from '@/types'
import { useStore } from '@/store'
import { api } from '@/api'

const store = useStore()

const teams = ref<Team[]>([])
const selectedTeam = ref('')
const members = ref<UserType[]>([])

const getRoleLabel = (role: string) => {
  const map: Record<string, string> = {
    admin: '系统管理员',
    team_lead: '团队主管',
    member: '普通成员',
    guest: '访客',
  }
  return map[role] || role
}

const getRoleClass = (role: string) => {
  const map: Record<string, string> = {
    admin: 'bg-purple-100 text-purple-800',
    team_lead: 'bg-blue-100 text-blue-800',
    member: 'bg-green-100 text-green-800',
    guest: 'bg-gray-100 text-gray-800',
  }
  return map[role] || 'bg-gray-100 text-gray-800'
}

const loadTeams = async () => {
  const res = await api.teams.list()
  if (res.success && res.data) {
    teams.value = res.data as Team[]
    if (teams.value.length > 0 && !selectedTeam.value) {
      selectedTeam.value = store.currentUser?.teamId || teams.value[0].id
    }
  }
}

const loadMembers = async () => {
  if (!selectedTeam.value) return
  const res = await api.teams.getMembers(selectedTeam.value)
  if (res.success && res.data) {
    members.value = res.data as UserType[]
  }
}

onMounted(async () => {
  await store.loadUsers()
  await loadTeams()
  if (selectedTeam.value) {
    await loadMembers()
  }
})
</script>
