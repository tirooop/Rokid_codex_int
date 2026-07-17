import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import './styles/main.css';

const routes = [
  { path: '/', redirect: '/connect' },
  { path: '/connect', name: 'connect', component: () => import('./views/ConnectView.vue') },
  { path: '/sessions', name: 'sessions', component: () => import('./views/SessionsView.vue') },
  { path: '/chat/:id', name: 'chat', component: () => import('./views/ChatView.vue') }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

const app = createApp(App);
app.use(router);
app.mount('#app');
