import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useContentStore } from './content'

// ── Now playing, from Aiir ────────────────────────────────────────────────────
// PlayoutONE Monitor already sends every song to Aiir. Aiir matches the cover
// art and pushes the result to its own web player over a live connection. This
// store listens to that same connection, so titles, artwork, and recently
// played songs need no server or service run by KTEQ.
//
// The connection is the one Aiir's player at player.aiir.com uses. Aiir doesn't
// document it for outside sites, so it could change without notice. If it does,
// `track` stays null, the site shows the scheduled show name instead, and the
// audio is unaffected. See "Now playing" in CLAUDE.md for how to check it.
const FEED_URL = 'wss://metadata.aiir.net/now-playing'

const HEARTBEAT_MS = 4 * 60_000   // same interval Aiir's player uses
const RETRY_MIN_MS = 5_000
const RETRY_MAX_MS = 2 * 60_000
// If no new song arrives for this long, stop claiming the last one is playing.
const STALE_MS = 20 * 60_000

export interface Track {
  id:            string
  title:         string
  artist:        string
  artwork:       string  // '' when Aiir has no image
  appleMusicUrl: string  // '' when there's no match
}

function httpsOnly(url: unknown): string {
  return typeof url === 'string' && url.startsWith('https://') ? url : ''
}

function toTrack(raw: any): Track | null {
  if (!raw?.title) return null
  return {
    id:            String(raw.eventId ?? raw.title),
    title:         String(raw.title),
    artist:        String(raw.artist ?? ''),
    artwork:       httpsOnly(raw.imageUrl),
    appleMusicUrl: httpsOnly(raw.appleMusicUrl),
  }
}

export const useNowPlayingStore = defineStore('nowPlaying', () => {
  const track  = ref<Track | null>(null)
  const recent = ref<Track[]>([])

  let socket: WebSocket | null = null
  let started    = false
  let retryDelay = RETRY_MIN_MS
  let lastId     = ''
  let heartbeat:  ReturnType<typeof setInterval> | undefined
  let retryTimer: ReturnType<typeof setTimeout>  | undefined
  let staleTimer: ReturnType<typeof setTimeout>  | undefined

  function receive(data: any, serviceId: string) {
    if (String(data?.serviceId) !== serviceId) return

    if (Array.isArray(data.previouslyPlayed)) {
      recent.value = data.previouslyPlayed.map(toTrack).filter((t: Track | null): t is Track => !!t)
    }

    const next = data.nowPlaying?.type === 'track' ? toTrack(data.nowPlaying) : null
    if (!next) {
      // A station ID, a voice break, or nothing at all
      track.value = null
      lastId = ''
      clearTimeout(staleTimer)
      return
    }
    // The same song again (after a reconnect) must not restart the stale clock
    if (next.id === lastId) return
    lastId = next.id
    track.value = next
    clearTimeout(staleTimer)
    staleTimer = setTimeout(() => { track.value = null }, STALE_MS)
  }

  function connect() {
    const serviceId = String((useContentStore().settings as any).aiirStationId ?? '')
    if (!serviceId) return

    const ws = new WebSocket(FEED_URL)
    socket = ws

    ws.onopen = () => {
      ws.send(JSON.stringify({ action: 'subscribe', serviceId }))
      heartbeat = setInterval(() => ws.send(JSON.stringify({ action: 'heartbeat' })), HEARTBEAT_MS)
    }
    ws.onmessage = (e) => {
      retryDelay = RETRY_MIN_MS
      try { receive(JSON.parse(e.data), serviceId) } catch { /* not a message we understand */ }
    }
    ws.onclose = () => {
      clearInterval(heartbeat)
      if (socket !== ws) return
      socket = null
      retryTimer = setTimeout(connect, retryDelay)
      retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS)
    }
  }

  // Safe to call more than once; only the first call connects.
  function start() {
    if (started) return
    started = true
    connect()
    // Phones and laptops drop the connection while asleep. Pick it back up
    // right away when the visitor returns instead of waiting out the delay.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !socket) {
        clearTimeout(retryTimer)
        connect()
      }
    })
  }

  return { track, recent, start }
})
