import {
  defineComponent,
  h,
  onMounted,
  ref,
  shallowRef,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from 'vue';
import { useCrosslyConfig } from './config.js';
import { loadCrosslyElements, type CrosslyTag } from './loader.js';
import type {
  CatalogLoadedDetail,
  CheckoutDetail,
  CrosslyRange,
  ErrorDetail,
  IndexLoadedDetail,
  MarkLoadedDetail,
} from './types.js';

type Attrs = Record<string, string | number | null | undefined>;

function stringAttrs(attrs: Attrs): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === '') continue;
    out[name] = String(value);
  }
  return out;
}

function syncAttr(el: Element, name: string, value: string | undefined): void {
  if (value === undefined || value === '') {
    if (el.hasAttribute(name)) el.removeAttribute(name);
  } else if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

const baseProps = {
  /** Publishable key. Falls back to the provided config (plugin / `provideCrossly`). */
  pk: String,
  /** Override the API base. For testing. */
  api: String,
} as const;

type FallbackSlots = SlotsType<{ fallback?: () => VNode[] }>;

interface Spec {
  tag: CrosslyTag;
  /** Rendered by Vue, so they are set before the element is inserted. */
  attrs: () => Attrs;
  /**
   * Attributes Vue cannot render: `key` is reserved by the vdom. Set right
   * after insertion, in the same flush (before paint). The element's first pass
   * sees it missing and makes no request; this then triggers the one load.
   */
  imperative?: () => Record<string, string | undefined>;
  /** DOM event name → emitter. */
  events: Record<string, (detail: never, event: CustomEvent<never>) => void>;
  onError: (detail: ErrorDetail, event: CustomEvent<ErrorDetail>) => void;
  pk: () => string | undefined;
  api: () => string | undefined;
}

function useCrosslyElement(spec: Spec, attrs: Record<string, unknown>, slots: { fallback?: () => VNode[] }) {
  const config = useCrosslyConfig();
  const ready = ref(false);
  const el = shallowRef<HTMLElement | null>(null);

  onMounted(() => {
    loadCrosslyElements().then(
      () => {
        ready.value = true;
      },
      (err: unknown) => {
        const detail: ErrorDetail = {
          message: err instanceof Error ? err.message : 'Could not load the Crossly embed.',
        };
        spec.onError(detail, new CustomEvent('crossly:error', { detail }));
      },
    );
  });

  if (spec.imperative) {
    const imperative = spec.imperative;
    watch(
      [el, imperative],
      ([node, values]) => {
        if (!node) return;
        for (const [name, value] of Object.entries(values)) syncAttr(node, name, value);
      },
      { flush: 'sync' },
    );
  }

  watch(
    el,
    (node, _old, onCleanup) => {
      if (!node) return;
      const listeners = [...Object.keys(spec.events), 'crossly:error'].map((name) => {
        const listener = (event: Event) => {
          if (event.target !== node) return;
          const custom = event as CustomEvent<never>;
          if (name === 'crossly:error') spec.onError(custom.detail, custom);
          else spec.events[name]?.(custom.detail, custom);
        };
        node.addEventListener(name, listener);
        return [name, listener] as const;
      });
      onCleanup(() => {
        for (const [name, listener] of listeners) node.removeEventListener(name, listener);
      });
    },
    { flush: 'sync' },
  );

  return () => {
    if (!ready.value) return slots.fallback?.();
    return h(spec.tag, {
      ...attrs,
      ref: el,
      ...stringAttrs({
        pk: spec.pk() ?? config.pk,
        api: spec.api() ?? config.api,
        ...spec.attrs(),
      }),
    });
  };
}

/** `<crossly-catalog>`: the seller's active listings as a responsive grid. */
export const CrosslyCatalog = defineComponent({
  name: 'CrosslyCatalog',
  inheritAttrs: false,
  props: {
    ...baseProps,
    /** How many listings to show, 1–48. The API defaults to 12. */
    limit: [Number, String] as PropType<number | string>,
    /** Free-text filter over title and brand. See the README for the proof-of-work caveat. */
    q: String,
  },
  emits: {
    /** `crossly:loaded` */
    loaded: (_detail: CatalogLoadedDetail, _event: CustomEvent<CatalogLoadedDetail>) => true,
    /** `crossly:error` */
    error: (_detail: ErrorDetail, _event: CustomEvent<ErrorDetail>) => true,
  },
  slots: Object as FallbackSlots,
  setup(props, { emit, attrs, slots }) {
    return useCrosslyElement(
      {
        tag: 'crossly-catalog',
        pk: () => props.pk,
        api: () => props.api,
        attrs: () => ({ limit: props.limit, q: props.q }),
        events: {
          'crossly:loaded': (d: CatalogLoadedDetail, e: CustomEvent<CatalogLoadedDetail>) => emit('loaded', d, e),
        } as Spec['events'],
        onError: (d, e) => emit('error', d, e),
      },
      attrs,
      slots,
    );
  },
});

/** `<crossly-buy-button>`: starts a Crossly-hosted checkout. It never takes payment details on your page. */
export const CrosslyBuyButton = defineComponent({
  name: 'CrosslyBuyButton',
  inheritAttrs: false,
  props: {
    ...baseProps,
    /** The listing id. */
    listing: { type: String, required: true },
    /** Units to buy. Default 1 (the API accepts 1–10). */
    quantity: [Number, String] as PropType<number | string>,
    /** Button text. Default "Buy now". */
    label: String,
    /** `_self` (default) navigates this tab; anything else is passed to `window.open`. */
    target: String as PropType<'_self' | '_blank' | (string & {})>,
  },
  emits: {
    /** `crossly:checkout`: fired just before navigation. Not cancellable in @crossly/embed 0.1.0. */
    checkout: (_detail: CheckoutDetail, _event: CustomEvent<CheckoutDetail>) => true,
    /** `crossly:error` */
    error: (_detail: ErrorDetail, _event: CustomEvent<ErrorDetail>) => true,
  },
  slots: Object as FallbackSlots,
  setup(props, { emit, attrs, slots }) {
    return useCrosslyElement(
      {
        tag: 'crossly-buy-button',
        pk: () => props.pk,
        api: () => props.api,
        attrs: () => ({
          listing: props.listing,
          quantity: props.quantity,
          label: props.label,
          target: props.target,
        }),
        events: {
          'crossly:checkout': (d: CheckoutDetail, e: CustomEvent<CheckoutDetail>) => emit('checkout', d, e),
        } as Spec['events'],
        onError: (d, e) => emit('error', d, e),
      },
      attrs,
      slots,
    );
  },
});

/** `<crossly-index>`: a Crossly Vault Markets index level with its quality, n and as-of date. */
export const CrosslyPriceIndex = defineComponent({
  name: 'CrosslyPriceIndex',
  inheritAttrs: false,
  props: {
    ...baseProps,
    /** The index slug, e.g. `crossly-50`. */
    slug: { type: String, required: true },
    /** Sparkline history. Default `1y`. */
    range: String as PropType<CrosslyRange>,
  },
  emits: {
    loaded: (_detail: IndexLoadedDetail, _event: CustomEvent<IndexLoadedDetail>) => true,
    error: (_detail: ErrorDetail, _event: CustomEvent<ErrorDetail>) => true,
  },
  slots: Object as FallbackSlots,
  setup(props, { emit, attrs, slots }) {
    return useCrosslyElement(
      {
        tag: 'crossly-index',
        pk: () => props.pk,
        api: () => props.api,
        attrs: () => ({ slug: props.slug, range: props.range }),
        events: {
          'crossly:loaded': (d: IndexLoadedDetail, e: CustomEvent<IndexLoadedDetail>) => emit('loaded', d, e),
        } as Spec['events'],
        onError: (d, e) => emit('error', d, e),
      },
      attrs,
      slots,
    );
  },
});

/** `<crossly-mark>`: one Vault Markets market's mark, with its quality, 30-day trades and as-of date. */
export const CrosslyPriceMark = defineComponent({
  name: 'CrosslyPriceMark',
  inheritAttrs: false,
  props: {
    ...baseProps,
    /** The market's book key, `<variantId>:<condition>:<grade>`. Becomes the element's `key` attribute. */
    bookKey: { type: String, required: true },
    /** Sparkline history. Default `1y`. */
    range: String as PropType<CrosslyRange>,
  },
  emits: {
    loaded: (_detail: MarkLoadedDetail, _event: CustomEvent<MarkLoadedDetail>) => true,
    error: (_detail: ErrorDetail, _event: CustomEvent<ErrorDetail>) => true,
  },
  slots: Object as FallbackSlots,
  setup(props, { emit, attrs, slots }) {
    return useCrosslyElement(
      {
        tag: 'crossly-mark',
        pk: () => props.pk,
        api: () => props.api,
        attrs: () => ({ range: props.range }),
        imperative: () => ({ key: props.bookKey || undefined }),
        events: {
          'crossly:loaded': (d: MarkLoadedDetail, e: CustomEvent<MarkLoadedDetail>) => emit('loaded', d, e),
        } as Spec['events'],
        onError: (d, e) => emit('error', d, e),
      },
      attrs,
      slots,
    );
  },
});
