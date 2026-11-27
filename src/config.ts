import { inject, provide, type InjectionKey } from 'vue';

export interface CrosslyConfig {
  /** Publishable key (`crossly_pk_live_…` / `crossly_pk_test_…`). Public by design. */
  pk?: string;
  /** Override the API base (the embed's `api` attribute). Defaults to `https://crossly.net/api`. For testing. */
  api?: string;
}

/** Injection key for the default `pk` / `api`. Provide a `reactive()` object to change them at runtime. */
export const CROSSLY_CONFIG: InjectionKey<CrosslyConfig> = Symbol('crossly-config');

/** Provide a default `pk` / `api` to every Crossly component in this component's subtree. */
export function provideCrossly(config: CrosslyConfig): void {
  provide(CROSSLY_CONFIG, config);
}

/** The nearest provided config, or `{}`. */
export function useCrosslyConfig(): CrosslyConfig {
  return inject(CROSSLY_CONFIG, {});
}
