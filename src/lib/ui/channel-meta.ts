import type { ChannelId } from '../core/types';

/**
 * Presentation-only identity per channel: a coloured avatar with an
 * initial (not a logo) so people recognise each marketplace at a glance.
 */
export const CHANNEL_META: Record<
  ChannelId,
  { initial: string; color: string; tint: string; nickname: string }
> = {
  tokopedia: { initial: 'T', color: '#16A34A', tint: '#F0FDF4', nickname: 'Marketplace' },
  shopee: { initial: 'S', color: '#F97316', tint: '#FFF7ED', nickname: 'Marketplace' },
  gofood: { initial: 'G', color: '#E11D48', tint: '#FFF1F2', nickname: 'Pesan-antar' },
  direct: { initial: 'Q', color: '#4F46E5', tint: '#EEF2FF', nickname: 'Jual langsung' },
};

export function channelMeta(id: ChannelId) {
  return CHANNEL_META[id] ?? CHANNEL_META.direct;
}
