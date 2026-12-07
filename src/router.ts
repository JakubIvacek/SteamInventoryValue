import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  // Back/forward restores the position; a new page starts at the top. Switching game tabs keeps the scroll.
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    return to.name !== from.name ? { top: 0 } : false
  },
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/inventory/:steamid/:appid', name: 'inventory', component: () => import('./views/InventoryView.vue') },
    { path: '/privacy', name: 'privacy', component: () => import('./views/PrivacyView.vue') },
    { path: '/terms', name: 'terms', component: () => import('./views/TermsView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue') },
  ],
})
