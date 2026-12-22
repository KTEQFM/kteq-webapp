<script setup lang="ts">
import { ref, watch, nextTick, onUnmounted } from 'vue'
import NowPlaying from './NowPlaying.vue'
import RecentlyPlayed from './RecentlyPlayed.vue'
import { useNowPlayingStore } from '@/stores/nowPlaying'
import { useNowOnAir } from '@/composables/useNowOnAir'
import { formatTime } from '@/utils/formatTime'

// Slides up from behind the player bar. The bar stays visible and usable, so
// play, stop, and volume live there and not in here.
const open = defineModel<boolean>({ required: true })

const nowPlaying = useNowPlayingStore()
const { currentShow } = useNowOnAir()
const panel = ref<HTMLElement | null>(null)

function onKey(e: KeyboardEvent) { if (e.key === 'Escape') open.value = false }

// Following any link inside goes to that page with the drawer out of the way,
// even when it's the page the visitor is already on
function onPanelClick(e: MouseEvent) {
  const link = (e.target as HTMLElement).closest('a')
  if (link && link.target !== '_blank') open.value = false
}

watch(open, async (isOpen) => {
  if (!isOpen) { window.removeEventListener('keydown', onKey); return }
  window.addEventListener('keydown', onKey)
  await nextTick()
  panel.value?.focus({ preventScroll: true })
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <!-- Dimmed page behind the drawer. Click to close. -->
  <Transition
    enter-active-class="transition-opacity duration-200"
    leave-active-class="transition-opacity duration-200"
    enter-from-class="opacity-0"
    leave-to-class="opacity-0"
  >
    <div
      v-if="open"
      class="fixed inset-0 z-[45] touch-none bg-black/70"
      aria-hidden="true"
      @click="open = false"
      @wheel.prevent
    />
  </Transition>

  <Transition
    enter-active-class="transition-transform duration-300 ease-out motion-reduce:transition-none"
    leave-active-class="transition-transform duration-200 ease-in motion-reduce:transition-none"
    enter-from-class="translate-y-full"
    leave-to-class="translate-y-full"
  >
    <div
      v-if="open"
      id="player-drawer"
      ref="panel"
      role="region"
      aria-label="Now playing"
      tabindex="-1"
      class="fixed inset-x-0 bottom-[var(--spacing-player)] z-[46] max-h-[calc(100dvh-var(--spacing-player)-2rem)] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-kteq-gray bg-kteq-void outline-none"
      @click="onPanelClick"
    >
      <div class="mx-auto max-w-4xl px-4 py-6">
        <NowPlaying>
          <p v-if="currentShow" class="mt-4 text-sm text-kteq-muted">
            <!-- With no song info, the show name is already the headline -->
            <template v-if="nowPlaying.track">
              Part of
              <RouterLink :to="`/shows/${currentShow.show.slug}`">{{ currentShow.show.name }}</RouterLink>,
              on until {{ formatTime(currentShow.slot.endTime) }}
            </template>
            <template v-else>
              On until {{ formatTime(currentShow.slot.endTime) }}.
              <RouterLink :to="`/shows/${currentShow.show.slug}`">About this show</RouterLink>
            </template>
          </p>
        </NowPlaying>
        <RecentlyPlayed class="mt-6" />
      </div>
    </div>
  </Transition>
</template>
