<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useContentStore } from '@/stores/content'
import ProfileLinks from '@/components/shows/ProfileLinks.vue'
import RichText from '@/components/shows/RichText.vue'
import ShowCard from '@/components/shows/ShowCard.vue'
import { dealShowPhotos } from '@/utils/showPhotos'

const route = useRoute()
const content = useContentStore()
const dj = computed(() => content.djBySlug[route.params.slug as string])
const shows = computed(() => (dj.value ? content.getShowsForDj(dj.value) : []))
const photos = computed(() => dealShowPhotos(shows.value.map((s, col) => ({ id: s.slug, slug: s.slug, col, row: 0 }))))
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8 sm:py-12">
    <RouterLink to="/djs" class="font-display text-sm text-kteq-yellow transition-colors hover:text-kteq-yellow-bright">← All DJs</RouterLink>
    <template v-if="dj">
      <div class="mt-6 flex flex-col gap-6 sm:flex-row sm:gap-10">
        <img v-if="dj.image" :src="dj.image" :alt="`Photo of ${dj.name}`" class="aspect-square w-40 shrink-0 self-start rounded-lg object-cover sm:w-64" />
        <div class="min-w-0 max-w-2xl">
          <h1 class="break-words font-display text-4xl font-bold leading-tight text-kteq-white sm:text-5xl">{{ dj.name }}</h1>
          <p v-if="dj.yearJoined" class="mt-2 text-kteq-muted">On KTEQ since {{ dj.yearJoined }}</p>
          <RichText :text="dj.bio" class="mt-6 text-lg leading-relaxed" />
          <ProfileLinks :links="dj.socialLinks" class="mt-6" />
        </div>
      </div>
      <section v-if="shows.length" class="mt-12">
        <h2 class="font-display text-lg font-semibold text-kteq-white">On the air</h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ShowCard v-for="show in shows" :key="show.slug" :show="show" :photo="photos[show.slug]" />
        </div>
      </section>
    </template>
    <p v-else class="mt-6 text-kteq-muted">DJ not found.</p>
  </div>
</template>
