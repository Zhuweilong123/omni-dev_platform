import {defineConfig} from 'vite'

const proxy={'/api/forum':{target:'http://127.0.0.1:8787',changeOrigin:false}}
export default defineConfig({
  // Portal routes use the hash. Missing static pages should return 404.
  appType:'mpa',
  server:{proxy},
  preview:{proxy}
})
