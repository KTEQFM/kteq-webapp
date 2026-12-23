import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './assets/css/main.css'

// After a new deploy, a tab left open on an older version asks for page files
// that no longer exist, and links silently stop working. When that happens,
// reload once to pick up the current version. The 10-second window stops a
// reload loop if the files are missing for another reason.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('kteq-reloaded-at') || 0)
  if (Date.now() - last < 10_000) return
  sessionStorage.setItem('kteq-reloaded-at', String(Date.now()))
  event.preventDefault()
  window.location.reload()
})

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.mount('#app')
