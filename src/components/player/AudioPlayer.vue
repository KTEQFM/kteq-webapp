<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { useRouter, isNavigationFailure, NavigationFailureType } from 'vue-router'
import TrackArt from './TrackArt.vue'
import PlayerDrawer from './PlayerDrawer.vue'
import { usePlayerStore } from '@/stores/player'
import { useNowPlayingStore } from '@/stores/nowPlaying'
import { useContentStore } from '@/stores/content'
import { useNowOnAir } from '@/composables/useNowOnAir'

const player = usePlayerStore()
const nowPlaying = useNowPlayingStore()
const content = useContentStore()
const { currentShow } = useNowOnAir()

const drawerOpen = ref(false)

// Moving to another page closes the drawer; /listen opens it (see the router)
const stopWatching = useRouter().afterEach((to, _from, failure) => {
  // A page the visitor left before it finished loading
  if (isNavigationFailure(failure, NavigationFailureType.cancelled)) return
  drawerOpen.value = to.redirectedFrom?.path === '/listen'
})
onUnmounted(stopWatching)

const drawerButton = ref<HTMLButtonElement | null>(null)

// Closing the drawer with the keyboard shouldn't lose the visitor's place
watch(drawerOpen, (open) => {
  if (!open && document.activeElement?.closest('#player-drawer')) drawerButton.value?.focus()
})
</script>

<template>
  <div>
  <div class="fixed inset-x-0 bottom-0 z-50 border-t border-kteq-gray/50 bg-kteq-void/95 backdrop-blur-lg">
    <div class="mx-auto flex h-[var(--spacing-player)] max-w-6xl items-center gap-4 px-4">

      <!-- Play/Stop Button -->
      <button
        @click="player.toggle()"
        class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full transition-all"
        :class="player.isPlaying
          ? 'bg-kteq-yellow/15 text-kteq-yellow ring-1 ring-kteq-yellow/30 hover:bg-kteq-yellow/25'
          : 'bg-kteq-yellow text-kteq-black hover:bg-kteq-yellow-bright'"
        :aria-label="player.isPlaying || player.isLoading ? 'Stop listening' : 'Start listening'"
      >
        <!-- Loading spinner -->
        <svg v-if="player.isLoading" aria-hidden="true" class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" class="opacity-25" />
          <path d="M4 12a8 8 0 018-8" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        </svg>
        <!-- Stop icon -->
        <svg v-else-if="player.isPlaying" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="h-5 w-5">
          <path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
        </svg>
        <!-- Play icon -->
        <svg v-else aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="h-5 w-5">
          <path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.841z" />
        </svg>
      </button>

      <!-- Song (or scheduled show). Opens and closes the drawer. -->
      <div class="min-w-0 flex-1">
        <button
          ref="drawerButton"
          type="button"
          class="group flex w-full min-w-0 items-center gap-3 text-left sm:w-auto sm:max-w-full"
          :aria-expanded="drawerOpen"
          aria-controls="player-drawer"
          @click="drawerOpen = !drawerOpen"
        >
          <TrackArt :src="nowPlaying.track?.artwork" class="w-12 flex-shrink-0 rounded" />
          <span class="flex min-w-0 flex-1 flex-col justify-center" aria-live="polite" aria-atomic="true">
            <span class="flex items-center gap-2">
              <span v-if="player.isPlaying" class="on-air-dot flex-shrink-0" aria-hidden="true" />
              <span class="truncate font-display text-sm font-medium text-kteq-white transition-colors group-hover:text-kteq-yellow">
                {{ player.hasError
                  ? player.errorMessage
                  : nowPlaying.track?.title ?? currentShow?.show.name ?? content.settings.stationName }}
              </span>
            </span>
            <span class="truncate text-xs text-kteq-muted">
              {{ player.hasError ? 'Press play to try again' : player.isLoading ? 'Connecting…' : nowPlaying.track?.artist || content.settings.stationTagline }}
            </span>
          </span>
          <!-- Yellow outline on phones, where it sits alone in the corner. Quieter
               on wider screens, so it doesn't compete with the play button. -->
          <span
            class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-kteq-yellow/10 text-kteq-yellow ring-[1.5px] ring-inset ring-kteq-yellow/70 transition-colors sm:ml-2 sm:h-9 sm:w-9 sm:bg-kteq-gray sm:text-kteq-white sm:ring-1 sm:ring-white/20 sm:group-hover:text-kteq-yellow sm:group-hover:ring-kteq-yellow/50"
            :title="drawerOpen ? 'Close' : 'Now playing and recent songs'"
          >
            <svg
              aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
              class="h-5 w-5 transition-transform duration-200 motion-reduce:transition-none"
              :class="{ 'rotate-180': drawerOpen }"
            ><path d="M5 12.5l5-5 5 5" /></svg>
            <span class="sr-only">Now playing and recent songs</span>
          </span>
        </button>
      </div>

      <!-- Volume Slider (desktop) -->
      <div class="hidden items-center gap-2 sm:flex">
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="h-4 w-4 flex-shrink-0 text-kteq-muted">
          <path d="M10.5 3.75a.75.75 0 00-1.264-.546L5.203 7H2.667a.75.75 0 00-.7.48A6.985 6.985 0 001.5 10c0 .887.165 1.737.468 2.52.111.29.39.48.7.48h2.535l4.033 3.796A.75.75 0 0010.5 16.25v-12.5z" />
          <path v-if="player.volume > 0.01" d="M13.26 6.74a.75.75 0 011.06 0 5.97 5.97 0 010 8.44.75.75 0 01-1.06-1.06 4.47 4.47 0 000-6.32.75.75 0 010-1.06z" />
          <path v-if="player.volume > 0.5" d="M15.38 4.62a.75.75 0 011.06 0 9.96 9.96 0 010 14.08.75.75 0 01-1.06-1.06 8.46 8.46 0 000-11.96.75.75 0 010-1.06z" />
        </svg>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          :value="player.volume"
          @input="player.setVolume(parseFloat(($event.target as HTMLInputElement).value))"
          class="h-1 w-24 cursor-pointer appearance-none rounded-full bg-kteq-gray accent-kteq-yellow [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-kteq-yellow"
          aria-label="Volume"
        />
      </div>

      <!-- Frequency Badge -->
      <div class="hidden font-mono text-[10px] tracking-widest text-kteq-muted lg:block">
        91.3 FM
      </div>
    </div>
  </div>
  <PlayerDrawer v-model="drawerOpen" />
  </div>
</template>
