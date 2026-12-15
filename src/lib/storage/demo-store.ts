import channelRulesData from '../../data/channel-rules.json';
import kloterCatalogData from '../../data/kloter-catalog.json';
import skuPresetsData from '../../data/sku-presets.json';
import type {
  ChannelId,
  ChannelRule,
  KloterBatch,
  SkuInput,
  SkuPreset,
} from '../core/types';

export const STORAGE_KEY = 'labamax_v1';

export const SKU_PRESETS: readonly SkuPreset[] = skuPresetsData as SkuPreset[];

export function getDefaultChannelRules(): ChannelRule[] {
  return (channelRulesData as ChannelRule[]).map((rule) => ({
    ...rule,
    fees: rule.fees.map((fee) => ({ ...fee })),
  }));
}

export function getDefaultKloters(): KloterBatch[] {
  return (kloterCatalogData as KloterBatch[]).map((batch) => ({
    ...batch,
    participants: batch.participants.map((p) => ({ ...p })),
  }));
}

export interface LabamaxState {
  activePresetId: string;
  sku: SkuInput;
  baselineSku: SkuInput;
  referencePriceRp: number;
  channelRules: ChannelRule[];
  kloters: KloterBatch[];
  selectedSimChannelId: ChannelId;
}

const memoryStorage = new Map<string, string>();

function readRawStorage(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fall back to in-memory storage when localStorage is blocked
  }
  return memoryStorage.get(key) ?? null;
}

function writeRawStorage(key: string, value: string): void {
  memoryStorage.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Keep in-memory fallback when localStorage quota or security blocks writes
  }
}

function removeRawStorage(key: string): void {
  memoryStorage.delete(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage removal failure
  }
}

export function getDefaultState(): LabamaxState {
  const defaultPreset = SKU_PRESETS[0];
  return {
    activePresetId: defaultPreset.id,
    sku: { ...defaultPreset.sku, activeKloterApplied: null },
    baselineSku: { ...defaultPreset.sku, activeKloterApplied: null },
    referencePriceRp: defaultPreset.referencePriceRp,
    channelRules: getDefaultChannelRules(),
    kloters: getDefaultKloters(),
    selectedSimChannelId: 'tokopedia',
  };
}

function isValidState(value: unknown): value is Partial<LabamaxState> & {
  activePresetId: string;
  referencePriceRp: number;
  sku: SkuInput;
  channelRules: ChannelRule[];
} {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Partial<LabamaxState>;
  return (
    typeof obj.activePresetId === 'string' &&
    typeof obj.referencePriceRp === 'number' &&
    Boolean(obj.sku) &&
    typeof obj.sku?.hargaJual === 'number' &&
    typeof obj.sku?.hppBahan === 'number' &&
    Array.isArray(obj.channelRules) &&
    obj.channelRules.length >= 3
  );
}

export function loadState(): LabamaxState {
  const raw = readRawStorage(STORAGE_KEY);
  if (!raw) {
    return getDefaultState();
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isValidState(parsed)) {
      const defaults = getDefaultState();
      return {
        activePresetId: parsed.activePresetId,
        sku: {
          ...parsed.sku,
          activeKloterApplied: parsed.sku.activeKloterApplied ?? null,
        },
        baselineSku: parsed.baselineSku
          ? { ...parsed.baselineSku, activeKloterApplied: null }
          : { ...parsed.sku, activeKloterApplied: null },
        referencePriceRp: parsed.referencePriceRp,
        channelRules: parsed.channelRules,
        kloters:
          Array.isArray(parsed.kloters) && parsed.kloters.length > 0
            ? parsed.kloters
            : defaults.kloters,
        selectedSimChannelId: parsed.selectedSimChannelId ?? 'tokopedia',
      };
    }
  } catch {
    // Corrupted JSON falls back cleanly to default state
  }
  return getDefaultState();
}

export function saveState(state: LabamaxState): void {
  try {
    writeRawStorage(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Safe no-op
  }
}

export function resetDemo(): LabamaxState {
  removeRawStorage(STORAGE_KEY);
  const fresh = getDefaultState();
  saveState(fresh);
  return fresh;
}
