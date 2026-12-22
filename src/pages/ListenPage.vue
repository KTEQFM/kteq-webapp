<script setup lang="ts">
import { computed } from 'vue'
import TrackArt from '@/components/player/TrackArt.vue'
import { usePlayerStore } from '@/stores/player'
import { useNowPlayingStore } from '@/stores/nowPlaying'
import { useNowOnAir } from '@/composables/useNowOnAir'
import { useContentStore } from '@/stores/content'
import { formatTime } from '@/utils/formatTime'

const player = usePlayerStore()
const nowPlaying = useNowPlayingStore()
const content = useContentStore()
const { currentShow } = useNowOnAir()

const buttonLabel = computed(() =>
  player.isLoading ? 'Connecting…' : player.isPlaying ? 'Stop' : 'Listen live'
)
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-10 sm:py-16">
    <h1 class="sr-only">Listen to {{ content.settings.stationName }}</h1>

    <!-- Now playing -->
    <section class="grid items-center gap-6 sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] sm:gap-10">
      <TrackArt
        :src="nowPlaying.track?.artwork"
        class="mx-auto w-full max-w-60 rounded-lg ring-1 ring-kteq-gray sm:max-w-none"
      />

      <div class="min-w-0 text-center sm:text-left">
        <div aria-live="polite" aria-atomic="true">
          <p class="flex items-center justify-center gap-2 font-display text-sm font-semibold text-kteq-muted sm:justify-start">
            <span class="on-air-dot flex-shrink-0" aria-hidden="true" />
            {{ nowPlaying.track ? 'Now playing' : 'On air now' }}
          </p>
          <p class="mt-3 line-clamp-3 break-words font-display text-3xl font-bold leading-tight text-kteq-white sm:text-5xl">
            {{ nowPlaying.track?.title ?? currentShow?.show.name ?? content.settings.stationName }}
          </p>
          <p class="mt-2 text-lg text-kteq-light sm:text-xl">
            {{ nowPlaying.track?.artist ?? content.settings.stationTagline }}
          </p>
        </div>

        <div class="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 sm:justify-start">
          <button
            type="button"
            class="inline-flex min-w-44 items-center justify-center gap-3 rounded-full px-7 py-3.5 font-display text-base font-semibold transition-colors"
            :class="player.isPlaying || player.isLoading
              ? 'bg-kteq-yellow/15 text-kteq-yellow ring-1 ring-kteq-yellow/40 hover:bg-kteq-yellow/25'
              : 'bg-kteq-yellow text-kteq-black hover:bg-kteq-yellow-bright'"
            @click="player.toggle()"
          >
            <svg v-if="player.isLoading" aria-hidden="true" class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" class="opacity-25" />
              <path d="M4 12a8 8 0 018-8" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
            </svg>
            <svg v-else-if="player.isPlaying" aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" class="h-5 w-5">
              <rect x="4" y="4" width="12" height="12" rx="1.5" />
            </svg>
            <svg v-else aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" class="h-5 w-5">
              <path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.841z" />
            </svg>
            {{ buttonLabel }}
          </button>

          <a
            v-if="nowPlaying.track?.appleMusicUrl"
            :href="nowPlaying.track.appleMusicUrl"
            target="_blank"
            rel="noopener"
            class="text-sm"
          >Find it on Apple Music<span class="sr-only"> (opens in a new tab)</span></a>
        </div>

        <p v-if="player.hasError" role="alert" class="mt-4 text-sm text-kteq-red">
          {{ player.errorMessage }}. Press play to try again.
        </p>
      </div>
    </section>

    <!-- Recently played -->
    <section v-if="nowPlaying.recent.length" class="mt-14">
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

    <div class="mt-14 grid gap-4 sm:grid-cols-3">
      <!-- Scheduled show -->
      <RouterLink
        v-if="currentShow"
        :to="`/shows/${currentShow.show.slug}`"
        class="group rounded-lg border border-kteq-gray/30 bg-kteq-dark p-5 transition-colors hover:border-kteq-yellow/30"
      >
        <p class="text-sm text-kteq-muted">
          On the schedule, {{ formatTime(currentShow.slot.startTime) }}–{{ formatTime(currentShow.slot.endTime) }}
        </p>
        <p class="mt-1 font-display text-base font-semibold text-kteq-white transition-colors group-hover:text-kteq-yellow">
          {{ currentShow.show.name }}
        </p>
      </RouterLink>

      <!-- Other ways to listen -->
      <div class="rounded-lg border border-kteq-gray/30 bg-kteq-dark p-5">
        <p class="text-sm text-kteq-muted">On the radio</p>
        <p class="mt-1 font-display text-base font-semibold text-kteq-white">91.3 FM in Rapid City</p>
      </div>
      <a
        v-if="content.settings.socialLinks.tunein"
        :href="content.settings.socialLinks.tunein"
        target="_blank"
        rel="noopener"
        class="group rounded-lg border border-kteq-gray/30 bg-kteq-dark p-5 transition-colors hover:border-kteq-yellow/30"
      >
        <p class="text-sm text-kteq-muted">In an app</p>
        <p class="mt-1 font-display text-base font-semibold text-kteq-white transition-colors group-hover:text-kteq-yellow">
          TuneIn<span class="sr-only"> (opens in a new tab)</span>
        </p>
      </a>
    </div>
  </div>
</template>
