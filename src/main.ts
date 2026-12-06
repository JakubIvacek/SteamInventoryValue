import { createApp, watchEffect } from 'vue'
import App from './App.vue'
import { router } from './router'
import { i18n } from './i18n'
import './styles/fonts.css'
import './style.css'

// CJK fonts are large (~100 unicode-range slices each), so their @font-face CSS loads only for zh/ja.
const cjkFonts: Record<string, () => Promise<unknown>> = {
  'zh-CN': () => import('@fontsource-variable/noto-sans-sc'),
  ja: () => import('@fontsource-variable/noto-sans-jp'),
}

watchEffect(() => {
  const locale = i18n.global.locale.value
  document.documentElement.lang = locale
  void cjkFonts[locale]?.()
})

createApp(App).use(router).use(i18n).mount('#app')
