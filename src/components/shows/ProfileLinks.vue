<script setup lang="ts">
import { computed } from 'vue'

// Links from the Social Links fields for shows and DJs. Skips anything that
// isn't a web address, such as a bare @handle.
const props = defineProps<{ links?: Record<string, string> }>()

const LABELS: Record<string, string> = {
  instagram: 'Instagram', twitter: 'Twitter / X', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube',
  mixcloud: 'Mixcloud', soundcloud: 'SoundCloud', spotify: 'Spotify', bandcamp: 'Bandcamp', website: 'Website',
}

const shown = computed(() =>
  Object.entries(props.links ?? {}).flatMap(([key, value]) => {
    const address = value?.trim() ?? ''
    const url = /^https?:\/\//i.test(address) ? address : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(address) ? `https://${address}` : ''
    if (!url) return []
    return [{ url, label: LABELS[key.toLowerCase()] ?? key.charAt(0).toUpperCase() + key.slice(1) }]
  })
)
</script>

<template>
  <ul v-if="shown.length" class="flex flex-wrap gap-x-5 gap-y-2 text-sm">
    <li v-for="link in shown" :key="link.url">
      <a :href="link.url" target="_blank" rel="noopener" class="text-kteq-yellow hover:text-kteq-yellow-bright">
        {{ link.label }}<span class="sr-only"> (opens in a new tab)</span>
      </a>
    </li>
  </ul>
</template>
