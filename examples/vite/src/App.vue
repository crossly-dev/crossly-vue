<script setup lang="ts">
import { ref } from 'vue';
import type { CatalogLoadedDetail, EmbedListing, ErrorDetail } from '@crossly/vue';

const listings = ref<EmbedListing[]>([]);
const error = ref<string | null>(null);

function onLoaded(detail: CatalogLoadedDetail) {
  listings.value = detail.listings;
}
function onError(detail: ErrorDetail) {
  error.value = detail.message;
}
</script>

<template>
  <h1>My shop</h1>

  <CrosslyCatalog :limit="12" class="shop" @loaded="onLoaded" @error="onError">
    <template #fallback><p>Loading listings…</p></template>
  </CrosslyCatalog>
  <p v-if="error" role="alert">{{ error }}</p>

  <h2>Buy directly</h2>
  <ul>
    <li v-for="l in listings.filter((x) => x.available).slice(0, 3)" :key="l.id">
      {{ l.title }}
      <CrosslyBuyButton :listing="l.id" label="Buy" @checkout="({ checkoutUrl }) => console.info(checkoutUrl)" />
    </li>
  </ul>

  <h2>Market</h2>
  <CrosslyPriceIndex slug="crossly-50" range="6m" />
</template>

<style>
.shop {
  --crossly-accent: #ff5a5f;
  --crossly-min-col: 220px;
}
</style>
