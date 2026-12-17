import { ArrowRight, Compass, Home } from 'lucide-react';

interface NotFoundPageProps {
  unknownPath: string | null;
  onGoHome: () => void;
  onOpenStudio: () => void;
}

export function NotFoundPage({
  unknownPath,
  onGoHome,
  onOpenStudio,
}: NotFoundPageProps) {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-3xl items-center justify-center px-5 pb-28 pt-10 sm:px-8 md:pb-16">
      <section
        aria-labelledby="not-found-title"
        className="glass w-full rounded-[32px] p-8 text-center sm:p-12"
      >
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-subtle text-electric">
          <Compass className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
        </div>

        <p className="mono mt-6 text-ink-muted">404 · halaman tidak ditemukan</p>

        <h1
          id="not-found-title"
          className="display mt-4 text-4xl text-ink sm:text-5xl"
        >
          Halaman ini tidak ada.
        </h1>

        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-ink-muted">
          Tautan yang kamu buka mungkin sudah berubah atau salah ketik. Tenang,
          data simulasi dan kloter kamu tetap tersimpan aman di browser ini.
        </p>

        {unknownPath && (
          <p className="mt-4 inline-flex max-w-full items-center rounded-full border border-line bg-surface px-4 py-1.5 font-mono-num text-xs text-ink-muted">
            <span className="truncate" title={unknownPath}>
              {unknownPath}
            </span>
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="btn btn-dark btn-lg magnetic"
          >
            <Home className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Kembali ke Ringkasan
          </button>
          <button
            type="button"
            onClick={onOpenStudio}
            className="btn btn-secondary btn-lg"
          >
            Buka Studio Harga
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>
  );
}
