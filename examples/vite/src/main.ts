import { createApp } from 'vue';
import { CrosslyPlugin } from '@crossly/vue';
import App from './App.vue';

// A publishable key is public by design: it can read your active listings and start a checkout, nothing else.
// Mint one in Crossly → Settings → Embeds.
createApp(App).use(CrosslyPlugin, { pk: import.meta.env.VITE_CROSSLY_PK }).mount('#app');
