import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { currentRun, type WeekBlock } from '@/utils/showTimes'
import { stationNow } from '@/utils/stationTime'

// Build-time imports — these get bundled into the app
import settingsData from '@content/settings.json'
import scheduleData from '@content/schedule.json'
import showsData from '@content/shows.json'
import djsData from '@content/djs.json'
import timelineData from '@content/timeline.json'

// Blog posts via glob import
const postModules = import.meta.glob('@content/posts/*.json', { eager: true }) as Record<string, { default: any }>

// Campaigns via glob import
const campaignModules = import.meta.glob('@content/campaigns/*.json', { eager: true }) as Record<string, { default: any }>

// History articles via glob import
const historyModules = import.meta.glob('@content/history/*.json', { eager: true }) as Record<string, { default: any }>

export interface Show {
  slug: string
  name: string
  tagline: string
  description: string
  djSlugs: string[]
  image: string
  blockColor?: string  // tints the show's blocks on the schedule and home page
  genre: string
  isActive: boolean
  isAutomation?: boolean
  socialLinks: Record<string, string>
}

export interface DJ {
  slug: string
  name: string
  bio: string
  image: string
  showSlugs: string[]
  yearJoined: number
  isActive: boolean
  socialLinks: Record<string, string>
}

interface TimelineEntry {
  id: string
  year: number
  month?: number
  title: string
  description: string
  image: string
  mediaUrl: string
  category: string
  sources: string
  articleSlug?: string   // links to content/history/{slug}.json
}

export interface HistoryArticlePerson {
  name: string
  role: string
  bio: string
  image: string
  caption: string
}

export interface HistoryArticlePhoto {
  url: string
  caption: string
}

export interface HistoryArticle {
  slug: string
  year: number
  title: string
  featuredImage: string
  intro: string
  news?: string
  people?: HistoryArticlePerson[]
  music?: string
  photos?: HistoryArticlePhoto[]
  sources?: string
  createdAt: string
  updatedAt: string
  // Legacy field — kept for backward compat; superseded by structured fields
  body?: string
}

interface ScheduleSlot {
  id: string
  startTime: string
  endTime: string
  showSlug: string
  isAutomation: boolean
  notes: string
}

export interface CampaignPhaseItem {
  name: string
  heroImage?: string         // per-phase hero image; falls back to campaign heroImage
  headline: string
  subhead: string
  ctaPrimaryText: string
  ctaPrimaryAction: string   // 'play' | 'mailto' | 'route'
  ctaPrimaryRoute: string
  ctaSecondaryText: string
  ctaSecondaryRoute: string
  phaseEnd: string           // ISO 8601; only used in 'dated' schedule mode
}

interface Campaign {
  slug: string
  name: string
  heroImage: string
  // Single-phase content (used when phases[] is absent or empty)
  headline: string
  subhead: string
  ctaPrimary: string
  ctaPrimaryAction: string   // 'play' | 'mailto' | 'route'
  ctaPrimaryRoute: string
  ctaSecondary: string
  ctaSecondaryRoute: string
  // Campaign date range (informational; not activation triggers)
  campaignStart: string
  campaignEnd: string
  // Phase scheduling
  scheduleType: string       // 'manual' | 'dated' | 'rotator'
  phases: CampaignPhaseItem[]
  activePhaseIndex: number   // used in manual multi-phase mode
  rotatorValue: number
  rotatorUnit: string        // 'minutes' | 'hours' | 'days'
  rotatorMode: string        // 'each' | 'cycle'
  // Countdown (campaign-level, not per-phase)
  countdownTarget: string
  countdownLabel: string
  countdownLabelPosition: string
  // Legacy field — kept for backward compat during migration; ignored by composable
  phase?: string
}

interface BlogPost {
  slug: string
  title: string
  body: string
  excerpt: string
  featuredImage: string
  author: string
  status: string
  publishedAt: string
  tags: string[]
  createdAt: string
  updatedAt: string
}

// The content files change through the admin panel, so their shape is set by the
// types above and never guessed from what's in the files today. Otherwise adding
// the first show with an Instagram link, say, would stop the site from building.
const typed = {
  schedule: scheduleData as unknown as { lastUpdated: string; updatedBy?: string; days: Record<string, ScheduleSlot[]> },
  shows: showsData.shows as unknown as Show[],
  djs: djsData.djs as unknown as DJ[],
  timeline: timelineData.entries as unknown as TimelineEntry[],
}

