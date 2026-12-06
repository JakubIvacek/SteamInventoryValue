import { createApp, watchEffect } from 'vue'
import App from './App.vue'
import { router } from './router'
import { i18n } from './i18n'
import './styles/fonts.css'
import './style.css'

watchEffect(() => {
  document.documentElement.lang = i18n.global.locale.value
})

createApp(App).use(router).use(i18n).mount('#app')
