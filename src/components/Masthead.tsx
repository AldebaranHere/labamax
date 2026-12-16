import type { ReactNode } from 'react';

/** Editorial page header: display title, one-line dek, actions, ink rule under all. */
export function Masthead({ title, dek, actions }: { title: string; dek: ReactNode; actions?: ReactNode }) {
  return (
    <header className="masthead">
      <div>
        <h1 className="text-ink">{title}</h1>
        <p className="dek">{dek}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
