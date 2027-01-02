import React, { useEffect, useMemo, useState } from 'react';
import Header from '../../components/Header';
import { getAllHistoryLaporan, getUploadedMonths } from '../../services/keuanganService';
import { getLogsByPeriod } from '../../services/transaksiLogService';
import {
  DEFAULT_KOPERASI_CONFIG,
  KoperasiConfig,
  getKoperasiConfig,
} from '../../services/koperasiConfigService';
import {
  dedupeLogs,
  formatTanggal,
  hitungNeraca,
  hitungPhu,
  jurnalKas,
  kasSebelum,
  periodeLabel,
  periodEnd,
  rupiah,
} from '../../lib/koperasiCalc';
import { Keuangan, TransaksiLog } from '../../types';

type Tab = 'neraca' | 'phu' | 'kas';

const AdminLaporanKas: React.FC = () => {
  const [config, setConfig] = useState<KoperasiConfig>({ ...DEFAULT_KOPERASI_CONFIG });
  const [history, setHistory] = useState<Keuangan[]>([]);
  const [periodOptions, setPeriodOptions] = useState<string[]>([]);
  const [periode, setPeriode] = useState('');
  const [tab, setTab] = useState<Tab>('neraca');
  const [kasLogs, setKasLogs] = useState<TransaksiLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [cfg, allHistory, uploaded] = await Promise.all([
          getKoperasiConfig(),
          getAllHistoryLaporan(),
          getUploadedMonths(),
        ]);
        if (!active) return;
        const now = new Date();
        const nowPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const opts = new Set<string>([...uploaded, ...allHistory.map((h) => h.periode || '')]);
        opts.delete('');
        const sorted = Array.from(opts).sort((a, b) => b.localeCompare(a));
        setConfig(cfg);
        setHistory(allHistory);
        setPeriodOptions(sorted.length > 0 ? sorted : [nowPeriod]);
        setPeriode(sorted[0] || nowPeriod);
      } catch (error) {
        console.error('Gagal memuat data laporan:', error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!periode) return;
    let active = true;
    setLogsLoading(true);
    getLogsByPeriod(periode)
      .then((logs) => {
        if (active) setKasLogs(logs);
      })
      .catch((error) => console.error('Gagal memuat log buku kas:', error))
      .finally(() => {
        if (active) setLogsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [periode]);

  const neraca = useMemo(() => hitungNeraca(history, config, periode), [history, config, periode]);
  const yearPrefix = `${(periode || '').slice(0, 4)}-`;
  const phu = useMemo(
    () => hitungPhu(history.filter((h) => (h.periode || '').startsWith(yearPrefix) && (h.periode || '') <= periode)),
    [history, yearPrefix, periode],
  );
  const kasAwal = useMemo(() => kasSebelum(history, config, periode), [history, config, periode]);
  const jurnal = useMemo(() => jurnalKas(dedupeLogs(kasLogs), kasAwal), [kasLogs, kasAwal]);

  const Line: React.FC<{ label: string; val: number; sub?: boolean; grand?: boolean }> = ({ label, val, sub, grand }) => (
    <div className={`kreport-line${sub ? ' sub' : ''}${grand ? ' grand' : ''}`}>
      <span>{label}</span>
      <span>{rupiah(val)}</span>
    </div>
  );

  return (
    <div>
      <Header title="Laporan & Buku Kas" description="Neraca, perhitungan hasil usaha, dan buku kas siap cetak sebagai bahan RAT." />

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

        <div className="ktabs no-print">
          <button type="button" className={`ktab${tab === 'neraca' ? ' is-active' : ''}`} onClick={() => setTab('neraca')}>Neraca</button>
          <button type="button" className={`ktab${tab === 'phu' ? ' is-active' : ''}`} onClick={() => setTab('phu')}>Perhitungan Hasil Usaha</button>
          <button type="button" className={`ktab${tab === 'kas' ? ' is-active' : ''}`} onClick={() => setTab('kas')}>Buku Kas</button>
        </div>

        {loading ? (
          <div className="kempty">Memuat laporan...</div>
        ) : (
          <>
            {tab === 'neraca' && (
              <div className="kreport">
                <div className="kreport-head">
                  <h2>{config.nama}</h2>
                  <div className="kperiod">{config.instansi} · {config.alamat}</div>
                  <div className="kreport-title">Laporan Posisi Keuangan (Neraca)</div>
                  <div className="kperiod">Per {formatTanggal(periodEnd(periode))} · Tahun Buku {yearPrefix.slice(0, 4)}</div>
                </div>
                <div className="kreport-grid">
                  <div>
                    <div className="kreport-section"><span>ASET</span><span>{rupiah(neraca.aset.total)}</span></div>
                    <div className="kreport-line"><strong>Aset Lancar</strong><span /></div>
                    <Line label="Kas" val={neraca.aset.kas} sub />
                    <Line label="Piutang Pinjaman Berjangka" val={neraca.aset.piutangBerjangka} sub />
                    <Line label="Piutang Pinjaman Khusus" val={neraca.aset.piutangKhusus} sub />
                    <Line label="Piutang Pinjaman Niaga" val={neraca.aset.piutangNiaga} sub />
                    <Line label="Total Aset" val={neraca.aset.total} grand />
                  </div>
                  <div>
                    <div className="kreport-section"><span>KEWAJIBAN & EKUITAS</span><span>{rupiah(neraca.totalPasiva)}</span></div>
                    <div className="kreport-line"><strong>Kewajiban kepada Anggota</strong><span /></div>
                    <Line label="Simpanan Pokok" val={neraca.kewajiban.pokok} sub />
                    <Line label="Simpanan Wajib" val={neraca.kewajiban.wajib} sub />
                    <Line label="Simpanan Sukarela" val={neraca.kewajiban.sukarela} sub />
                    <Line label="Simpanan Wisata" val={neraca.kewajiban.wisata} sub />
                    <Line label="Dana Perlaya" val={neraca.kewajiban.danaPerlaya} sub />
                    <Line label="Dana Katineng" val={neraca.kewajiban.danaKatineng} sub />
                    <Line label="Total Kewajiban" val={neraca.kewajiban.total} />
                    <div className="kreport-line"><strong>Ekuitas</strong><span /></div>
                    <Line label="Cadangan & Ekuitas Awal" val={neraca.ekuitas.awal} sub />
                    <Line label="SHU Tahun Berjalan" val={neraca.ekuitas.shuBerjalan} sub />
                    <Line label="Total Ekuitas" val={neraca.ekuitas.total} />
                    <Line label="Total Kewajiban & Ekuitas" val={neraca.totalPasiva} grand />
                  </div>
                </div>
                <div className="kreport-note">
                  {neraca.seimbang
                    ? 'Neraca seimbang: total aset sama dengan total kewajiban dan ekuitas. SHU berjalan adalah pendapatan jasa simpanan dan niaga yang belum dibagi.'
                    : 'Neraca belum seimbang. Periksa saldo awal kas di menu Pengaturan Koperasi.'}
                </div>
              </div>
            )}

            {tab === 'phu' && (
              <div className="kreport">
                <div className="kreport-head">
                  <h2>{config.nama}</h2>
                  <div className="kperiod">{config.instansi} · {config.alamat}</div>
                  <div className="kreport-title">Laporan Perhitungan Hasil Usaha</div>
                  <div className="kperiod">Untuk periode yang berakhir {formatTanggal(periodEnd(periode))} · Tahun Buku {yearPrefix.slice(0, 4)}</div>
                </div>
                <div className="kreport-section"><span>PENDAPATAN</span><span>{rupiah(phu.totalPendapatan)}</span></div>
                <Line label="Pendapatan Jasa Simpanan" val={phu.pendapatanJasa} sub />
                <Line label="Pendapatan Niaga" val={phu.pendapatanNiaga} sub />
                <Line label="Total Pendapatan" val={phu.totalPendapatan} />
                <div className="kreport-section" style={{ marginTop: 18 }}><span>BEBAN</span><span>{rupiah(phu.beban)}</span></div>
                <Line label="Total Beban Usaha" val={phu.beban} sub />
                <Line label="Sisa Hasil Usaha (SHU) Sementara" val={phu.shu} grand />
                <div className="kreport-note">
                  SHU dihitung dari akumulasi pendapatan jasa simpanan dan niaga sampai periode ini pada tahun buku berjalan.
                  Pembagian SHU dilakukan setelah RAT.
                </div>
              </div>
            )}

            {tab === 'kas' && (
              <div>
                <div className="kreport-head">
                  <h2>{config.nama}</h2>
                  <div className="kreport-title">Buku Kas — {periodeLabel(periode)}</div>
                  <div className="kperiod">Saldo awal {rupiah(kasAwal)} · Saldo akhir {rupiah(neraca.aset.kas)}</div>
                </div>
                <div className="table-shell">
                  <div style={{ overflowX: 'auto' }}>
                    <table className="ktable">
                      <thead>
                        <tr>
                          <th>Tanggal</th>
                          <th>Uraian</th>
                          <th>Akun</th>
                          <th className="num">Debet</th>
                          <th className="num">Kredit</th>
                          <th className="num">Saldo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {logsLoading ? (
                          <tr><td colSpan={6}><div className="kempty">Memuat buku kas...</div></td></tr>
                        ) : jurnal.length === 0 ? (
                          <tr><td colSpan={6}><div className="kempty">Belum ada transaksi pada periode ini.</div></td></tr>
                        ) : jurnal.map((j, i) => (
                          <tr key={i}>
                            <td className="ksmall" style={{ whiteSpace: 'nowrap' }}>{j.tanggal}</td>
                            <td>{j.uraian}</td>
                            <td className="ksmall">{j.akun}</td>
                            <td className="num">{j.debet ? rupiah(j.debet) : '-'}</td>
                            <td className="num">{j.kredit ? rupiah(j.kredit) : '-'}</td>
                            <td className="num">{rupiah(j.saldo)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="kreport-note">
                  Buku kas disusun dari transaksi bulan ini. Saldo awal berasal dari saldo awal kas ditambah arus kas bulan-bulan sebelumnya.
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default AdminLaporanKas;
