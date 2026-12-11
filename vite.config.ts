import {defineConfig} from 'vite'

const proxy={'/api/forum':{target:'http://127.0.0.1:8787',changeOrigin:false}}
export default defineConfig({server:{proxy},preview:{proxy}})
