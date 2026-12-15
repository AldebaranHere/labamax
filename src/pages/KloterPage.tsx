import { useMemo, useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import { JoinKloterDialog } from '../components/JoinKloterDialog';
import { KloterCard } from '../components/KloterCard';
import { KloterRecapDialog } from '../components/KloterRecapDialog';
import { OpenKloterDialog } from '../components/OpenKloterDialog';
import type { ChannelRule, KloterBatch } from '../lib/core/types';

interface KloterPageProps {
  kloters: KloterBatch[];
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
}

export function KloterPage({
  kloters,
  channelRules,
  highlightedKloterId,
  activeAppliedKloterId,
  onJoinKloter,
  onCreateKloter,
  onApplyKloterToStudio,
}: KloterPageProps) {
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Semua');
  const [openDialog, setOpenDialog] = useState(false);
  const [recapBatchId, setRecapBatchId] = useState<string | null>(null);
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

  const recapBatch = useMemo(
    () => kloters.find((k) => k.id === recapBatchId) ?? null,
    [kloters, recapBatchId]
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
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Patungan Grosir MOQ Semarang
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Gabung patungan bahan baku &amp; kemasan bersama UMKM sekecamatan
            untuk menembus MOQ pabrik (hemat 30–42%), lalu langsung terapkan
            HPP grosirnya ke Studio Harga.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpenDialog(true)}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-accent bg-surface px-4 py-2 text-sm font-semibold text-accent transition-colors hover:bg-accent-tint active:scale-[0.96]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Buka Kloter Baru</span>
        </button>
      </div>

      {/* Semarang District Filter */}
      <section
        aria-label="Filter kecamatan Semarang"
        className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3"
      >
        <span className="inline-flex items-center gap-1 px-1 text-xs font-semibold text-ink-muted">
          <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Wilayah Semarang:
        </span>
        {districts.map((dist) => {
          const active = selectedDistrict === dist;
          return (
            <button
              key={dist}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedDistrict(dist)}
              className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-accent bg-accent-tint text-accent'
                  : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
              }`}
            >
              {dist === 'Semua' ? 'Semua Kecamatan' : `Kec. ${dist}`}
            </button>
          );
        })}
      </section>

      {/* Kloter Grid */}
      <section
        aria-label="Daftar kloter patungan aktif"
        className="grid grid-cols-1 gap-5 lg:grid-cols-2"
      >
        {visibleKloters.map((batch) => (
          <KloterCard
            key={batch.id}
            batch={batch}
            channelRules={channelRules}
            isHighlighted={highlightedKloterId === batch.id}
            isAppliedToStudio={activeAppliedKloterId === batch.id}
            onRequestJoin={(b, qty) => setJoinRequest({ batch: b, qty })}
            onOpenRecap={(b) => setRecapBatchId(b.id)}
            onApplyToStudio={onApplyKloterToStudio}
          />
        ))}
      </section>

      <footer className="rounded-xl border border-line bg-subtle px-4 py-3 text-xs leading-relaxed text-ink-muted">
        <strong className="text-ink">Cara Kerja Patungan Grosir MOQ:</strong>{' '}
        Setiap UMKM mengunci porsi dengan DP komitmen 30%. Begitu kuota kloter
        mencapai 100%, sistem otomatis menerbitkan{' '}
        <em>Rekap Tagihan &amp; Titik Ambil (Drop Point)</em> kecamatan —
        didukung riset pembelian bersama (<em>Tella &amp; Virolainen, 2005</em>;{' '}
        <em>Nollet &amp; Beaulieu, 2005</em>) untuk menekan biaya bahan baku
        usaha mikro.
      </footer>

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
      />
    </main>
  );
}
