import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Mounts `children` only once the placeholder nears the viewport.
 * Keeps heavy below-the-fold modules (recharts) off the first paint.
 */
export function WhenVisible({
  children,
  minHeight,
  rootMargin = '300px',
}: {
  children: ReactNode;
  minHeight: number;
  rootMargin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible, rootMargin]);

  if (visible) return <>{children}</>;
  return <div ref={ref} className="panel" style={{ minHeight }} aria-hidden="true" />;
}
