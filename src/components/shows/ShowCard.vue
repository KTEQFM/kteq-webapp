<script setup lang="ts">
import { computed } from 'vue'
import { useContentStore, type Show } from '@/stores/content'
import ShowBackdrop from '@/components/schedule/ShowBackdrop.vue'
import { describeShowTimes } from '@/utils/showTimes'
import type { ShowPhoto } from '@/utils/showPhotos'

const props = defineProps<{ show: Show; photo?: ShowPhoto }>()
const content = useContentStore()

// Automated shows fill whatever the live shows leave, so their times are too
// scattered for a card
const times = computed(() => (props.show.isAutomation ? [] : describeShowTimes(content.getBlocksForShow(props.show.slug))))
</script>

<template>
  <RouterLink
    :to="`/shows/${show.slug}`"
    class="group relative isolate flex min-h-52 flex-col justify-end overflow-hidden rounded-lg border border-kteq-gray/30 bg-kteq-dark p-5 transition-colors hover:border-kteq-yellow/50"
  >
    <ShowBackdrop :photo="photo" :color="show.blockColor">
      <div class="h-full bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
    </ShowBackdrop>
    <h3 class="relative font-display text-xl font-bold text-kteq-white transition-colors group-hover:text-kteq-yellow">{{ show.name }}</h3>
    <p v-if="show.tagline" class="relative mt-1 text-sm text-kteq-light">{{ show.tagline }}</p>
    <p v-for="line in times" :key="line.days" class="relative mt-2 text-sm text-kteq-light">{{ line.days }}, {{ line.times }}</p>
  </RouterLink>
</template>
