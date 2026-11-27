import type { App, Plugin } from 'vue';
import { CrosslyBuyButton, CrosslyCatalog, CrosslyPriceIndex, CrosslyPriceMark } from './components.js';
import { CROSSLY_CONFIG, type CrosslyConfig } from './config.js';

export { CrosslyBuyButton, CrosslyCatalog, CrosslyPriceIndex, CrosslyPriceMark } from './components.js';
export { CROSSLY_CONFIG, provideCrossly, useCrosslyConfig } from './config.js';
export type { CrosslyConfig } from './config.js';
export { CROSSLY_TAGS, isCrosslyDefined, loadCrosslyElements } from './loader.js';
export type { CrosslyTag } from './loader.js';
export type {
  CatalogLoadedDetail,
  CheckoutDetail,
  CrosslyEventMap,
  CrosslyRange,
  EmbedIndexWidget,
  EmbedListing,
  EmbedMarkWidget,
  ErrorDetail,
  IndexLoadedDetail,
  MarkLoadedDetail,
} from './types.js';

export interface CrosslyPluginOptions extends CrosslyConfig {
  /** Register `CrosslyCatalog`, `CrosslyBuyButton`, `CrosslyPriceIndex`, `CrosslyPriceMark` globally. Default `true`. */
  components?: boolean;
}

/**
 * `app.use(CrosslyPlugin, { pk })`: provides the default publishable key to
 * every Crossly component and (by default) registers them globally.
 */
export const CrosslyPlugin: Plugin<[CrosslyPluginOptions?]> = {
  install(app: App, options: CrosslyPluginOptions = {}) {
    const { components = true, ...config } = options;
    app.provide(CROSSLY_CONFIG, config);
    if (components) {
      app.component('CrosslyCatalog', CrosslyCatalog);
      app.component('CrosslyBuyButton', CrosslyBuyButton);
      app.component('CrosslyPriceIndex', CrosslyPriceIndex);
      app.component('CrosslyPriceMark', CrosslyPriceMark);
    }
  },
};

declare module 'vue' {
  export interface GlobalComponents {
    CrosslyCatalog: typeof CrosslyCatalog;
    CrosslyBuyButton: typeof CrosslyBuyButton;
    CrosslyPriceIndex: typeof CrosslyPriceIndex;
    CrosslyPriceMark: typeof CrosslyPriceMark;
  }
}
