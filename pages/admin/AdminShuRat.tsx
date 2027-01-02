import React, { useEffect, useMemo, useState } from 'react';
import Header from '../../components/Header';
import { getAnggota } from '../../services/anggotaService';
import { getAllHistoryLaporan } from '../../services/keuanganService';
import {
  DEFAULT_KOPERASI_CONFIG,
  KoperasiConfig,
  getKoperasiConfig,
} from '../../services/koperasiConfigService';
import {
  formatTanggal,
  hitungNeraca,
  hitungPhu,
  num,
  periodeLabel,
  periodEnd,
  rupiah,
  simpananAkhir,
} from '../../lib/koperasiCalc';
import { Anggota, Keuangan } from '../../types';

const AdminShuRat: React.FC = () => {
  const [config, setConfig] = useState<KoperasiConfig>({ ...DEFAULT_KOPERASI_CONFIG });
  const [history, setHistory] = useState<Keuangan[]>([]);
  const [members, setMembers] = useState<Anggota[]>([]);
  const [periodOptions, setPeriodOptions] = useState<string[]>([]);
  const [periode, setPeriode] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [cfg, allHistory, anggota] = await Promise.all([
          getKoperasiConfig(),
          getAllHistoryLaporan(),
          getAnggota(),
        ]);
        if (!active) return;
        const now = new Date();
        const nowPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const opts = Array.from(new Set(allHistory.map((h) => h.periode || '').filter(Boolean))).sort((a, b) => b.localeCompare(a));
        setConfig(cfg);
        setHistory(allHistory);
        setMembers(anggota);
        setPeriodOptions(opts.length > 0 ? opts : [nowPeriod]);
        setPeriode(opts[0] || nowPeriod);
      } catch (error) {
        console.error('Gagal memuat data SHU:', error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const yearPrefix = `${(periode || '').slice(0, 4)}-`;
  const yearUpto = useMemo(
    () => history.filter((h) => (h.periode || '').startsWith(yearPrefix) && (h.periode || '') <= periode),
    [history, yearPrefix, periode],
  );

  const phu = useMemo(() => hitungPhu(yearUpto), [yearUpto]);
  const totalShu = phu.shu;
  const a = config.alokasiShu;

  const nominal = useMemo(() => ({
    cadangan: (totalShu * a.cadangan) / 100,
    jasaAnggota: (totalShu * a.jasaAnggota) / 100,
    pengurus: (totalShu * a.pengurus) / 100,
    pengawas: (totalShu * a.pengawas) / 100,
    pendidikan: (totalShu * a.pendidikan) / 100,
    sosial: (totalShu * a.sosial) / 100,
    pembangunan: (totalShu * a.pembangunan) / 100,
    karyawan: (totalShu * a.karyawan) / 100,
  }), [totalShu, a]);

  const jasaModalTotal = (nominal.jasaAnggota * a.porsiModalDariJasa) / 100;
  const jasaUsahaTotal = nominal.jasaAnggota - jasaModalTotal;

  const rows = useMemo(() => {
    const base = members.map((m) => {
      const key = String(m.no_anggota || '').toUpperCase();
      const memberHistory = history
        .filter((h) => String(h.no_anggota || '').toUpperCase() === key && (h.periode || '') <= periode)
        .sort((x, y) => (x.periode || '').localeCompare(y.periode || ''));
      const latest = memberHistory[memberHistory.length - 1];
      const simpanan = latest ? simpananAkhir(latest) : 0;
      const niaga = yearUpto
        .filter((h) => String(h.no_anggota || '').toUpperCase() === key)
        .reduce((acc, h) => acc + num(h, 'transaksi_niaga'), 0);
      return { noAnggota: key, nama: m.nama, simpanan, niaga };
    });
    const totalSimpanan = base.reduce((x, r) => x + r.simpanan, 0);
    const totalNiaga = base.reduce((x, r) => x + r.niaga, 0);
    return base
      .map((r) => {
        const jm = totalSimpanan > 0 ? (jasaModalTotal * r.simpanan) / totalSimpanan : 0;
        const ju = totalNiaga > 0 ? (jasaUsahaTotal * r.niaga) / totalNiaga : 0;
        return { ...r, jasaModal: jm, jasaUsaha: ju, total: jm + ju };
      })
      .sort((x, y) => y.total - x.total || x.nama.localeCompare(y.nama));
  }, [members, history, yearUpto, periode, jasaModalTotal, jasaUsahaTotal]);

  const totalPersen = a.cadangan + a.jasaAnggota + a.pengurus + a.pengawas + a.pendidikan + a.sosial + a.pembangunan + a.karyawan;

  const neraca = useMemo(() => hitungNeraca(history, config, periode), [history, config, periode]);

  const rat = new Date(`${config.ratTanggal}T00:00:00`);
  const due = new Date(rat);
  due.setMonth(due.getMonth() - 1);
  const dueIso = Number.isNaN(due.getTime()) ? '' : due.toISOString().slice(0, 10);
  const days = dueIso ? Math.ceil((due.getTime() - Date.now()) / 86400000) : 0;
  const bulanTransaksi = new Set(yearUpto.map((h) => h.periode)).size;

  const checklist = [
    { label: 'Data anggota termuat', ok: members.length > 0, note: `${members.length} anggota` },
    { label: 'Transaksi bulanan tercatat', ok: bulanTransaksi > 0, note: `${bulanTransaksi} bulan data` },
    { label: 'Neraca seimbang', ok: neraca.seimbang, note: neraca.seimbang ? 'Aset = Kewajiban + Ekuitas' : 'Periksa saldo awal kas' },
    { label: 'SHU sementara dihitung', ok: totalShu >= 0, note: rupiah(totalShu) },
    { label: 'Alokasi SHU = 100%', ok: Math.abs(totalPersen - 100) < 0.01, note: `${totalPersen}%` },
    { label: 'Laporan siap 1 bulan sebelum RAT', ok: days >= 0, note: dueIso ? `Tenggat ${formatTanggal(dueIso)}` : 'Tanggal RAT belum diatur' },
  ];

  const posts: { key: keyof typeof nominal; label: string; pct: number }[] = [
    { key: 'cadangan', label: 'Dana Cadangan', pct: a.cadangan },
    { key: 'jasaAnggota', label: 'Jasa Anggota (modal + usaha)', pct: a.jasaAnggota },
    { key: 'pengurus', label: 'Dana Pengurus', pct: a.pengurus },
    { key: 'pengawas', label: 'Dana Pengawas', pct: a.pengawas },
    { key: 'pendidikan', label: 'Dana Pendidikan', pct: a.pendidikan },
    { key: 'sosial', label: 'Dana Sosial', pct: a.sosial },
    { key: 'pembangunan', label: 'Dana Pembangunan Daerah Kerja', pct: a.pembangunan },
    { key: 'karyawan', label: 'Dana Karyawan', pct: a.karyawan },
  ];

  return (
    <div>
      <Header title="SHU & RAT" description="Hitung Sisa Hasil Usaha dan pembagiannya per anggota sebagai lampiran RAT." />

      <section className="page-section">
        <div className="page-toolbar no-print">
          <select className="toolbar-select" value={periode} onChange={(e) => setPeriode(e.target.value)} disabled={loading || periodOptions.length === 0}>
            {periodOptions.map((p) => (
              <option key={p} value={p}>{periodeLabel(p)}</option>
            ))}
          </select>
          <button type="button" className="btn-primary" onClick={() => window.print()} disabled={loading}>
            Cetak / PDF
          </button>
        </div>

        {loading ? (
          <div className="kempty">Memuat data SHU...</div>
        ) : (
          <>
            <div className="kstat-grid kstat-grid--3">
              <div className="kstat">
                <div className="kstat-label">Total SHU Sementara</div>
                <div className="kstat-value">{rupiah(totalShu)}</div>
                <div className="kstat-hint">s.d. {periodeLabel(periode)}</div>
              </div>
              <div className="kstat">
                <div className="kstat-label">Jasa Modal Anggota</div>
                <div className="kstat-value">{rupiah(jasaModalTotal)}</div>
                <div className="kstat-hint">{a.porsiModalDariJasa}% dari jasa anggota, menurut simpanan</div>
              </div>
              <div className="kstat">
                <div className="kstat-label">Jasa Usaha Anggota</div>
                <div className="kstat-value">{rupiah(jasaUsahaTotal)}</div>
                <div className="kstat-hint">{100 - a.porsiModalDariJasa}% dari jasa anggota, menurut transaksi niaga</div>
              </div>
            </div>

            {Math.abs(totalPersen - 100) > 0.01 && (
              <div className="kmsg error no-print">
                Total persentase alokasi SHU saat ini {totalPersen}%. Ubah di menu Pengaturan Koperasi agar totalnya 100%.
              </div>
            )}

            <div className="kstat-grid k2">
              <div className="kcard" style={{ marginTop: 0 }}>
                <div className="kcard-title">Alokasi SHU</div>
                <div className="kcard-sub">Persentase mengikuti pengaturan koperasi</div>
                {posts.map((p) => (
                  <div className="kalokasi-item" key={p.key}>
                    <span>{p.label} <span className="ksmall">({p.pct}%)</span></span>
                    <strong>{rupiah(nominal[p.key])}</strong>
                  </div>
                ))}
              </div>

              <div className="kcard" style={{ marginTop: 0 }}>
                <div className="kcard-title">Checklist Persiapan RAT</div>
                <div className="kcard-sub">Status otomatis dari data aplikasi</div>
                {checklist.map((c) => (
                  <div className="kcheck-row" key={c.label}>
                    <span className={`kbadge${c.ok ? '' : ' amber'}`}>{c.ok ? 'Siap' : 'Perlu dicek'}</span>
                    <div className="kfill">
                      <div className="kstrong">{c.label}</div>
                      <div className="ksmall">{c.note}</div>
                    </div>
                  </div>
                ))}
                <div className="ksmall" style={{ marginTop: 12 }}>
                  RAT dijadwalkan {config.ratTanggal ? formatTanggal(config.ratTanggal) : '-'}. Laporan tahunan disusun paling lambat 1 bulan sebelum RAT.
                </div>
              </div>
            </div>

            <div className="kreport" style={{ marginTop: 16 }}>
              <div className="kreport-head">
                <h2>{config.nama}</h2>
                <div className="kperiod">{config.instansi} · {config.alamat}</div>
                <div className="kreport-title">Rincian Pembagian Jasa Anggota</div>
                <div className="kperiod">Per {formatTanggal(periodEnd(periode))} · Total SHU {rupiah(totalShu)}</div>
              </div>
              <div className="table-shell">
                <div style={{ overflowX: 'auto' }}>
                  <table className="ktable">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Anggota</th>
                        <th className="num">Total Simpanan</th>
                        <th className="num">Partisipasi Niaga</th>
                        <th className="num">Jasa Modal</th>
                        <th className="num">Jasa Usaha</th>
                        <th className="num">Total Jasa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr><td colSpan={7}><div className="kempty">Belum ada data anggota.</div></td></tr>
                      ) : rows.map((r, i) => (
                        <tr key={r.noAnggota}>
                          <td className="ksmall">{i + 1}</td>
                          <td>
                            <strong>{r.nama}</strong>
                            <div className="ksmall">{r.noAnggota}</div>
                          </td>
                          <td className="num">{rupiah(r.simpanan)}</td>
                          <td className="num">{rupiah(r.niaga)}</td>
                          <td className="num">{rupiah(r.jasaModal)}</td>
                          <td className="num">{rupiah(r.jasaUsaha)}</td>
                          <td className="num"><strong>{rupiah(r.total)}</strong></td>
                        </tr>
                      ))}
                      {rows.length > 0 && (
                        <tr>
                          <td colSpan={2}><strong>JUMLAH</strong></td>
                          <td className="num"><strong>{rupiah(rows.reduce((x, r) => x + r.simpanan, 0))}</strong></td>
                          <td className="num"><strong>{rupiah(rows.reduce((x, r) => x + r.niaga, 0))}</strong></td>
                          <td className="num"><strong>{rupiah(rows.reduce((x, r) => x + r.jasaModal, 0))}</strong></td>
                          <td className="num"><strong>{rupiah(rows.reduce((x, r) => x + r.jasaUsaha, 0))}</strong></td>
                          <td className="num"><strong>{rupiah(rows.reduce((x, r) => x + r.total, 0))}</strong></td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="kreport-note">
                Jasa modal dibagi menurut porsi total simpanan anggota (pokok, wajib, sukarela, wisata) per {periodeLabel(periode)}.
                Jasa usaha dibagi menurut porsi partisipasi niaga anggota. Angka ini simulasi sebelum RAT dan dapat berubah setelah pembukuan ditutup.
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default AdminShuRat;
