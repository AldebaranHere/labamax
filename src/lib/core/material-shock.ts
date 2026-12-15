import { calculateChannelMargin } from './channel-fees';
import type {
  ChannelRule,
  GuardrailStatus,
  IngredientId,
  IngredientSpec,
  KloterBatch,
  LinkedMenuSku,
  MaterialShockItemResult,
  MaterialShockReport,
  SkuInput,
} from './types';

export const SHARED_INGREDIENTS: readonly IngredientSpec[] = [
  {
    id: 'susu_uht',
    label: 'Susu UHT Full Cream',
    satuan: 'porsi',
    linkedKloterId: null,
  },
  {
    id: 'biji_kopi',
    label: 'Biji Kopi House Blend',
    satuan: 'porsi',
    linkedKloterId: 'kloter-biji-kopi-semarang-selatan',
  },
  {
    id: 'cup_sablon',
    label: 'Cup Sablon 16oz + Tutup',
    satuan: 'pcs',
    linkedKloterId: 'kloter-cup-sablon-tembalang',
  },
  {
    id: 'gula_aren',
    label: 'Gula Aren Cair Organik',
    satuan: 'porsi',
    linkedKloterId: null,
  },
];

export const LINKED_UMKM_MENU: readonly LinkedMenuSku[] = [
  {
    id: 'kopi-susu-gula-aren',
    namaMenu: 'Kopi Susu Gula Aren 250ml',
    hargaJual: 28000,
    diskonPromoPct: 10,
    otherCostRp: 2000,
    ingredients: {
      susu_uht: 4500,
      biji_kopi: 4500,
      gula_aren: 2500,
      cup_sablon: 2500,
    },
  },
  {
    id: 'matcha-latte',
    namaMenu: 'Matcha Latte 250ml',
    hargaJual: 30000,
    diskonPromoPct: 10,
    otherCostRp: 8500,
    ingredients: {
      susu_uht: 5500,
      cup_sablon: 2500,
    },
  },
  {
    id: 'es-kopi-klepon',
    namaMenu: 'Es Kopi Klepon',
    hargaJual: 32000,
    diskonPromoPct: 15,
    otherCostRp: 3500,
    ingredients: {
      susu_uht: 4000,
      biji_kopi: 4500,
      gula_aren: 3500,
      cup_sablon: 2500,
    },
  },
  {
    id: 'iced-americano',
    namaMenu: 'Iced Americano',
    hargaJual: 22000,
    diskonPromoPct: 5,
    otherCostRp: 1500,
    ingredients: {
      biji_kopi: 5000,
      cup_sablon: 2500,
    },
  },
  {
    id: 'croissant-kopi-bundling',
    namaMenu: 'Croissant + Kopi Bundling',
    hargaJual: 48000,
    diskonPromoPct: 15,
    otherCostRp: 15500,
    ingredients: {
      susu_uht: 4500,
      biji_kopi: 4500,
      gula_aren: 2000,
      cup_sablon: 2500,
    },
  },
];

function statusSeverity(status: GuardrailStatus): number {
  if (status === 'RUGI_KRITIS') return 2;
  if (status === 'MARGIN_TIPIS') return 1;
  return 0;
}

export interface MaterialShockOptions {
  targetMarginPct?: number;
  kloters?: KloterBatch[];
  menu?: readonly LinkedMenuSku[];
}

export function simulateMaterialShock(
  rawShocks: Partial<Record<IngredientId, number>>,
  channelRule: ChannelRule,
  options: MaterialShockOptions = {}
): MaterialShockReport {
  const targetMarginPct = options.targetMarginPct ?? 20;
  const menu = options.menu ?? LINKED_UMKM_MENU;

  const shocks: Record<IngredientId, number> = {
    susu_uht: Math.max(0, rawShocks.susu_uht ?? 0),
    biji_kopi: Math.max(0, rawShocks.biji_kopi ?? 0),
    cup_sablon: Math.max(0, rawShocks.cup_sablon ?? 0),
    gula_aren: Math.max(0, rawShocks.gula_aren ?? 0),
  };

  const items: MaterialShockItemResult[] = menu.map((entry) => {
    let baseHpp = Math.round(entry.otherCostRp);
    let shockedHpp = Math.round(entry.otherCostRp);

    for (const ing of SHARED_INGREDIENTS) {
      const weight = Math.round(entry.ingredients[ing.id] ?? 0);
      if (weight <= 0) continue;
      baseHpp += weight;
      shockedHpp += Math.round(weight * (1 + shocks[ing.id] / 100));
    }

    const baseSku: SkuInput = {
      name: entry.namaMenu,
      category: 'F&B',
      hppBahan: baseHpp,
      biayaKemasan: 0,
      biayaOperasionalUnit: 0,
      hargaJual: entry.hargaJual,
      diskonPromoPct: entry.diskonPromoPct,
      kenaikanBahanPct: 0,
      targetMarginPct,
      bundleQty: 1,
      sapaUmkmVerified: false,
      enableFoodChannel: channelRule.isFoodChannel,
    };

    const shockedSku: SkuInput = {
      ...baseSku,
      hppBahan: shockedHpp,
    };

    const baseEval = calculateChannelMargin(baseSku, channelRule);
    const shockedEval = calculateChannelMargin(shockedSku, channelRule);

    const breached =
      statusSeverity(shockedEval.status) > statusSeverity(baseEval.status);

    return {
      id: entry.id,
      namaMenu: entry.namaMenu,
      hargaJual: entry.hargaJual,
      diskonPromoPct: entry.diskonPromoPct,
      baseHpp,
      shockedHpp,
      hppDeltaRp: shockedHpp - baseHpp,
      baseLabaBersih: baseEval.labaBersih,
      shockedLabaBersih: shockedEval.labaBersih,
      baseMarginPct: baseEval.marginPct,
      shockedMarginPct: shockedEval.marginPct,
      marginDeltaPct: Number(
        (shockedEval.marginPct - baseEval.marginPct).toFixed(2)
      ),
      baseStatus: baseEval.status,
      shockedStatus: shockedEval.status,
      breached,
      hargaAmanBaruRp: shockedEval.hargaAmanMinimum,
    };
  });

  const availableKloterIds = options.kloters
    ? new Set(options.kloters.map((k) => k.id))
    : null;

  const recommendedKloterIds: string[] = [];
  for (const ing of SHARED_INGREDIENTS) {
    if (shocks[ing.id] > 0 && ing.linkedKloterId) {
      if (!availableKloterIds || availableKloterIds.has(ing.linkedKloterId)) {
        recommendedKloterIds.push(ing.linkedKloterId);
      }
    }
  }

  return {
    channelId: channelRule.id,
    channelName: channelRule.name,
    shocks,
    items,
    breachedCount: items.filter((i) => i.breached).length,
    rugiCount: items.filter((i) => i.shockedStatus === 'RUGI_KRITIS').length,
    recommendedKloterIds,
  };
}