export const useContentStore = defineStore('content', () => {
  // Settings
  const settings = ref(settingsData)

  // Schedule
  const schedule = ref(typed.schedule)

  // Shows (keyed by slug for quick lookup)
  const shows = ref<Show[]>(typed.shows)
  const showBySlug = computed(() => {
    const map: Record<string, Show> = {}
    for (const show of shows.value) {
      map[show.slug] = show
    }
    return map
  })

  // DJs
  const djs = ref<DJ[]>(typed.djs)
  const djBySlug = computed(() => {
    const map: Record<string, DJ> = {}
    for (const dj of djs.value) {
      map[dj.slug] = dj
    }
    return map
  })

  // Timeline
  const timeline = ref<TimelineEntry[]>(typed.timeline)
  const timelineSorted = computed(() =>
    [...timeline.value].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year
      return (a.month || 0) - (b.month || 0)
    })
  )
  const timelineDecades = computed(() => {
    const decades = new Set<number>()
    for (const entry of timeline.value) {
      decades.add(Math.floor(entry.year / 10) * 10)
    }
    return [...decades].sort()
  })

  // Campaigns
  const campaigns = ref<Campaign[]>(
    Object.values(campaignModules).map((m: any) => m.default || m)
  )
  const activeCampaign = computed<Campaign | null>(() =>
    campaigns.value.find(c => c.slug === settings.value.activeCampaign) ?? campaigns.value[0] ?? null
  )

  // Blog posts
  const posts = ref<BlogPost[]>(
    Object.values(postModules)
      .map((m: any) => m.default || m)
      .filter((p: BlogPost) => p.status === 'published')
      .sort((a: BlogPost, b: BlogPost) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      )
  )

  // History articles
  const historyArticles = ref<HistoryArticle[]>(
    Object.values(historyModules)
      .map((m: any) => m.default || m)
      .sort((a: HistoryArticle, b: HistoryArticle) => a.year - b.year)
  )
  const historyBySlug = computed(() => {
    const map: Record<string, HistoryArticle> = {}
    for (const article of historyArticles.value) {
      map[article.slug] = article
    }
    return map
  })

  // Schedule helpers
  function getScheduleForDay(day: string): ScheduleSlot[] {
    return schedule.value.days[day] ?? []
  }

  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

  function getBlocksForShow(slug: string): WeekBlock[] {
    return days.flatMap((name, day) =>
      getScheduleForDay(name)
        .filter(slot => slot.showSlug === slug)
        .map(({ startTime, endTime }) => ({ day, startTime, endTime }))
    )
  }

  // startTime and endTime cover the show's whole run, even when the schedule
  // splits it at midnight. They're empty for a show that's on around the clock.
  function getCurrentShow(): { slot: ScheduleSlot; show: Show; startTime: string; endTime: string } | null {
    const { day, time } = stationNow()
    const found = (slot: ScheduleSlot, show: Show) => ({ slot, show, ...currentRun(getBlocksForShow(show.slug), day, time) })

    const slots = getScheduleForDay(days[day])
    for (const slot of slots) {
      const show = showBySlug.value[slot.showSlug]
      if (!show) continue   // orphaned slug — skip rather than crash
      // Handle midnight-crossing shows
      if (slot.endTime === '00:00') {
        if (time >= slot.startTime) return found(slot, show)
      } else if (time >= slot.startTime && time < slot.endTime) {
        return found(slot, show)
      }
    }
    return null
  }

  // A DJ and a show can be linked from either side
  function getHosts(show: Show): DJ[] {
    return djs.value.filter(dj => show.djSlugs?.includes(dj.slug) || dj.showSlugs?.includes(show.slug))
  }
  function getShowsForDj(dj: DJ): Show[] {
    return shows.value.filter(show => dj.showSlugs?.includes(show.slug) || show.djSlugs?.includes(dj.slug))
  }

  return {
    settings,
    campaigns,
    activeCampaign,
    schedule,
    shows,
    showBySlug,
    djs,
    djBySlug,
    timeline,
    timelineSorted,
    timelineDecades,
    posts,
    historyArticles,
    historyBySlug,
    getScheduleForDay,
    getBlocksForShow,
    getCurrentShow,
    getHosts,
    getShowsForDj
  }
})
