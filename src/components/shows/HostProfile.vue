<script setup lang="ts">
import type { DJ } from '@/stores/content'
import RichText from './RichText.vue'
import ProfileLinks from './ProfileLinks.vue'

// A DJ's photo, name, bio, and links on their show's page
defineProps<{
  dj: DJ
  example?: boolean // on the example page: no link, and a stand-in for the photo
}>()
</script>

<template>
  <article class="flex flex-col gap-5 sm:flex-row sm:gap-6">
    <img
      v-if="dj.image"
      :src="dj.image"
      :alt="`Photo of ${dj.name}`"
      class="aspect-square w-32 shrink-0 self-start rounded-lg object-cover sm:w-40"
    />
    <div v-else-if="example" class="flex aspect-square w-32 shrink-0 items-center justify-center self-start rounded-lg border border-dashed border-kteq-muted/60 p-3 text-center text-sm text-kteq-muted sm:w-40">
      Your photo
    </div>
    <div class="min-w-0">
      <h3 class="font-display text-xl font-bold text-kteq-white">
        <template v-if="example">{{ dj.name }}</template>
        <RouterLink v-else :to="`/djs/${dj.slug}`" class="transition-colors hover:text-kteq-yellow">{{ dj.name }}</RouterLink>
      </h3>
      <p v-if="dj.yearJoined" class="mt-1 text-sm text-kteq-muted">On KTEQ since {{ dj.yearJoined }}</p>
      <RichText :text="dj.bio" class="mt-3" />
      <ProfileLinks :links="dj.socialLinks" class="mt-4" />
    </div>
  </article>
</template>
