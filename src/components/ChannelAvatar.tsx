import type { ChannelId } from '../lib/core/types';
import { channelMeta } from '../lib/ui/channel-meta';

export function ChannelAvatar({ id, size = 36 }: { id: ChannelId; size?: number }) {
  const meta = channelMeta(id);
  return (
    <span
      aria-hidden="true"
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        borderRadius: size * 0.32,
        background: `linear-gradient(160deg, ${meta.color}, color-mix(in oklab, ${meta.color} 78%, black))`,
      }}
    >
      {meta.initial}
    </span>
  );
}
