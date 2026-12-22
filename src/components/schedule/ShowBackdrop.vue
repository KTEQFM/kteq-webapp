<script setup lang="ts">
import { ref, watch } from 'vue'
import type { ShowPhoto } from '@/utils/showPhotos'

// Fills a block with the show's photo, turned black and white and tinted with
// the show's color. With no photo, it's just the color. The parent needs
// "relative isolate overflow-hidden", and its content needs "relative".
const props = defineProps<{
  photo?: ShowPhoto
  color?: string
}>()

const failed = ref(false)
watch(() => props.photo, () => { failed.value = false })
</script>

<template>
  <div v-if="color || (photo && !failed)" class="absolute inset-0 bg-kteq-dark" aria-hidden="true">
    <template v-if="photo && !failed">
      <!-- Wide blocks crop the top and bottom. The photo's focus keeps heads in. -->
      <img
        :src="photo.src"
        alt=""
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover brightness-125 grayscale"
        :style="{ objectPosition: `50% ${photo.focus}%` }"
        @error="failed = true"
      />
      <template v-if="color">
        <!-- Multiply turns the highlights the show's color; screen lifts the
             shadows toward it so dark photos don't go black -->
        <div class="absolute inset-0 mix-blend-multiply" :style="{ backgroundColor: color }" />
        <div class="absolute inset-0 opacity-25 mix-blend-screen" :style="{ backgroundColor: color }" />
      </template>
    </template>
    <div v-else class="absolute inset-0" :style="{ backgroundColor: color }" />
    <!-- The page adds a dark fade here, on the side where its text sits -->
    <div class="absolute inset-0"><slot /></div>
  </div>
</template>
