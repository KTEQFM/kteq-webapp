import showImages from 'virtual:show-images'

export interface ShowPhoto {
  src: string
  focus: number // 0 shows the top of the photo in wide blocks, 100 the bottom
}

function shuffled(slug: string): ShowPhoto[] {
  const deck = (showImages[slug] ?? []).map(({ src, focus }) => ({ src: import.meta.env.BASE_URL + src, focus }))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

// One random photo for a show, or undefined if it has none
export function randomShowPhoto(slug: string): ShowPhoto | undefined {
  return shuffled(slug)[0]
}

export interface PhotoSpot {
  id: string
  slug: string
  col: number
  row: number
}

// Picks a photo for every block on a grid. No photo is used twice as long as
// the show has at least as many photos as blocks. When it doesn't, the repeats
// are kept as far apart as they'll go.
export function dealShowPhotos(spots: PhotoSpot[]): Record<string, ShowPhoto> {
  const dealt: Record<string, ShowPhoto> = {}
  const decks: Record<string, { photo: ShowPhoto; used: PhotoSpot[] }[]> = {}

  for (const spot of spots) {
    const deck = (decks[spot.slug] ??= shuffled(spot.slug).map((photo) => ({ photo, used: [] })))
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
