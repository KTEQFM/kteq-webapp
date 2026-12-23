import showImages from 'virtual:show-images'
import showsData from '@content/shows.json'

export interface ShowPhoto {
  src: string
  focus: number // 0 shows the top of the photo in wide blocks, 100 the bottom
}

// Where a show's art comes from, in order:
//   1. its own folder, public/img/shows/<slug>/
//   2. the picture in its Image field (Admin → Shows)
//   3. the station's shared art, public/img/shows/default/
// The name matters when dealing: shows on shared art draw from the same deck.
function artFor(slug: string): { name: string; photos: ShowPhoto[] } {
  if (!slug) return { name: '', photos: [] }
  const folder = (name: string) =>
    (showImages[name] ?? []).map(({ src, focus }) => ({ src: import.meta.env.BASE_URL + src, focus }))

  const own = folder(slug)
  if (own.length) return { name: slug, photos: own }
  const image = (showsData.shows as unknown as { slug: string; image?: string }[]).find((s) => s.slug === slug)?.image
  if (image) return { name: slug, photos: [{ src: image, focus: 30 }] }
  return { name: 'default', photos: folder('default') }
}

function shuffled(photos: ShowPhoto[]): ShowPhoto[] {
  const deck = [...photos]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

// One random photo for a show, or undefined if there's no art at all
export function randomShowPhoto(slug: string): ShowPhoto | undefined {
  return shuffled(artFor(slug).photos)[0]
}

export interface PhotoSpot {
  id: string
  slug: string
  col: number
  row: number
}

// Picks a photo for every block on a grid. No photo is used twice as long as
// there are at least as many photos as blocks. When there aren't, the repeats
// are kept as far apart as they'll go.
export function dealShowPhotos(spots: PhotoSpot[]): Record<string, ShowPhoto> {
  const dealt: Record<string, ShowPhoto> = {}
  const decks: Record<string, { photo: ShowPhoto; used: PhotoSpot[] }[]> = {}

  for (const spot of spots) {
    const art = artFor(spot.slug)
    const deck = (decks[art.name] ??= shuffled(art.photos).map((photo) => ({ photo, used: [] })))
    if (!deck.length) continue

    // How close is this photo's nearest other copy? Infinity if it's unused.
    const distance = (used: PhotoSpot[]) =>
      Math.min(...used.map((u) => Math.hypot(u.col - spot.col, u.row - spot.row)))

    let best = deck[0]
    for (const card of deck) if (distance(card.used) > distance(best.used)) best = card
    best.used.push(spot)
    dealt[spot.id] = best.photo
  }
  return dealt
}
