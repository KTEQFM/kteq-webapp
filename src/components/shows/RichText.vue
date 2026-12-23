<script setup lang="ts">
import { computed } from 'vue'
import { marked } from 'marked'

// Show descriptions and DJ bios, which can use Markdown
const props = defineProps<{ text?: string }>()
const html = computed(() => (props.text ? (marked.parse(props.text) as string) : ''))
</script>

<template>
  <div
    v-if="html"
    class="prose prose-invert max-w-none text-kteq-light [&_a]:text-kteq-yellow [&_strong]:text-kteq-white [&>:first-child]:mt-0 [&>:last-child]:mb-0"
    v-html="html"
  />
</template>
