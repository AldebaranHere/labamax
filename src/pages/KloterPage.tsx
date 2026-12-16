import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { JoinKloterDialog } from '../components/JoinKloterDialog';
import { Masthead } from '../components/Masthead';
import { KloterCard } from '../components/KloterCard';
import { KloterRecapDialog } from '../components/KloterRecapDialog';
import { OpenKloterDialog } from '../components/OpenKloterDialog';
import { ShareKloterDialog } from '../components/ShareKloterDialog';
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
  onNotify?: (msg: string) => void;
}

export function KloterPage({
  kloters,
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
    <main className="page space-y-8">
      <Masthead
        title="Patungan Grosir"
        dek="Gabung patungan bahan baku dan kemasan dengan UMKM sekecamatan, tembus MOQ pabrik (hemat 30–42%), lalu bawa HPP grosirnya ke Studio Harga."
        actions={
          <button type="button" onClick={() => setOpenDialog(true)} className="btn btn-outline btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buka kloter baru
          </button>
        }
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <dl className="flex gap-8">
          <div>
            <dt className="label-xs">Kloter terbuka</dt>
            <dd className="figure mt-1 text-3xl text-ink">
              {kloters.filter((k) => k.status !== 'KUOTA_PENUH').length}
            </dd>
          </div>
          <div>
            <dt className="label-xs">UMKM ikut</dt>
            <dd className="figure mt-1 text-3xl text-ink">
              {kloters.reduce((n, k) => n + k.participants.length, 0)}
            </dd>
          </div>
          <div>
            <dt className="label-xs">Kuota penuh</dt>
            <dd className="figure mt-1 text-3xl text-accent">
              {kloters.filter((k) => k.status === 'KUOTA_PENUH').length}
            </dd>
          </div>
        </dl>

        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="seg w-max" role="group" aria-label="Filter kecamatan Semarang">
            {districts.map((dist) => (
              <button
                key={dist}
                type="button"
                aria-pressed={selectedDistrict === dist}
                onClick={() => setSelectedDistrict(dist)}
                className="seg-item inline-flex items-center gap-1 whitespace-nowrap"
              >
                {dist === 'Semua' ? 'Semua kecamatan' : dist}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section
        aria-label="Daftar kloter patungan aktif"
        data-tour="kloter-catalog"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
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
            onOpenShare={(b) => setShareBatchId(b.id)}
            onApplyToStudio={onApplyKloterToStudio}
          />
        ))}
      </section>

      <footer className="border-t border-(--hair) pt-4 text-xs leading-relaxed text-ink-muted">
        <strong className="text-ink">Cara kerja.</strong> Tiap UMKM mengunci porsi dengan DP komitmen 30%. Saat kuota
        100%, LABAMAX menerbitkan rekap tagihan dan titik ambil (drop point) kecamatan. Dasar riset: pembelian
        bersama (<em>Tella &amp; Virolainen, 2005</em>; <em>Nollet &amp; Beaulieu, 2005</em>).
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
