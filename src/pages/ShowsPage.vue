<script setup lang="ts">
import { computed } from 'vue'
import { useContentStore } from '@/stores/content'
import ShowCard from '@/components/shows/ShowCard.vue'
import { dealShowPhotos } from '@/utils/showPhotos'

const content = useContentStore()
const activeShows = computed(() => content.shows.filter(s => s.isActive && !s.isAutomation))
const automationShows = computed(() => content.shows.filter(s => s.isActive && s.isAutomation))

// Dealt together, so two shows on the station's shared art never match
const photos = dealShowPhotos(content.shows.map((s, i) => ({ id: s.slug, slug: s.slug, col: i % 3, row: Math.floor(i / 3) })))
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-12">
    <h1 class="font-display text-3xl font-bold text-kteq-white sm:text-4xl">Shows</h1>
    <p class="mt-2 text-kteq-muted">The voices of KTEQ.</p>

    <!-- Live shows -->
    <div v-if="activeShows.length" class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <ShowCard v-for="show in activeShows" :key="show.slug" :show="show" :photo="photos[show.slug]" />
    </div>

    <div v-else class="mt-8 rounded-lg border border-kteq-gray/30 bg-kteq-dark p-8 text-center">
      <p class="text-kteq-muted">DJ-driven shows will be listed here as they're added. Check the <RouterLink to="/schedule" class="text-kteq-yellow hover:underline">schedule</RouterLink> for current programming.</p>
    </div>

    <!-- Automation -->
    <div v-if="automationShows.length" class="mt-12">
      <h2 class="mb-4 font-display text-xs font-semibold uppercase tracking-widest text-kteq-muted">Automated Programming</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <ShowCard v-for="show in automationShows" :key="show.slug" :show="show" :photo="photos[show.slug]" />
      </div>
    </div>
  </div>
</template>
