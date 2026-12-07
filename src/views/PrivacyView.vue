<script setup lang="ts">
import LegalPage from '../components/LegalPage.vue'
import { GITHUB_ISSUES_URL, LEGAL_EFFECTIVE } from '../config'
</script>

<template>
  <LegalPage caption="STEAM INVENTORY VALUE" title="Privacy Policy" :effective="LEGAL_EFFECTIVE">
    <h2>No account, no cookies</h2>
    <p>Steam Inventory Value has no sign-up or login, and it sets no cookies. You never give it your Steam password or connect your Steam account.</p>

    <h2>What happens when you look up a profile</h2>
    <p>The profile you enter (a link, a custom name or a SteamID64) is sent to our API. The API asks Steam for that profile and its inventory, prices the items and sends the result back to your browser. Only public Steam profiles and inventories can be looked up.</p>

    <h2>What our server keeps</h2>
    <p>The API runs on Vercel and keeps a cache in a Supabase database. It stores:</p>
    <ul>
      <li>public Steam data it already fetched, so repeat lookups don't hit Steam again: the inventory item list for up to 6 hours, and the public profile name and avatar, and which SteamID a custom profile name belongs to, for up to 7 days;</li>
      <li>for rate limiting, a salted one-way hash of your IP address with a request count, deleted after one day. Your IP address itself is not stored;</li>
      <li>item prices and exchange rates, which contain nothing about you.</li>
    </ul>
    <p>Finished responses are also cached by Vercel's network for a few minutes. Like any web host, Vercel processes your IP address to deliver the site to you.</p>

    <h2>What is stored in your browser</h2>
    <p>The app keeps three settings in your browser's localStorage: your language, your currency and the game you picked last. They stay in your browser and you can clear them any time by clearing site data.</p>

    <h2>Analytics</h2>
    <p>The site uses Vercel Web Analytics to count page views. It records the page, the referring site, your country and your browser and device type. It uses no cookies, does not follow you across other sites, and cannot tell who you are.</p>

    <h2>Requests to other sites</h2>
    <p>Item images and profile avatars load in your browser straight from Steam's image servers. Fonts are served from this site. Prices are fetched by our server from Skinport and exchange rates from Frankfurter (European Central Bank rates); nothing about you is sent to either.</p>

    <h2>Contact</h2>
    <p>Privacy questions belong on GitHub: <a :href="GITHUB_ISSUES_URL" target="_blank" rel="noopener noreferrer">open an issue</a>.</p>
  </LegalPage>
</template>
