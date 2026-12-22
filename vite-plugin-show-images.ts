import { existsSync, readdirSync, readFileSync, statSync } from 'fs'
import { extname, join, parse, resolve } from 'path'
import type { Plugin } from 'vite'

// Lets the site use whatever photos are in public/img/shows/<show-slug>/
// without anyone listing them by name. The folders are read when the site
// builds, so adding a photo to GitHub is all it takes. In dev, adding or
// removing one reloads the page.
//
//   import showImages from 'virtual:show-images'
//   showImages['solid-gold']  →  [{ src: 'img/shows/solid-gold/one.jpg', focus: 10 }, …]
//
// "focus" is which part of a tall photo shows in a wide block: 0 is the top
// edge, 50 the middle, 100 the bottom. Photos that need something other than
// the default are listed in content/photo-focus.json.

const ID = 'virtual:show-images'
const TYPES = ['.jpg', '.jpeg', '.png', '.webp', '.avif']
const BIG = 500 * 1024
const DEFAULT_FOCUS = 10

interface ShowImage { src: string; focus: number }

export default function showImages(): Plugin {
  const root = resolve(__dirname, 'public/img/shows')
  const focusFile = resolve(__dirname, 'content/photo-focus.json')

  // Entries that don't make sense fall back to the default
  function readFocus(warn: (message: string) => void) {
    const focus = new Map<string, number>()
    if (!existsSync(focusFile)) return focus
    try {
      for (const [name, value] of Object.entries(JSON.parse(readFileSync(focusFile, 'utf8')))) {
        if (typeof value === 'number' && value >= 0 && value <= 100) focus.set(name.toLowerCase(), value)
        else warn(`content/photo-focus.json: "${name}" needs a number from 0 to 100.`)
      }
    } catch {
      warn('content/photo-focus.json has a typo and was ignored. Check for a missing comma or quote.')
    }
    return focus
  }

  function read(warn: (message: string) => void) {
    const found: Record<string, ShowImage[]> = {}
    const focus = readFocus(warn)
    if (!existsSync(root)) return found
    for (const dir of readdirSync(root, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue
      // Keyed by name without the extension: photo.jpg and photo.webp are the
      // same picture, so only the smaller file is used
      const photos = new Map<string, { file: string; size: number }>()
      for (const file of readdirSync(join(root, dir.name)).sort()) {
        if (file.startsWith('.')) continue
        const where = `public/img/shows/${dir.name}/${file}`
        if (!TYPES.includes(extname(file).toLowerCase())) {
          warn(`${where} was skipped. Use a JPG, PNG, WebP, or AVIF.`)
          continue
        }
        const size = statSync(join(root, dir.name, file)).size
        const name = parse(file).name.toLowerCase()
        const twin = photos.get(name)
        if (twin) warn(`public/img/shows/${dir.name}/ has two copies of "${name}": ${twin.file} and ${file}. Only the smaller is used.`)
        if (!twin || size < twin.size) photos.set(name, { file, size })
      }
      found[dir.name] = [...photos].map(([name, { file, size }]) => {
        if (size > BIG) warn(`public/img/shows/${dir.name}/${file} is ${Math.round(size / 1024)} KB. Resize it to under 500 KB.`)
        return {
          src: `img/shows/${encodeURIComponent(dir.name)}/${encodeURIComponent(file)}`,
          focus: focus.get(`${dir.name}/${name}`.toLowerCase()) ?? DEFAULT_FOCUS,
        }
      })
    }
    return found
  }

  return {
    name: 'show-images',
    resolveId: (id) => (id === ID ? '\0' + ID : undefined),
    load(id) {
      if (id === '\0' + ID) return `export default ${JSON.stringify(read((m) => this.warn(m)))}`
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!file.startsWith(root) && file !== focusFile) return
        const mod = server.moduleGraph.getModuleById('\0' + ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.add(focusFile)
      server.watcher.on('add', refresh).on('unlink', refresh)
      server.watcher.on('change', (file) => { if (file === focusFile) refresh(file) })
    },
  }
}
