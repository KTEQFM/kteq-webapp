import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useContentStore } from './content'
import { useNowPlayingStore } from './nowPlaying'
import { DEFAULT_COVER } from '@/utils/defaultCover'

// If a connected stream drops (for example while the station switches playout
// machines), try the same address again after each of these waits, then give up.
const RETRY_WAITS_MS = [2_000, 5_000, 10_000, 20_000, 30_000]
// Silence for this long while connected counts as a drop.
const STALL_MS = 20_000

// Two streams are saved in settings.json, and `streamSource` picks one. It's
// switched by hand in Admin → Settings. A silent stream still looks connected
// from here, so the player can't tell on its own when to switch.
function streamAddress(): string | undefined {
  const s = useContentStore().settings as any
  return s.streamSource === 'backup' && s.backupStreamUrl ? s.backupStreamUrl : s.streamUrl
}

export const usePlayerStore = defineStore('player', () => {
  const audio = new Audio()
  audio.preload = 'none'

  const isPlaying    = ref(false)
  const isLoading    = ref(false)
  const hasError     = ref(false)
  const errorMessage = ref('')
  const volume       = ref(parseFloat(localStorage.getItem('kteq-volume') || '0.8'))

  let wanted  = false  // the listener has pressed play and not stop
  let retries = 0
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let stallTimer: ReturnType<typeof setTimeout> | undefined

  audio.volume = volume.value

  // ── Playback ────────────────────────────────────────────────────────────────
  function clearTimers() {
    clearTimeout(retryTimer); retryTimer = undefined
    clearTimeout(stallTimer); stallTimer = undefined
  }

  function fail(message: string) {
    wanted = false
    release()
    hasError.value     = true
    errorMessage.value = message
  }

  // Let go of the stream. A live stream has to be reconnected, not resumed,
  // or the listener would come back to old audio.
  function release() {
    clearTimers()
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    isPlaying.value = false
    isLoading.value = false
  }

  async function connect() {
    const url = streamAddress()
    if (!url) { fail('No stream address is set'); return }

    clearTimers()
    isLoading.value = true
    audio.src = url
    try {
      await audio.play()
    } catch (err: any) {
      if (!wanted || err?.name === 'AbortError') return
      if (err?.name === 'NotAllowedError') fail('Your browser blocked the sound')
      else retry()
    }
  }

  function retry() {
    if (!wanted || retryTimer) return
    clearTimeout(stallTimer)
    isPlaying.value = false
    if (retries >= RETRY_WAITS_MS.length) { fail('Stream unavailable'); return }
    isLoading.value = true
    retryTimer = setTimeout(connect, RETRY_WAITS_MS[retries++])
  }

  function play() {
    wanted  = true
    retries = 0
    hasError.value = false
    connect()
  }

  function stop() {
    wanted = false
    hasError.value = false
    release()
  }

  function toggle() {
    if (isPlaying.value || isLoading.value) stop()
    else play()
  }

  function setVolume(v: number) { volume.value = Math.max(0, Math.min(1, v)) }

  audio.addEventListener('playing', () => {
    clearTimers()
    retries = 0
    isPlaying.value = true
    isLoading.value = false
    hasError.value  = false
  })
  audio.addEventListener('waiting', () => {
    if (!wanted) return
    isLoading.value = true
    clearTimeout(stallTimer)
    stallTimer = setTimeout(retry, STALL_MS)
  })
  // Paused by something other than our own button: a phone call, unplugged
  // headphones, another app. Treat it as stop. (A stream that ends on its own
  // also fires 'pause'; that case belongs to retry.)
  audio.addEventListener('pause', () => {
    if (wanted && !audio.ended && !retryTimer) stop()
  })
  audio.addEventListener('ended', retry)
  audio.addEventListener('error', retry)

  watch(volume, (v) => {
    audio.volume = v
    localStorage.setItem('kteq-volume', v.toString())
  })

  // ── Lock screen and headphone controls ──────────────────────────────────────
  if ('mediaSession' in navigator) {
    const session = navigator.mediaSession
    session.setActionHandler('play',  play)
    session.setActionHandler('pause', stop)
    session.setActionHandler('stop',  stop)

    const nowPlaying = useNowPlayingStore()
    watch([isPlaying, () => nowPlaying.track], ([playing, track]) => {
      if (!playing) return
      const station = useContentStore().settings.stationName
      session.metadata = new MediaMetadata({
        title:   track?.title  || station,
        artist:  track?.artist || '',
        album:   track ? station : '',
        artwork: [{ src: track?.artwork || new URL(DEFAULT_COVER, location.href).href }],
      })
    })
  }

  return { isPlaying, isLoading, hasError, errorMessage, volume, play, stop, toggle, setVolume }
})
