/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module '@content/*.json' {
  const value: any
  export default value
}

// Built by vite-plugin-show-images.ts from the folders in public/img/shows/
declare module 'virtual:show-images' {
  const images: Record<string, { src: string; focus: number }[]>
  export default images
}
