import React, { useEffect, useState } from 'react';
import Header from '../../components/Header';
import {
  DEFAULT_KOPERASI_CONFIG,
  KoperasiConfig,
  getKoperasiConfig,
  updateKoperasiConfig,
} from '../../services/koperasiConfigService';

const ALOC_LABELS: { key: keyof KoperasiConfig['alokasiShu']; label: string; hint?: string }[] = [
  { key: 'cadangan', label: 'Dana Cadangan (%)' },
  { key: 'jasaAnggota', label: 'Jasa Anggota (%)', hint: 'Dari total SHU' },
  { key: 'porsiModalDariJasa', label: 'Porsi Jasa Modal (%)', hint: 'Dari jasa anggota; sisanya jasa usaha' },
  { key: 'pengurus', label: 'Dana Pengurus (%)' },
  { key: 'pengawas', label: 'Dana Pengawas (%)' },
  { key: 'pendidikan', label: 'Dana Pendidikan (%)' },
  { key: 'sosial', label: 'Dana Sosial (%)' },
  { key: 'pembangunan', label: 'Dana Pembangunan (%)' },
  { key: 'karyawan', label: 'Dana Karyawan (%)' },
];

const AdminPengaturanKoperasi: React.FC = () => {
  const [draft, setDraft] = useState<KoperasiConfig>({
    ...DEFAULT_KOPERASI_CONFIG,
    alokasiShu: { ...DEFAULT_KOPERASI_CONFIG.alokasiShu },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const cfg = await getKoperasiConfig();
      if (active) {
        setDraft({ ...cfg, alokasiShu: { ...cfg.alokasiShu } });
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const totalAlokasi =
    draft.alokasiShu.cadangan + draft.alokasiShu.jasaAnggota + draft.alokasiShu.pengurus + draft.alokasiShu.pengawas +
    draft.alokasiShu.pendidikan + draft.alokasiShu.sosial + draft.alokasiShu.pembangunan + draft.alokasiShu.karyawan;
  const totalOk = Math.abs(totalAlokasi - 100) < 0.01;

  const set = (patch: Partial<KoperasiConfig>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setMessage(null);
  };

  const setAlok = (key: keyof KoperasiConfig['alokasiShu'], value: number) => {
    setDraft((d) => ({ ...d, alokasiShu: { ...d.alokasiShu, [key]: value } }));
    setMessage(null);
  };

  const save = async () => {
    if (!totalOk) {
      setMessage({ type: 'error', text: `Total alokasi SHU harus 100%. Saat ini ${totalAlokasi}%.` });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await updateKoperasiConfig(draft);
      setMessage({ type: 'success', text: 'Pengaturan koperasi berhasil disimpan.' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal menyimpan pengaturan koperasi.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Header title="Pengaturan Koperasi & SHU" />
        <div className="kempty">Memuat pengaturan...</div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Pengaturan Koperasi & SHU" description="Identitas koperasi, saldo awal kas, jadwal RAT, dan persentase alokasi SHU." />

      {message && <div className={`kmsg ${message.type}`}>{message.text}</div>}

      <div className="kstat-grid k2">
        <div className="kcard" style={{ marginTop: 0 }}>
          <div className="kcard-title">Identitas Koperasi</div>
          <div className="kcard-sub">Tampil di kop laporan keuangan, buku kas, dan SHU</div>
          <div className="kform-grid k2">
            <div className="kfield">
              <label>Nama Koperasi</label>
              <input value={draft.nama} onChange={(e) => set({ nama: e.target.value })} />
            </div>
            <div className="kfield">
              <label>Instansi</label>
              <input value={draft.instansi} onChange={(e) => set({ instansi: e.target.value })} />
            </div>
            <div className="kfield" style={{ gridColumn: '1 / -1' }}>
              <label>Alamat</label>
              <input value={draft.alamat} onChange={(e) => set({ alamat: e.target.value })} />
            </div>
            <div className="kfield">
              <label>Tahun Buku</label>
              <input
                type="number"
                value={draft.tahunBuku}
                onChange={(e) => set({ tahunBuku: Number(e.target.value) || draft.tahunBuku })}
              />
            </div>
            <div className="kfield">
              <label>Saldo Awal Kas (Rp)</label>
              <input
                type="text"
                inputMode="numeric"
                className="knum"
                value={draft.saldoAwalKas ? draft.saldoAwalKas.toLocaleString('id-ID') : ''}
                placeholder="0"
                onChange={(e) =>
                  set({ saldoAwalKas: parseInt(e.target.value.replace(/[^0-9]/g, ''), 10) || 0 })
                }
              />
            </div>
            <div className="kfield">
              <label>Tanggal RAT</label>
              <input type="date" value={draft.ratTanggal || ''} onChange={(e) => set({ ratTanggal: e.target.value })} />
            </div>
          </div>
          <div className="ksmall" style={{ marginTop: 12 }}>
            Tenggat laporan tahunan = 1 bulan sebelum tanggal RAT.
          </div>
        </div>

        <div className="kcard" style={{ marginTop: 0 }}>
          <div className="kcard-title">Alokasi SHU</div>
          <div className="kcard-sub">Total persentase harus 100%</div>
          <div className="kform-grid k2">
            {ALOC_LABELS.map((item) => (
              <div className="kfield" key={item.key}>
                <label>{item.label}</label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={draft.alokasiShu[item.key]}
                  onChange={(e) => setAlok(item.key, Number(e.target.value) || 0)}
                />
                {item.hint && <span className="ksmall">{item.hint}</span>}
              </div>
            ))}
          </div>
          <div className={`kmsg ${totalOk ? 'success' : 'error'}`} style={{ marginTop: 14, marginBottom: 0 }}>
            Total alokasi: <strong>{totalAlokasi}%</strong>{totalOk ? ' — sudah sesuai' : ' — harus 100%'}
          </div>
        </div>
      </div>

      <div className="page-toolbar page-toolbar--right" style={{ marginTop: 16 }}>
        <button type="button" className="btn-primary" onClick={save} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </div>
    </div>
  );
};

export default AdminPengaturanKoperasi;
