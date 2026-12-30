<script lang="ts">
// Only one test plays at a time, so you always know which stream you're hearing
let stopOther: (() => void) | null = null
</script>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'

// Plays a stream inside the admin panel. With `metered`, it also measures the
// sound, so a stream that's connected but silent gets caught. Browsers only
// allow measuring when the stream's server permits it (CORS). KTEQ's Cloudflare
// Worker does; Aiir doesn't, so that one is judged by ear.
const props = defineProps<{ url: string; name: string; metered?: boolean }>()
const emit = defineEmits<{ result: ['sound' | 'silent' | 'failed' | 'played'] }>()

const QUIET_DB    = -50      // quieter than this counts as silence
const SILENT_MS   = 6_000    // long enough to ride out the gap between songs
const CONNECT_MS  = 15_000

type State = 'idle' | 'connecting' | 'playing' | 'sound' | 'silent' | 'failed'
const state = ref<State>('idle')
const level = ref(0)         // 0 to 100, for the bar

let audio: HTMLAudioElement | null = null
let context: AudioContext | null = null
let meterTimer: ReturnType<typeof setInterval> | undefined
let connectTimer: ReturnType<typeof setTimeout> | undefined

const active = computed(() => ['connecting', 'playing', 'sound', 'silent'].includes(state.value))

const message = computed(() => ({
  idle:       '',
  connecting: 'Connecting…',
  playing:    props.metered ? 'Connected. Listening for sound…' : "Connected. Aiir doesn't let this page measure its sound, so listen for music.",
  sound:      'Sound detected.',
  silent:     'Connected, but silent. Check Audio Engine on the playout machine.',
  failed:     "Couldn't play this stream. Check the address, or the stream may be down.",
}[state.value]))

function release() {
  clearInterval(meterTimer)
  clearTimeout(connectTimer)
  if (audio) {
    audio.onplaying = audio.onerror = audio.onended = null
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    audio = null
  }
  context?.close()
  context = null
  level.value = 0
  if (stopOther === stop) stopOther = null
}

function stop() {
  release()
  state.value = 'idle'
}

function fail() {
  release()
  state.value = 'failed'
  emit('result', 'failed')
}

function measure(el: HTMLAudioElement) {
  context ??= new AudioContext()
  const analyser = context.createAnalyser()
  analyser.fftSize = 2048
  const source = context.createMediaElementSource(el)
  source.connect(analyser)
  source.connect(context.destination)
  const samples = new Float32Array(analyser.fftSize)
  let lastSound = 0
  return () => {
    const started = lastSound = Date.now()
    meterTimer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples)
      let sum = 0
      for (const s of samples) sum += s * s
      const db = 10 * Math.log10(sum / samples.length + 1e-10)
      level.value = Math.max(0, Math.min(100, ((db + 60) / 60) * 100))
      if (db > QUIET_DB) {
        lastSound = Date.now()
        if (state.value !== 'sound') { state.value = 'sound'; emit('result', 'sound') }
      } else if (Date.now() - lastSound > SILENT_MS && Date.now() - started > SILENT_MS && state.value !== 'silent') {
        state.value = 'silent'
        emit('result', 'silent')
      }
    }, 100)
  }
}

async function start() {
  stopOther?.()
  release()
  stopOther = stop
  state.value = 'connecting'

  const el = audio = new Audio()
  let startMeter: (() => void) | undefined
  if (props.metered) {
    el.crossOrigin = 'anonymous'
    startMeter = measure(el)
    context?.resume()
  }
  el.onplaying = () => {
    if (state.value !== 'connecting') return
    clearTimeout(connectTimer)
    state.value = 'playing'
    if (startMeter) startMeter()
    else emit('result', 'played')
  }
  el.onerror = el.onended = fail
  connectTimer = setTimeout(fail, CONNECT_MS)
  el.src = props.url.trim()
  try { await el.play() } catch { if (audio === el) fail() }
}

watch(() => props.url, stop)
onBeforeUnmount(release)
</script>

<template>
  <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-kteq-gray/30 bg-kteq-void px-3 py-2">
    <button
      type="button"
      :disabled="!url.trim()"
      :aria-label="`${active ? 'Stop testing' : 'Test'} the ${name}`"
      class="min-h-9 rounded-md border border-kteq-gray px-3 font-display text-xs font-medium text-kteq-light transition-colors hover:border-kteq-yellow/50 hover:text-kteq-white disabled:cursor-not-allowed disabled:opacity-50"
      @click="active ? stop() : start()"
    >{{ active ? 'Stop' : 'Test stream' }}</button>

    <div v-if="metered && active" class="h-2 w-32 overflow-hidden rounded-full bg-kteq-gray" aria-hidden="true">
      <div
        class="h-full rounded-full transition-[width] duration-100"
        :class="state === 'silent' ? 'bg-kteq-red' : 'bg-kteq-green'"
        :style="{ width: `${level}%` }"
      />
    </div>

    <p
      class="min-w-0 flex-1 basis-48 text-xs"
      :class="state === 'sound' ? 'text-kteq-green' : state === 'silent' || state === 'failed' ? 'text-kteq-red' : 'text-kteq-light'"
      role="status"
    >{{ message }}</p>
  </div>
</template>
