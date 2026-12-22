<script setup lang="ts">
import TrackArt from './TrackArt.vue'
import { useNowPlayingStore } from '@/stores/nowPlaying'

// The last five songs with cover art. Hidden when there's no song info.
const nowPlaying = useNowPlayingStore()
</script>

<template>
  <section v-if="nowPlaying.recent.length">
    <h2 class="font-display text-xl font-bold text-kteq-white">Recently played</h2>
    <ol class="mt-5 grid gap-4 sm:grid-cols-5">
      <li
        v-for="song in nowPlaying.recent.slice(0, 5)"
        :key="song.id"
        class="flex min-w-0 items-center gap-4 sm:block"
      >
        <TrackArt :src="song.artwork" class="w-16 flex-shrink-0 rounded-md ring-1 ring-kteq-gray sm:w-full" />
        <div class="min-w-0 sm:mt-3">
          <p class="line-clamp-2 font-display text-sm font-semibold leading-snug text-kteq-white">{{ song.title }}</p>
          <p class="mt-0.5 truncate text-sm text-kteq-muted">{{ song.artist }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>
