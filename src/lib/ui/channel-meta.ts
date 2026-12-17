import type { ChannelId } from '../core/types';

/**
 * Presentation-only identity per channel: a blue-scale avatar with an
 * initial (not a logo) so people recognise each marketplace at a glance.
 */
export const CHANNEL_META: Record<
  ChannelId,
  { initial: string; color: string; tint: string; nickname: string }
> = {
  // Monochrome brand blues: green/red are reserved for profit/loss.
  tokopedia: { initial: 'T', color: '#172C58', tint: '#E9F4FC', nickname: 'Marketplace' },
  shopee: { initial: 'S', color: '#087DC1', tint: '#E9F4FC', nickname: 'Marketplace' },
  gofood: { initial: 'G', color: '#4A93C9', tint: '#E9F4FC', nickname: 'Pesan-antar' },
  direct: { initial: 'Q', color: '#080F1E', tint: '#E9F4FC', nickname: 'Jual langsung' },
};

export function channelMeta(id: ChannelId) {
  return CHANNEL_META[id] ?? CHANNEL_META.direct;
}
