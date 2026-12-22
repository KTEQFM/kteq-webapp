<script setup lang="ts">
import { ref, watch } from 'vue'

// Square cover image. Shows a plain KTEQ tile when there's no image or it
// fails to load. Decorative: the title and artist always appear as text nearby.
const props = defineProps<{ src?: string }>()

const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<template>
  <div class="@container relative aspect-square overflow-hidden bg-kteq-gray" aria-hidden="true">
    <img
      v-if="src && !failed"
      :src="src"
      alt=""
      class="h-full w-full object-cover"
      @error="failed = true"
    />
    <span
      v-else
      class="absolute inset-0 flex items-center justify-center font-display text-[24cqw] font-bold tracking-tight text-kteq-yellow"
    >KTEQ</span>
  </div>
</template>
