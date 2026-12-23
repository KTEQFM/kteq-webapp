<script setup lang="ts">
import { computed, ref, watch, nextTick, onUnmounted } from 'vue'
import NowPlaying from './NowPlaying.vue'
import RecentlyPlayed from './RecentlyPlayed.vue'
import ShowBackdrop from '@/components/schedule/ShowBackdrop.vue'
import { useNowPlayingStore } from '@/stores/nowPlaying'
import { useNowOnAir } from '@/composables/useNowOnAir'
import { formatTime } from '@/utils/formatTime'
import { zoneNote } from '@/utils/stationTime'
import { randomShowPhoto, type ShowPhoto } from '@/utils/showPhotos'

// Slides up from behind the player bar. The bar stays visible and usable, so
// play, stop, and volume live there and not in here.
const open = defineModel<boolean>({ required: true })

const nowPlaying = useNowPlayingStore()
const { currentShow } = useNowOnAir()
const panel = ref<HTMLElement | null>(null)

// The current show's art along the edge of the drawer: a new piece each time it
// opens, and when the show changes. The next piece is picked and loaded while
// the drawer is closed, so it's ready the moment the drawer opens and the
// visitor never sees one picture swap for another.
const stripPhoto = ref<ShowPhoto>()
const stripColor = computed(() => currentShow.value?.show.blockColor)
const hasStrip = computed(() => Boolean(stripPhoto.value || stripColor.value))
const showSlug = computed(() => currentShow.value?.show.slug ?? '')
let nextPhoto: ShowPhoto | undefined

// Loads a photo into the browser's cache and decodes it, without showing it
function preload(photo?: ShowPhoto): Promise<void> {
  if (!photo) return Promise.resolve()
  const img = new Image()
  img.src = photo.src
  return img.decode().catch(() => {})
}

// Runs once the drawer has finished sliding away, and when the show changes
// while it's closed
function readyNextPhoto() {
  nextPhoto = randomShowPhoto(showSlug.value)
  preload(nextPhoto)
}

watch(open, (isOpen) => { if (isOpen) stripPhoto.value = nextPhoto })

watch(showSlug, async (slug) => {
  if (!open.value) return readyNextPhoto()
  // The show changed with the drawer open: keep the current picture up until
  // the new show's picture has loaded
  const photo = randomShowPhoto(slug)
  await preload(photo)
  if (open.value && showSlug.value === slug) stripPhoto.value = photo
}, { immediate: true })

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
    @after-leave="readyNextPhoto"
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
      <!-- Art across the top on phones. On wider screens it fills the space from the
           left edge of the screen to the content, which stays centered. On
           narrower ones it's a 4rem strip. -->
      <div :class="hasStrip && 'sm:grid sm:grid-cols-[minmax(4rem,calc(50%-28.5rem))_minmax(0,1fr)]'">
        <div v-if="hasStrip" class="relative isolate h-20 overflow-hidden sm:h-auto">
          <ShowBackdrop :photo="stripPhoto" :color="stripColor" />
        </div>
        <div class="py-6" :class="hasStrip ? 'px-4 sm:max-w-[56.5rem] sm:pl-6' : 'mx-auto max-w-4xl px-4'">
          <NowPlaying>
            <p v-if="currentShow" class="mt-4 text-sm text-kteq-muted">
              <!-- With no song info, the show name is already the headline -->
              <template v-if="nowPlaying.track">
                Part of
                <RouterLink :to="`/shows/${currentShow.show.slug}`">{{ currentShow.show.name }}</RouterLink><template v-if="currentShow.endTime">, on until {{ formatTime(currentShow.endTime) }}{{ zoneNote() }}</template>
              </template>
              <template v-else>
                <template v-if="currentShow.endTime">On until {{ formatTime(currentShow.endTime) }}{{ zoneNote() }}. </template>
                <RouterLink :to="`/shows/${currentShow.show.slug}`">About this show</RouterLink>
              </template>
            </p>
          </NowPlaying>
          <RecentlyPlayed class="mt-6" />
        </div>
      </div>
    </div>
  </Transition>
</template>
