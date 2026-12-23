<script setup lang="ts">
import { onUnmounted } from 'vue'

// Lets a DJ try their own show on the example page. Everything stays in their
// browser: nothing here is saved or uploaded.
export interface Tryout {
  name: string
  tagline: string
  color: string
  picture: string
  airName: string
  headshot: string
}
const draft = defineModel<Tryout>({ required: true })

function set(key: keyof Tryout, value: string) {
  draft.value = { ...draft.value, [key]: value }
}
function setFile(key: 'picture' | 'headshot', e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (draft.value[key]) URL.revokeObjectURL(draft.value[key])
  set(key, file ? URL.createObjectURL(file) : '')
}
onUnmounted(() => {
  for (const url of [draft.value.picture, draft.value.headshot]) if (url) URL.revokeObjectURL(url)
})

const text = [
  { key: 'name', label: 'Show name', max: 60 },
  { key: 'tagline', label: 'Tagline', max: 90 },
  { key: 'airName', label: 'Air name', max: 40 },
] as const
const files = [
  { key: 'picture', label: 'Header picture (optional)' },
  { key: 'headshot', label: 'Your photo (optional)' },
] as const
const input = 'mt-1 w-full rounded-md border border-kteq-gray bg-kteq-black px-3 py-2 text-base text-kteq-white focus:border-kteq-yellow focus:outline-none focus:ring-1 focus:ring-kteq-yellow'
</script>

<template>
  <section class="border-b border-kteq-gray/30 bg-kteq-void" aria-labelledby="tryout-heading">
    <div class="mx-auto max-w-6xl px-4 py-6">
      <h2 id="tryout-heading" class="font-display text-lg font-semibold text-kteq-white">This is an example page. Try yours on.</h2>
      <p class="mt-1 text-sm text-kteq-muted">Only you can see your changes. Nothing is uploaded or saved.</p>
      <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label v-for="field in text" :key="field.key" class="text-sm text-kteq-light">
          {{ field.label }}
          <input type="text" autocomplete="off" :maxlength="field.max" :value="draft[field.key]" :class="input" @input="set(field.key, ($event.target as HTMLInputElement).value)" />
        </label>
        <label class="text-sm text-kteq-light">
          Color <span class="font-mono text-kteq-muted">{{ draft.color }}</span>
          <input type="color" :value="draft.color" class="mt-1 block h-[2.625rem] w-full cursor-pointer rounded-md border border-kteq-gray bg-kteq-black p-1" @input="set('color', ($event.target as HTMLInputElement).value)" />
        </label>
        <label v-for="field in files" :key="field.key" class="min-w-0 text-sm text-kteq-light">
          {{ field.label }}
          <input
            type="file" accept="image/jpeg,image/png,image/webp,image/avif"
            class="mt-1 block w-full min-w-0 text-sm text-kteq-muted file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-kteq-gray file:px-3 file:py-2.5 file:text-sm file:text-kteq-white"
            @change="setFile(field.key, $event)"
          />
        </label>
      </div>
    </div>
  </section>
</template>
