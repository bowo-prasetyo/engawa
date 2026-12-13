import { createRouter, createWebHashHistory } from 'vue-router'
import ThresholdView from './views/ThresholdView.vue'
import JournalView from './views/JournalView.vue'
import TeaHouseView from './views/TeaHouseView.vue'
import CommonsView from './views/CommonsView.vue'
import SupportView from './views/SupportView.vue'
import AboutView from './views/AboutView.vue'
import NotFoundView from './views/NotFoundView.vue'

// Hash history works on GitHub Pages without server-side rewrites.
export const routes = [
  { path: '/', component: ThresholdView, meta: { title: 'nav.threshold' } },
  { path: '/journal', component: JournalView, meta: { title: 'journal.title' } },
  { path: '/teahouse', component: TeaHouseView, meta: { title: 'teahouse.title' } },
  { path: '/commons', component: CommonsView, meta: { title: 'commons.title' } },
  { path: '/support', component: SupportView, meta: { title: 'support.title' } },
  { path: '/about', component: AboutView, meta: { title: 'about.title' } },
  { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'notFound.title' } },
]

export function createAppRouter() {
  return createRouter({
    history: createWebHashHistory(),
    routes,
    scrollBehavior: () => ({ top: 0 }),
  })
}
