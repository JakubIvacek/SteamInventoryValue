<script setup lang="ts">
import LegalPage from '../components/LegalPage.vue'
import { GITHUB_ISSUES_URL, LEGAL_EFFECTIVE } from '../config'
</script>

<template>
  <LegalPage caption="STEAM INVENTORY VALUE" title="Terms of Use" :effective="LEGAL_EFFECTIVE">
    <h2>What Steam Inventory Value is</h2>
    <p>Steam Inventory Value is an unofficial, fan-made tool that estimates what a public Steam inventory is worth. It is not created, sponsored or endorsed by Valve Corporation or Skinport. Steam, Counter-Strike 2, Dota 2, Team Fortress 2 and related trademarks belong to Valve Corporation; Rust belongs to Facepunch Studios.</p>

    <h2>Where the data comes from</h2>
    <p>Profiles and inventories come from Steam. Prices are Skinport's suggested prices in euros, refreshed every few hours, and are converted to other currencies at European Central Bank rates from Frankfurter. The app only displays this data. It does not guarantee that it is accurate, complete or available; if Steam or Skinport is slow or down, the app can't do anything about it.</p>

    <h2>Estimates only</h2>
    <p>The total is an estimate. It is not what the Steam Community Market, a trade or a sale would actually get you. Some items have no price, and some are priced approximately (for example Doppler phases or Unusual effects).</p>

    <h2>Fair use</h2>
    <p>Lookups are rate limited and Steam allows only a few fresh inventory requests per minute for everyone together. Please don't automate or scrape the app or its API.</p>

    <h2>No warranty</h2>
    <p>The app is provided "as is", free of charge, without any warranty. It is not financial advice, and it should not be your only source for trading or other money decisions.</p>

    <h2>Contact</h2>
    <p>Questions, bugs or suggestions belong on GitHub: <a :href="GITHUB_ISSUES_URL" target="_blank" rel="noopener noreferrer">open an issue</a>.</p>
  </LegalPage>
</template>
