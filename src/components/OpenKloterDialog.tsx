import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { KloterBatch, KloterHppTargetField } from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface OpenKloterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateKloter: (batch: KloterBatch) => void;
}

const SEMARANG_DISTRICTS = [
  'Tembalang',
  'Banyumanik',
  'Pedurungan',
  'Semarang Selatan',
  'Semarang Tengah',
  'Ngaliyan',
] as const;

export function OpenKloterDialog({
  isOpen,
  onClose,
  onCreateKloter,
}: OpenKloterDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  const [namaBarang, setNamaBarang] = useState('Botol Kaca 250ml + Segel');
  const [kecamatan, setKecamatan] = useState<string>('Tembalang');
  const [supplierName, setSupplierName] = useState('PT Sentosa Kemas Jateng');
  const [satuan, setSatuan] = useState('pcs');
  const [moqTarget, setMoqTarget] = useState(500);
  const [starterQty, setStarterQty] = useState(150);
  const [hargaEceranUnit, setHargaEceranUnit] = useState(3200);
  const [hargaGrosirUnit, setHargaGrosirUnit] = useState(1950);
  const [linkedPresetId, setLinkedPresetId] = useState(SKU_PRESETS[1].id);
  const [hppTargetField, setHppTargetField] =
    useState<KloterHppTargetField>('biayaKemasan');
  const [dropPointAddress, setDropPointAddress] = useState(
    'Posko UMKM Tembalang, Jl. Prof. Soedarto No. 12, Semarang'
  );
  const [starterName, setStarterName] = useState('Usaha UMKM Saya');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const isPointerOutside = (
    e: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ): boolean => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeMoq = Math.max(10, Math.round(moqTarget));
    const safeStarter = Math.min(safeMoq, Math.max(1, Math.round(starterQty)));
    const safeEceran = Math.max(100, Math.round(hargaEceranUnit));
    const safeGrosir = Math.min(safeEceran, Math.max(50, Math.round(hargaGrosirUnit)));
    const totalStarterRp = safeStarter * safeGrosir;
    const dpPaidRp = Math.round(totalStarterRp * 0.3);

    const newBatch: KloterBatch = {
      id: `kloter-custom-${Date.now()}`,
      namaBarang: namaBarang.trim() || 'Bahan Baku Kloter UMKM',
      kategori: hppTargetField === 'biayaKemasan' ? 'Kemasan UMKM' : 'Bahan Baku UMKM',
      kecamatan,
      supplierName: supplierName.trim() || 'Supplier Grosir Semarang',
      satuan: satuan.trim() || 'pcs',
      moqTarget: safeMoq,
      currentJoinedQty: safeStarter,
      hargaEceranUnit: safeEceran,
      hargaGrosirUnit: safeGrosir,
      dpPercent: 30,
      deadlineIso: '2026-12-28',
      dropPointAddress:
        dropPointAddress.trim() || `Drop Point UMKM Kec. ${kecamatan}, Semarang`,
      linkedPresetId,
      hppTargetField,
      status: safeStarter >= safeMoq ? 'KUOTA_PENUH' : 'TERBUKA',
      participants: [
        {
          namaUsaha: starterName.trim() || 'Inisiator UMKM',
          qty: safeStarter,
          dpPaidRp,
          sisaTagihanRp: totalStarterRp - dpPaidRp,
        },
      ],
    };

    onCreateKloter(newBatch);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="studio-modal"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
          pressedOutsideRef.current = isPointerOutside(e, dialog);
        }
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (
          dialog &&
          !('closedBy' in HTMLDialogElement.prototype) &&
          pressedOutsideRef.current &&
          isPointerOutside(e, dialog)
        ) {
          dialog.close();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h1 id={titleId} className="text-base font-bold text-ink">
              Buka Kloter Patungan MOQ Baru
            </h1>
            <p className="mt-0.5 text-xs text-ink-muted">
              Ajak UMKM sekecamatan patungan mencapai MOQ pabrik dengan DP 30%.
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Tutup form buka kloter"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label htmlFor="open-kloter-nama" className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-ink-muted">
                Nama Barang / Bahan Baku
              </span>
              <input
                id="open-kloter-nama"
                name="namaBarang"
                type="text"
                required
                autoFocus
                value={namaBarang}
                onChange={(e) => setNamaBarang(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-kecamatan" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Kecamatan Semarang
              </span>
              <select
                id="open-kloter-kecamatan"
                name="kecamatan"
                value={kecamatan}
                onChange={(e) => setKecamatan(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              >
                {SEMARANG_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    Kec. {d}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="open-kloter-supplier" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Supplier / Pabrik
              </span>
              <input
                id="open-kloter-supplier"
                name="supplierName"
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-eceran" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Harga Eceran / Unit (Rp)
              </span>
              <input
                id="open-kloter-eceran"
                name="hargaEceranUnit"
                type="number"
                min={100}
                step={50}
                required
                value={hargaEceranUnit}
                onChange={(e) => setHargaEceranUnit(Number(e.target.value) || 0)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-grosir" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Harga Grosir MOQ / Unit (Rp)
              </span>
              <input
                id="open-kloter-grosir"
                name="hargaGrosirUnit"
                type="number"
                min={50}
                step={50}
                required
                value={hargaGrosirUnit}
                onChange={(e) => setHargaGrosirUnit(Number(e.target.value) || 0)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-moq" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Target MOQ ({satuan})
              </span>
              <input
                id="open-kloter-moq"
                name="moqTarget"
                type="number"
                min={10}
                step={10}
                required
                value={moqTarget}
                onChange={(e) => setMoqTarget(Number(e.target.value) || 10)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-starter" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Porsi Awal Anda ({satuan})
              </span>
              <input
                id="open-kloter-starter"
                name="starterQty"
                type="number"
                min={1}
                step={10}
                required
                value={starterQty}
                onChange={(e) => setStarterQty(Number(e.target.value) || 1)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-preset" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Tautkan ke Preset SKU
              </span>
              <select
                id="open-kloter-preset"
                name="linkedPresetId"
                value={linkedPresetId}
                onChange={(e) => setLinkedPresetId(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              >
                {SKU_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="open-kloter-field" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Komponen HPP yang Dipotong
              </span>
              <select
                id="open-kloter-field"
                name="hppTargetField"
                value={hppTargetField}
                onChange={(e) =>
                  setHppTargetField(e.target.value as KloterHppTargetField)
                }
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              >
                <option value="biayaKemasan">Biaya Kemasan</option>
                <option value="hppBahan">HPP Bahan Baku</option>
              </select>
            </label>

            <label htmlFor="open-kloter-satuan" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Satuan
              </span>
              <input
                id="open-kloter-satuan"
                name="satuan"
                type="text"
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-initiator" className="block">
              <span className="block text-xs font-semibold text-ink-muted">
                Nama Usaha Inisiator
              </span>
              <input
                id="open-kloter-initiator"
                name="starterName"
                type="text"
                value={starterName}
                onChange={(e) => setStarterName(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>

            <label htmlFor="open-kloter-droppoint" className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-ink-muted">
                Alamat Titik Ambil (Drop Point)
              </span>
              <input
                id="open-kloter-droppoint"
                name="dropPointAddress"
                type="text"
                required
                value={dropPointAddress}
                onChange={(e) => setDropPointAddress(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-11 rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-muted hover:bg-subtle hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover active:scale-[0.96]"
            >
              Terbitkan Kloter
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
