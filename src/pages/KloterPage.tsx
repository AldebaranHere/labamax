import { useMemo, useState, type CSSProperties } from 'react';
import { MapPin, Plus } from 'lucide-react';
import { JoinKloterDialog } from '../components/JoinKloterDialog';
import { KloterCard } from '../components/KloterCard';
import { KloterLiveBoard } from '../components/KloterLiveBoard';
import { KloterRecapDialog } from '../components/KloterRecapDialog';
import { OpenKloterDialog } from '../components/OpenKloterDialog';
import { ShareKloterDialog } from '../components/ShareKloterDialog';
import type { ChannelRule, KloterBatch } from '../lib/core/types';

interface KloterPageProps {
  kloters: KloterBatch[];
  activePresetId: string;
  productName: string;
  channelRules: ChannelRule[];
  highlightedKloterId?: string | null;
  activeAppliedKloterId?: string | null;
  onJoinKloter: (
    batchId: string,
    participantName: string,
    qty: number
  ) => KloterBatch | null;
  onCreateKloter: (batch: KloterBatch) => void;
  onApplyKloterToStudio: (batch: KloterBatch) => void;
  onNotify?: (msg: string) => void;
}

export function KloterPage({
  kloters,
  activePresetId,
  productName,
  channelRules,
  highlightedKloterId,
  activeAppliedKloterId,
  onJoinKloter,
  onCreateKloter,
  onApplyKloterToStudio,
  onNotify,
}: KloterPageProps) {
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Semua');
  const [openDialog, setOpenDialog] = useState(false);
  const [recapBatchId, setRecapBatchId] = useState<string | null>(null);
  const [shareBatchId, setShareBatchId] = useState<string | null>(null);
  const [joinRequest, setJoinRequest] = useState<{
    batch: KloterBatch;
    qty: number;
  } | null>(null);

  const districts = useMemo(() => {
    const unique = Array.from(new Set(kloters.map((k) => k.kecamatan)));
    return ['Semua', ...unique];
  }, [kloters]);

  const visibleKloters = useMemo(() => {
    if (selectedDistrict === 'Semua') return kloters;
    return kloters.filter((k) => k.kecamatan === selectedDistrict);
  }, [kloters, selectedDistrict]);

  const [focusId, setFocusId] = useState<string | null>(null);
  const focusKloter = (id: string) => {
    setSelectedDistrict('Semua');
    setFocusId(id);
    window.setTimeout(() => {
      document.getElementById(`kloter-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
    window.setTimeout(() => setFocusId((cur) => (cur === id ? null : cur)), 2600);
  };
  const avgHemat = kloters.length
    ? Math.round(
        (kloters.reduce((s, k) => s + (1 - k.hargaGrosirUnit / k.hargaEceranUnit), 0) / kloters.length) * 100
      )
    : 0;

  const recapBatch = useMemo(
    () => kloters.find((k) => k.id === recapBatchId) ?? null,
    [kloters, recapBatchId]
  );

  const shareBatch = useMemo(
    () => kloters.find((k) => k.id === shareBatchId) ?? null,
    [kloters, shareBatchId]
  );

  const handleConfirmJoin = (
    batchId: string,
    participantName: string,
    qty: number
  ) => {
    const updated = onJoinKloter(batchId, participantName, qty);
    setJoinRequest(null);
    if (updated && updated.status === 'KUOTA_PENUH') {
      setRecapBatchId(updated.id);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-10 sm:px-8 sm:pt-14 md:pb-20">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="mono rise text-ink-muted">patungan grosir <span className="text-line-strong">/</span> semarang</p>
          <h1 className="display rise mt-4 text-4xl text-ink sm:text-5xl" style={{ '--d': '80ms' } as CSSProperties}>
            Beli bareng, modal turun.
          </h1>
          <p className="rise mt-3 text-base text-ink-muted" style={{ '--d': '160ms' } as CSSProperties}>
            Rata-rata hemat <span className="font-bold text-ink">{avgHemat}%</span> · DP {kloters[0]?.dpPercent ?? 30}%
          </p>
        </div>
        <button type="button" onClick={() => setOpenDialog(true)} className="btn btn-secondary rise shrink-0" style={{ '--d': '200ms' } as CSSProperties}>
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Buka kloter baru
        </button>
      </div>

      <div className="rise mt-8" style={{ '--d': '240ms' } as CSSProperties}>
        <KloterLiveBoard
          kloters={kloters}
          channelRules={channelRules}
          activePresetId={activePresetId}
          productName={productName}
          onFocus={focusKloter}
          onApplyToStudio={onApplyKloterToStudio}
        />
      </div>

      <div
        role="group"
        aria-label="Filter kecamatan"
        className="-mx-5 mt-10 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {districts.map((dist) => (
          <button
            key={dist}
            type="button"
            aria-pressed={selectedDistrict === dist}
            onClick={() => setSelectedDistrict(dist)}
            className="chip shrink-0"
          >
            {dist === 'Semua' ? (
              <>
                <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Semua kecamatan
              </>
            ) : (
              dist
            )}
          </button>
        ))}
      </div>

      <section aria-label="Daftar kloter patungan aktif" data-tour="kloter-catalog" className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {visibleKloters.map((batch) => (
          <KloterCard
            key={batch.id}
            batch={batch}
            channelRules={channelRules}
            isHighlighted={highlightedKloterId === batch.id || focusId === batch.id}
            isAppliedToStudio={activeAppliedKloterId === batch.id}
            onRequestJoin={(b, qty) => setJoinRequest({ batch: b, qty })}
            onOpenRecap={(b) => setRecapBatchId(b.id)}
            onOpenShare={(b) => setShareBatchId(b.id)}
            onApplyToStudio={onApplyKloterToStudio}
          />
        ))}
      </section>

      <p className="mt-14 max-w-3xl text-xs leading-relaxed text-ink-muted">
        <span className="font-semibold text-ink">Cara kerja.</span> Kunci porsi dengan DP 30%. Saat kuota penuh, rekap
        tagihan dan titik ambil terbit. Rujukan: Tella &amp; Virolainen (2005), Nollet &amp; Beaulieu (2005).
      </p>

      <JoinKloterDialog
        batch={joinRequest?.batch ?? null}
        initialQty={joinRequest?.qty ?? 0}
        onClose={() => setJoinRequest(null)}
        onConfirmJoin={handleConfirmJoin}
      />

      <OpenKloterDialog
        isOpen={openDialog}
        onClose={() => setOpenDialog(false)}
        onCreateKloter={onCreateKloter}
      />

      <KloterRecapDialog
        batch={recapBatch}
        onClose={() => setRecapBatchId(null)}
        onApplyToStudio={onApplyKloterToStudio}
        onNotify={onNotify}
      />

      <ShareKloterDialog
        batch={shareBatch}
        onClose={() => setShareBatchId(null)}
        onNotify={onNotify}
      />
    </main>
  );
}
