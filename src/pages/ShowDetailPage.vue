<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import example from '@content/example-show.json'
import { useContentStore, type DJ, type Show } from '@/stores/content'
import { useNowOnAir } from '@/composables/useNowOnAir'
import ShowBackdrop from '@/components/schedule/ShowBackdrop.vue'
import HostProfile from '@/components/shows/HostProfile.vue'
import ProfileLinks from '@/components/shows/ProfileLinks.vue'
import RichText from '@/components/shows/RichText.vue'
import ShowPageTryout, { type Tryout } from '@/components/shows/ShowPageTryout.vue'
import { randomShowPhoto } from '@/utils/showPhotos'
import { describeShowTimes } from '@/utils/showTimes'

const route = useRoute()
const content = useContentStore()
const { currentShow } = useNowOnAir()

const slug = computed(() => route.params.slug as string)

// /shows/example shows DJs what their page will look like and lets them try
// their own name, color, and pictures on it. Nothing on the site links to it.
const isExample = computed(() => slug.value === 'example')
const tryout = ref<Tryout>({ name: '', tagline: '', color: example.show.blockColor, picture: '', airName: '', headshot: '' })

const show = computed<Show | undefined>(() => {
  if (!isExample.value) return content.showBySlug[slug.value]
  const { name, tagline, color } = tryout.value
  return { ...example.show, name: name || example.show.name, tagline: tagline || example.show.tagline, blockColor: color }
})
const hosts = computed<DJ[]>(() => {
  if (!isExample.value) return show.value ? content.getHosts(show.value) : []
  const { airName, headshot } = tryout.value
  return [{ ...example.dj, name: airName || example.dj.name, image: headshot }]
})
const showTimes = computed(() => {
  if (isExample.value) return example.times
  const lines = describeShowTimes(content.getBlocksForShow(slug.value))
  // Automated shows fill the gaps between live ones. Once those gaps get
  // irregular, listing them all says less than this does.
  if (show.value?.isAutomation && lines.length > 2) return [{ days: 'All week', times: "In between KTEQ's live shows" }]
  return lines
})

// A new random piece of the show's art on each visit
const art = computed(() => randomShowPhoto(slug.value))
const photo = computed(() =>
  isExample.value && tryout.value.picture ? { src: tryout.value.picture, focus: 30 } : art.value
)

const onNow = computed(() => currentShow.value?.show.slug === slug.value)
</script>

<template>
  <div v-if="show">
    <header class="relative isolate overflow-hidden border-b border-kteq-gray/30 bg-kteq-dark">
      <ShowBackdrop :photo="photo" :color="show.blockColor">
        <div class="h-full bg-gradient-to-t from-black/90 via-black/45 to-black/20" />
      </ShowBackdrop>
      <div class="relative mx-auto flex min-h-80 max-w-6xl flex-col justify-between gap-12 px-4 py-6 sm:min-h-[26rem] sm:py-8">
        <RouterLink to="/shows" class="self-start rounded-full bg-black/60 px-3 py-1.5 font-display text-sm text-kteq-yellow transition-colors hover:text-kteq-yellow-bright">
          ← All shows
        </RouterLink>
        <div>
          <p v-if="onNow" class="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-kteq-white">
            <span class="on-air-dot flex-shrink-0" aria-hidden="true" />
            On air now
          </p>
          <h1 class="text-balance break-words font-display text-4xl font-bold leading-tight text-kteq-white sm:text-6xl">{{ show.name }}</h1>
          <p v-if="show.tagline" class="mt-2 text-lg text-kteq-light sm:text-xl">{{ show.tagline }}</p>
          <p v-if="hosts.length" class="mt-3 text-kteq-light">With {{ hosts.map(h => h.name).join(' and ') }}</p>
        </div>
      </div>
    </header>

    <ShowPageTryout v-if="isExample" v-model="tryout" />

    <div class="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
      <div class="max-w-2xl space-y-12">
        <RichText :text="show.description" class="text-lg leading-relaxed" />

        <section v-if="hosts.length">
          <h2 class="font-display text-lg font-semibold text-kteq-white">{{ hosts.length > 1 ? 'Your hosts' : 'Your host' }}</h2>
          <div class="mt-4 space-y-8">
            <HostProfile v-for="dj in hosts" :key="dj.slug" :dj="dj" :example="isExample" />
          </div>
        </section>
      </div>

      <aside class="space-y-8">
        <section v-if="showTimes.length">
          <h2 class="font-display text-lg font-semibold text-kteq-white">When it's on</h2>
          <dl class="mt-3 space-y-3">
            <div v-for="line in showTimes" :key="line.days">
              <dt class="text-sm text-kteq-muted">{{ line.days }}</dt>
              <dd class="text-kteq-light">{{ line.times }}</dd>
            </div>
          </dl>
          <p class="mt-3 text-sm text-kteq-muted">
            Mountain Time. <RouterLink to="/schedule" class="text-kteq-yellow hover:text-kteq-yellow-bright">Full schedule</RouterLink>
          </p>
        </section>

        <section v-if="Object.values(show.socialLinks ?? {}).some(Boolean)">
          <h2 class="font-display text-lg font-semibold text-kteq-white">Follow the show</h2>
          <ProfileLinks :links="show.socialLinks" class="mt-3" />
        </section>

        <p v-if="show.genre" class="text-sm text-kteq-muted">Genre: {{ show.genre }}</p>
      </aside>
    </div>

    <!-- Example page only: what a DJ needs to send -->
    <section v-if="isExample" class="border-t border-kteq-gray/30 bg-kteq-void">
      <div class="mx-auto max-w-6xl px-4 py-10">
        <div class="max-w-2xl">
          <h2 class="font-display text-2xl font-bold text-kteq-white">What to send us</h2>
          <ul class="mt-4 list-disc space-y-2 pl-5 text-kteq-light marker:text-kteq-yellow">
            <li>Your show name, a one-line tagline, and a short description</li>
            <li>A color. Pick one above and send us its code, or just describe it</li>
            <li>Your air name and a short bio</li>
            <li>If you want them: a square photo of you, a wide header picture at least 1,600 pixels across, and links to your pages</li>
          </ul>
          <p class="mt-4 text-kteq-light">
            Send only pictures you took or have permission to use. Without a header picture, your show gets KTEQ's own art in your color.
          </p>
          <p class="mt-4 text-kteq-light">
            Email it all to <a :href="`mailto:${content.settings.email}?subject=My%20show%20page`" class="text-kteq-yellow hover:text-kteq-yellow-bright">{{ content.settings.email }}</a>.
          </p>
        </div>
      </div>
    </section>
  </div>

  <div v-else class="mx-auto max-w-6xl px-4 py-12">
    <RouterLink to="/shows" class="font-display text-sm text-kteq-yellow transition-colors hover:text-kteq-yellow-bright">← All shows</RouterLink>
    <p class="mt-6 text-kteq-muted">Show not found.</p>
  </div>
</template>
