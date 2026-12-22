<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { DEFAULT_COVER } from '@/utils/defaultCover'

// Square cover image. Shows the station's default cover when there's no image
// or it fails to load. Decorative: the title and artist always appear as text
// nearby.
const props = defineProps<{ src?: string }>()

const failed = ref(false)
watch(() => props.src, () => { failed.value = false })

const shown = computed(() => (props.src && !failed.value ? props.src : DEFAULT_COVER))
</script>

<template>
  <div class="aspect-square overflow-hidden bg-kteq-gray" aria-hidden="true">
    <img :src="shown" alt="" class="h-full w-full object-cover" @error="failed = true" />
  </div>
</template>
