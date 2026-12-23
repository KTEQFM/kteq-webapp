<script setup lang="ts">
import { ref } from 'vue'
import ShowBackdrop from '@/components/schedule/ShowBackdrop.vue'
import { useContentStore } from '@/stores/content'
import { dealShowPhotos } from '@/utils/showPhotos'
import { stationNow, zoneNote } from '@/utils/stationTime'

const content = useContentStore()

const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const
const dayLabels: Record<string, string> = {
  sunday: 'Sun', monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed',
  thursday: 'Thu', friday: 'Fri', saturday: 'Sat'
}
const dayLabelsFull: Record<string, string> = {
  sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
  thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday'
}

// Mobile: show one day at a time
const today = stationNow().day
const selectedDay = ref(days[today])

// Picked once when the page opens, so the photos hold still
const photos = dealShowPhotos(
  days.flatMap((day, col) =>
    content.getScheduleForDay(day).map((slot, row) => ({ id: slot.id, slug: slot.showSlug, col, row }))
  )
)

function getShowName(slug: string): string {
  return content.showBySlug[slug]?.name || slug
}

function isNow(day: string, startTime: string, endTime: string): boolean {
  const now = stationNow()
  if (day !== days[now.day]) return false
  const { time } = now
  if (endTime === '00:00') return time >= startTime
  return time >= startTime && time < endTime
}

function formatTime(t: string): string {
  if (t === '00:00') return '12a'
  const [h, m] = t.split(':').map(Number)
  const suffix = h >= 12 ? 'p' : 'a'
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h
  return m === 0 ? `${hour}${suffix}` : `${hour}:${m.toString().padStart(2, '0')}${suffix}`
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-12">
    <h1 class="font-display text-3xl font-bold text-kteq-white sm:text-4xl">Schedule</h1>
    <p class="mt-2 text-kteq-muted">
      KTEQ programming runs 24/7. Live shows are highlighted below.<template v-if="zoneNote()"> All times are Mountain Time.</template>
    </p>

    <!-- Mobile: Day selector tabs -->
    <div role="tablist" aria-label="Select day" class="mt-8 flex gap-1 overflow-x-auto pb-2 md:hidden">
      <button
        v-for="day in days"
        :key="day"
        :id="`tab-${day}`"
        role="tab"
        :aria-selected="selectedDay === day"
        :aria-controls="`panel-${day}`"
        @click="selectedDay = day"
        class="flex-shrink-0 rounded-md px-3 py-2 font-display text-xs font-medium transition-colors"
        :class="selectedDay === day
          ? 'bg-kteq-yellow text-kteq-black'
          : 'bg-kteq-dark text-kteq-muted hover:text-kteq-light'"
      >
        {{ dayLabels[day] }}
      </button>
    </div>

    <!-- Mobile: Single day view -->
    <div
      :id="`panel-${selectedDay}`"
      role="tabpanel"
      :aria-labelledby="`tab-${selectedDay}`"
      class="mt-4 space-y-2 md:hidden"
    >
      <h2 class="font-display text-lg font-semibold text-kteq-white">{{ dayLabelsFull[selectedDay] }}</h2>
      <div
        v-for="slot in content.getScheduleForDay(selectedDay)"
        :key="slot.id"
        class="relative isolate flex min-h-24 flex-col justify-end overflow-hidden rounded-lg border bg-kteq-dark p-4 transition-colors"
        :class="isNow(selectedDay, slot.startTime, slot.endTime)
          ? 'border-kteq-yellow ring-1 ring-kteq-yellow'
          : 'border-kteq-gray/30'"
      >
        <ShowBackdrop :photo="photos[slot.id]" :color="content.showBySlug[slot.showSlug]?.blockColor">
          <div class="h-full bg-gradient-to-r from-black/80 via-black/60 to-black/10" />
        </ShowBackdrop>
        <div class="relative flex items-center gap-2">
          <span v-if="isNow(selectedDay, slot.startTime, slot.endTime)" class="on-air-dot" aria-hidden="true" />
          <span v-if="isNow(selectedDay, slot.startTime, slot.endTime)" class="sr-only">On air now — </span>
          <span class="font-mono text-xs text-kteq-light">
            {{ formatTime(slot.startTime) }}–{{ formatTime(slot.endTime) }}
          </span>
          <span v-if="slot.isAutomation" class="rounded bg-kteq-gray px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-kteq-muted">Auto</span>
        </div>
        <RouterLink
          :to="`/shows/${slot.showSlug}`"
          class="relative mt-1 block font-display text-base font-semibold text-kteq-white hover:text-kteq-yellow transition-colors"
        >
          {{ getShowName(slot.showSlug) }}
        </RouterLink>
        <p v-if="slot.notes" class="relative mt-1 text-xs text-kteq-light">{{ slot.notes }}</p>
      </div>
    </div>

    <!-- Desktop: Full grid -->
    <div class="mt-8 hidden overflow-x-auto md:block">
      <table class="w-full border-collapse" aria-label="Program schedule">
        <thead>
          <tr>
            <th
              v-for="day in days"
              :key="day"
              scope="col"
              class="border-b border-kteq-gray/30 px-3 py-3 text-left font-display text-xs font-semibold uppercase tracking-widest text-kteq-muted"
              :class="{ '!text-kteq-yellow': days[today] === day }"
            >
              {{ dayLabelsFull[day] }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              v-for="day in days"
              :key="day"
              class="border-b border-kteq-gray/20 align-top p-1"
            >
              <div
                v-for="slot in content.getScheduleForDay(day)"
                :key="slot.id"
                class="relative isolate mb-1.5 flex min-h-28 flex-col justify-end overflow-hidden rounded-md border bg-kteq-dark p-2.5 transition-colors"
                :class="isNow(day, slot.startTime, slot.endTime)
                  ? 'border-kteq-yellow ring-1 ring-kteq-yellow'
                  : 'border-kteq-gray/20 hover:border-kteq-muted/50'"
              >
                <ShowBackdrop :photo="photos[slot.id]" :color="content.showBySlug[slot.showSlug]?.blockColor">
                  <div class="h-full bg-gradient-to-t from-black/85 via-black/55 to-transparent" />
                </ShowBackdrop>
                <div class="relative flex items-center gap-1.5">
                  <span v-if="isNow(day, slot.startTime, slot.endTime)" class="on-air-dot" aria-hidden="true" />
                  <span v-if="isNow(day, slot.startTime, slot.endTime)" class="sr-only">On air now — </span>
                  <span class="font-mono text-[11px] text-kteq-light">{{ formatTime(slot.startTime) }}</span>
                </div>
                <RouterLink
                  :to="`/shows/${slot.showSlug}`"
                  class="relative mt-0.5 block font-display text-sm font-semibold text-kteq-white hover:text-kteq-yellow transition-colors leading-tight"
                >
                  {{ getShowName(slot.showSlug) }}
                </RouterLink>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="mt-6 text-xs text-kteq-muted">
      Last updated: {{ new Date(content.schedule.lastUpdated).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) }}
    </p>
  </div>
</template>
