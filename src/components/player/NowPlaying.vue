<script setup lang="ts">
import TrackArt from './TrackArt.vue'
import { useNowPlayingStore } from '@/stores/nowPlaying'
import { useNowOnAir } from '@/composables/useNowOnAir'
import { useContentStore } from '@/stores/content'

// Large cover art with the current song, for the player drawer. Falls back to
// the scheduled show when there's no song info. The player bar announces song
// changes to screen readers, so this doesn't repeat them.
const nowPlaying = useNowPlayingStore()
const content = useContentStore()
const { currentShow } = useNowOnAir()
</script>

<template>
  <section class="grid items-center gap-6 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-8">
    <TrackArt
      :src="nowPlaying.track?.artwork"
      class="mx-auto w-full max-w-60 rounded-lg ring-1 ring-kteq-gray sm:max-w-none"
    />

    <div class="min-w-0 text-center sm:text-left">
      <p class="flex items-center justify-center gap-2 font-display text-sm font-semibold text-kteq-muted sm:justify-start">
        <span class="on-air-dot flex-shrink-0" aria-hidden="true" />
        {{ nowPlaying.track ? 'Now playing' : 'On air now' }}
      </p>
      <p class="mt-3 line-clamp-3 break-words font-display text-3xl font-bold leading-tight text-kteq-white sm:text-4xl">
        {{ nowPlaying.track?.title ?? currentShow?.show.name ?? content.settings.stationName }}
      </p>
      <p class="mt-2 text-lg text-kteq-light sm:text-xl">
        {{ nowPlaying.track?.artist ?? content.settings.stationTagline }}
      </p>
      <p v-if="nowPlaying.track?.appleMusicUrl" class="mt-4 text-sm">
        <a :href="nowPlaying.track.appleMusicUrl" target="_blank" rel="noopener">Find it on Apple Music<span class="sr-only"> (opens in a new tab)</span></a>
      </p>

      <!-- The current show -->
      <slot />
    </div>
  </section>
</template>
