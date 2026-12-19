/**
 * The map boundary. ADR-008 says a map is a provider adapter, so the page asks for
 * a provider and never knows whose tiles it gets. Two implementations exist:
 *
 *   - NullMapProvider: no key configured. No basemap, no network, no crash — the
 *     page keeps its district list, which is the honest fallback.
 *   - AmapProvider: 高德 JS API 2.0. Free tier needs a key plus a security code
 *     (安全密钥) and a domain whitelist; the key is necessarily visible in the
 *     bundle, which is why it is injected at build time and never committed.
 *
 * Coordinates are converted exactly once, here, on the way into the provider.
 */
import { toProviderDatum, type Datum, type LatLng } from "./coords.ts";

export type MapMarkerInput = { id: string; point: LatLng; label: string; tone: string };

export interface MapHandle {
  destroy(): void;
}

export interface MapProvider {
  readonly id: "none" | "amap";
  readonly hasBasemap: boolean;
  mount(
    container: HTMLElement,
    markers: MapMarkerInput[],
    onPick: (id: string) => void,
  ): Promise<MapHandle | null>;
}

export type ProviderConfig = {
  key: string;
  securityCode: string;
  datum: Datum;
};

/** Build-time configuration. Unknown or empty values mean "no basemap", never a guess. */
export function readProviderConfig(env: Record<string, unknown>): ProviderConfig {
  const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
  const datum = text(env.VITE_AMAP_DATUM) === "gcj02" ? "gcj02" : "wgs84";
  return {
    key: text(env.VITE_AMAP_KEY),
    securityCode: text(env.VITE_AMAP_SECURITY_CODE),
    datum,
  };
}

class NullMapProvider implements MapProvider {
  readonly id = "none" as const;
  readonly hasBasemap = false;

  mount(): Promise<null> {
    return Promise.resolve(null);
  }
}

type AmapGlobal = {
  Map: new (
    container: HTMLElement,
    options: Record<string, unknown>,
  ) => {
    add(value: unknown): void;
    setFitView(): void;
    destroy(): void;
  };
  Marker: new (options: Record<string, unknown>) => {
    on(event: string, handler: () => void): void;
  };
};

function amapGlobal(): AmapGlobal | null {
  const scope = globalThis as unknown as { AMap?: AmapGlobal };
  return scope.AMap ?? null;
}

function loadScript(key: string, securityCode: string): Promise<void> {
  const doc = document;
  const existing = doc.querySelector<HTMLScriptElement>("script[data-petaccess-map]");
  if (existing) return Promise.resolve();
  const scope = globalThis as unknown as { _AMapSecurityConfig?: { securityJsCode: string } };
  if (securityCode) scope._AMapSecurityConfig = { securityJsCode: securityCode };
  return new Promise((resolve, reject) => {
    const script = doc.createElement("script");
    script.dataset.petaccessMap = "true";
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("地图服务加载失败：检查 key 与域名白名单"));
    doc.head.appendChild(script);
  });
}

class AmapProvider implements MapProvider {
  readonly id = "amap" as const;
  readonly hasBasemap = true;

  private readonly config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  async mount(
    container: HTMLElement,
    markers: MapMarkerInput[],
    onPick: (id: string) => void,
  ): Promise<MapHandle | null> {
    await loadScript(this.config.key, this.config.securityCode);
    const AMap = amapGlobal();
    if (!AMap) return null;

    const points = markers.map((marker) => ({
      ...marker,
      point: toProviderDatum(marker.point, this.config.datum),
    }));
    const center = points[0]?.point ?? { lat: 22.54, lng: 114.06 };
    const map = new AMap.Map(container, { zoom: 12, center: [center.lng, center.lat] });

    for (const item of points) {
      const marker = new AMap.Marker({
        position: [item.point.lng, item.point.lat],
        title: item.label,
        anchor: "bottom-center",
      });
      marker.on("click", () => onPick(item.id));
      map.add(marker);
    }
    if (points.length > 1) map.setFitView();
    return { destroy: () => map.destroy() };
  }
}

/** One place that decides which provider this build gets. */
export function createMapProvider(config: ProviderConfig): MapProvider {
  return config.key ? new AmapProvider(config) : new NullMapProvider();
}

const env =
  (import.meta as unknown as { env?: Record<string, unknown> }).env ??
  (globalThis as unknown as { process?: { env?: Record<string, unknown> } }).process?.env ??
  {};

export const mapProvider: MapProvider = createMapProvider(readProviderConfig(env));
