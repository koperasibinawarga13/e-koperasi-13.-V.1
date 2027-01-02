import React, { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import Header from '../../components/Header';
import Modal from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import { getAnggota } from '../../services/anggotaService';
import { getLogsByPeriod, getAvailableLogPeriods } from '../../services/transaksiLogService';
import {
  batchProcessTransaksiBulanan,
  correctPastTransaction,
  getKeuanganByNoAnggota,
  getLaporanBulanan,
} from '../../services/keuanganService';
import { Anggota, Keuangan, TransaksiBulanan, TransaksiLog } from '../../types';
import {
  LABEL_TX,
  PENAMBAHAN_KEYS,
  PENGAMBILAN_KEYS,
  SETORAN_KEYS,
  TX_KEYS,
  dedupeLogs,
  formatTanggal,
  hitungJumlahSetoran,
  num,
  prevPeriod,
  rupiah,
  periodeLabel,
  totalPenambahan,
  totalPengambilan,
  txLines,
} from '../../lib/koperasiCalc';

const blankTx = (no_anggota: string, nama_angota: string, tanggal: string): TransaksiBulanan => {
  const t: Record<string, number | string> = {
    no_anggota,
    nama_angota,
    tanggal_transaksi: tanggal,
    Jumlah_setoran: 0,
  };
  for (const k of [...SETORAN_KEYS, ...PENGAMBILAN_KEYS, ...PENAMBAHAN_KEYS]) t[k] = 0;
  return t as unknown as TransaksiBulanan;
};

const formFromLog = (log: TransaksiLog): TransaksiBulanan => {
  const t: Record<string, number | string> = {
    no_anggota: log.no_anggota,
    nama_angota: log.nama_angota || '',
    tanggal_transaksi: log.tanggal_transaksi || new Date().toISOString().slice(0, 10),
    Jumlah_setoran: 0,
  };
  for (const k of [...SETORAN_KEYS, ...PENGAMBILAN_KEYS, ...PENAMBAHAN_KEYS]) t[k] = num(log, k as string);
  t.Jumlah_setoran = hitungJumlahSetoran(t as unknown as TransaksiBulanan);
  return t as unknown as TransaksiBulanan;
};

const hasTx = (t: Partial<TransaksiBulanan>): boolean =>
  hitungJumlahSetoran(t) > 0 || TX_KEYS.some((k) => num(t, k as string) > 0);

const AdminTransaksi: React.FC = () => {
  const { user } = useAuth();

  const [members, setMembers] = useState<Anggota[]>([]);
  const [periode, setPeriode] = useState('');
  const [periodOptions, setPeriodOptions] = useState<string[]>([]);
  const [logs, setLogs] = useState<TransaksiLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [q, setQ] = useState('');
  const [onlyActive, setOnlyActive] = useState(true);
  const [openRow, setOpenRow] = useState<string | null>(null);

  const [draft, setDraft] = useState<TransaksiBulanan | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [formPeriode, setFormPeriode] = useState('');
  const [switchingPeriode, setSwitchingPeriode] = useState(false);
  const [opening, setOpening] = useState<Keuangan | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [anggota, months] = await Promise.all([getAnggota(), getAvailableLogPeriods()]);
        if (!active) return;
        const now = new Date();
        const nowPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const latest = months[0] || nowPeriod;
        const year = latest.slice(0, 4);
        const opts = new Set<string>(months);
        for (let i = 1; i <= 12; i += 1) opts.add(`${year}-${String(i).padStart(2, '0')}`);
        opts.add(nowPeriod);

        setMembers(anggota);
        setPeriodOptions(Array.from(opts).sort((a, b) => b.localeCompare(a)));
        setPeriode(latest);
      } catch (error) {
        console.error('Gagal memuat data transaksi:', error);
        if (active) setMessage({ type: 'error', text: 'Gagal memuat data transaksi.' });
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
      .then((data) => {
        if (active) setLogs(data);
      })
      .catch((error) => console.error('Gagal memuat transaksi periode:', error))
      .finally(() => {
        if (active) setLogsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [periode, reloadKey]);

  const txMap = useMemo(() => {
    const map = new Map<string, TransaksiLog>();
    for (const log of dedupeLogs(logs)) map.set(log.no_anggota, log);
    return map;
  }, [logs]);

  const memberMap = useMemo(() => {
    const map = new Map<string, Anggota>();
    for (const m of members) map.set(String(m.no_anggota || '').toUpperCase(), m);
    return map;
  }, [members]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return members.filter((m) => {
      const t = txMap.get(String(m.no_anggota || '').toUpperCase());
      const okQ = !term || m.nama.toLowerCase().includes(term) || String(m.no_anggota || '').toLowerCase().includes(term);
      return okQ && (!onlyActive || (!!t && hasTx(t)));
    });
  }, [members, txMap, q, onlyActive]);

  const periodRows = useMemo(() => Array.from(txMap.values()), [txMap]);
  const totalSetoran = periodRows.reduce((a, t) => a + hitungJumlahSetoran(t), 0);
  const totalDiambil = periodRows.reduce((a, t) => a + totalPengambilan(t), 0);
  const totalPinjamanBaru = periodRows.reduce((a, t) => a + totalPenambahan(t), 0);
  const aktif = periodRows.filter((t) => hasTx(t)).length;

  // Saldo sebelum transaksi (dari laporan bulan sebelumnya)
  useEffect(() => {
    let active = true;
    if (!draft?.no_anggota || !formPeriode) {
      setOpening(null);
      return;
    }
    (async () => {
      try {
        let prevDoc: Keuangan | null = await getLaporanBulanan(draft.no_anggota, prevPeriod(formPeriode));
        if (!prevDoc) {
          const cur = await getKeuanganByNoAnggota(draft.no_anggota);
          if (cur && cur.periode && cur.periode < formPeriode) prevDoc = cur;
        }
        if (active) setOpening(prevDoc);
      } catch (error) {
        console.error('Gagal memuat saldo sebelumnya:', error);
        if (active) setOpening(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [draft?.no_anggota, formPeriode]);

  const baseOpening = useMemo(() => {
    const o = opening;
    return {
      no: 0,
      no_anggota: draft?.no_anggota || '',
      nama_angota: draft?.nama_angota || '',
      awal_simpanan_pokok: num(o, 'akhir_simpanan_pokok'),
      awal_simpanan_wajib: num(o, 'akhir_simpanan_wajib'),
      sukarela: num(o, 'akhir_simpanan_sukarela'),
      awal_simpanan_wisata: num(o, 'akhir_simpanan_wisata'),
      awal_pinjaman_berjangka: num(o, 'akhir_pinjaman_berjangka'),
      awal_pinjaman_khusus: num(o, 'akhir_pinjaman_khusus'),
      awal_pinjaman_niaga: num(o, 'akhir_pinjaman_niaga'),
    } as Keuangan;
  }, [opening, draft?.no_anggota, draft?.nama_angota]);

  const beforeSimpanan = num(baseOpening, 'awal_simpanan_pokok') + num(baseOpening, 'awal_simpanan_wajib') + num(baseOpening, 'sukarela') + num(baseOpening, 'awal_simpanan_wisata');
  const beforePinjaman = num(baseOpening, 'awal_pinjaman_berjangka') + num(baseOpening, 'awal_pinjaman_khusus') + num(baseOpening, 'awal_pinjaman_niaga');

  const afterCalc = useMemo(() => {
    if (!draft) return null;
    const d = draft;
    const sp = beforeSimpanan
      + num(d, 'transaksi_simpanan_pokok') - num(d, 'transaksi_pengambilan_simpanan_pokok')
      + num(d, 'transaksi_simpanan_wajib') - num(d, 'transaksi_pengambilan_simpanan_wajib')
      + num(d, 'transaksi_simpanan_sukarela') - num(d, 'transaksi_pengambilan_simpanan_sukarela')
      + num(d, 'transaksi_simpanan_wisata') - num(d, 'transaksi_pengambilan_simpanan_wisata');
    const pj = beforePinjaman
      + num(d, 'transaksi_penambahan_pinjaman_berjangka') - num(d, 'transaksi_pinjaman_berjangka')
      + num(d, 'transaksi_penambahan_pinjaman_khusus') - num(d, 'transaksi_pinjaman_khusus')
      + num(d, 'transaksi_penambahan_pinjaman_niaga') - num(d, 'transaksi_niaga');
    return { simpanan: sp, pinjaman: pj };
  }, [draft, beforeSimpanan, beforePinjaman]);

  const closeModal = () => {
    setDraft(null);
    setEditingLogId(null);
    setOpening(null);
    setFormPeriode('');
  };

  const openEdit = (m: Anggota) => {
    const key = String(m.no_anggota || '').toUpperCase();
    const existing = txMap.get(key);
    if (existing) {
      setDraft(formFromLog(existing));
      setEditingLogId(existing.id);
    } else {
      setDraft(blankTx(key, m.nama, today));
      setEditingLogId(null);
    }
    setFormPeriode(periode);
    setMessage(null);
  };

  const dateForPeriode = (p: string) => (today.startsWith(p) ? today : `${p}-01`);

  const changeFormPeriode = async (next: string) => {
    if (!draft || !next || next === formPeriode) return;
    setFormPeriode(next);
    setSwitchingPeriode(true);
    try {
      const nextLogs = await getLogsByPeriod(next);
      const key = String(draft.no_anggota || '').toUpperCase();
      const existing = key
        ? dedupeLogs(nextLogs).find((l) => String(l.no_anggota || '').toUpperCase() === key)
        : undefined;
      if (existing) {
        setDraft(formFromLog(existing));
        setEditingLogId(existing.id);
      } else {
        setDraft(blankTx(key, key ? draft.nama_angota || '' : '', dateForPeriode(next)));
        setEditingLogId(null);
      }
    } catch (error) {
      console.error('Gagal memuat transaksi periode:', error);
      setMessage({ type: 'error', text: 'Gagal memuat transaksi periode yang dipilih.' });
    } finally {
      setSwitchingPeriode(false);
    }
  };

  const setField = (k: keyof TransaksiBulanan, value: string) => {
    setDraft((d) => {
      if (!d) return d;
      if (k === 'no_anggota') {
        const m = memberMap.get(value);
        return { ...d, no_anggota: value, nama_angota: m?.nama || '' };
      }
      const n = parseInt(value.replace(/[^0-9]/g, ''), 10);
      return { ...d, [k]: Number.isNaN(n) ? 0 : n };
    });
  };

  const save = async () => {
    if (!draft) return;
    const key = String(draft.no_anggota || '').trim().toUpperCase();
    const member = memberMap.get(key);
    if (!key || !member) {
      setMessage({ type: 'error', text: 'Pilih anggota terlebih dahulu.' });
      return;
    }
    setIsSubmitting(true);
    setMessage(null);
    const dataToSubmit: TransaksiBulanan = {
      ...draft,
      no_anggota: key,
      nama_angota: member.nama,
      admin_nama: user?.name || 'Admin',
      tanggal_transaksi: draft.tanggal_transaksi || today,
      Jumlah_setoran: hitungJumlahSetoran(draft),
    };
    const targetPeriode = formPeriode || periode;
    try {
      if (editingLogId) {
        await correctPastTransaction(editingLogId, dataToSubmit, user?.name || 'Admin');
        setMessage({ type: 'success', text: 'Transaksi berhasil diperbarui. Saldo anggota dihitung ulang.' });
        closeModal();
      } else {
        const result = await batchProcessTransaksiBulanan([dataToSubmit], targetPeriode, user?.name || 'Admin');
        if (result.errorCount > 0) throw new Error(result.errors[0]?.error || 'Terjadi kesalahan.');
        setMessage({ type: 'success', text: `Transaksi ${member.nama} untuk ${periodeLabel(targetPeriode)} berhasil disimpan.` });
        setDraft(null);
        setEditingLogId(null);
        setFormPeriode('');
      }
      if (targetPeriode !== periode) setPeriode(targetPeriode);
      setReloadKey((k) => k + 1);
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Gagal menyimpan transaksi.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const exportExcel = () => {
    const data = members.map((m) => {
      const key = String(m.no_anggota || '').toUpperCase();
      const t = txMap.get(key);
      const row: Record<string, number | string> = { no_anggota: key, nama_angota: m.nama };
      for (const k of TX_KEYS) row[k as string] = t ? num(t, k as string) : 0;
      row.Jumlah_setoran = t ? hitungJumlahSetoran(t) : 0;
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, periode);
    XLSX.writeFile(wb, `Rekap Transaksi ${periode}.xlsx`);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: 0 });
      const mapped = raw
        .map((r) => {
          const no = String(r.no_anggota ?? r.noAnggota ?? r['No Anggota'] ?? '').trim().toUpperCase();
          const member = memberMap.get(no);
          const out: Record<string, unknown> = { no_anggota: no, nama_angota: member?.nama || String(r.nama_angota ?? r.nama ?? '') };
          for (const k of TX_KEYS) if (k in r) out[k] = Number(r[k]) || 0;
          out.Jumlah_setoran = hitungJumlahSetoran(out as unknown as TransaksiBulanan);
          return out;
        })
        .filter((r) => r.no_anggota);
      if (mapped.length === 0) {
        alert('Format file tidak dikenali. Pastikan ada kolom "no_anggota" dan kolom transaksi.');
        return;
      }
      const matched = mapped.filter((r) => memberMap.has(String(r.no_anggota)));
      if (matched.length === 0) {
        alert('Tidak ada nomor anggota pada file yang cocok dengan data anggota.');
        return;
      }
      if (!confirm(`Impor ${matched.length} baris transaksi dari "${file.name}" ke periode ${periodeLabel(periode)}?`)) return;
      setIsSubmitting(true);
      const result = await batchProcessTransaksiBulanan(matched as unknown as TransaksiBulanan[], periode, user?.name || 'Admin', file.name);
      if (result.errorCount > 0) throw new Error(result.errors[0]?.error || 'Terjadi kesalahan.');
      setMessage({ type: 'success', text: `${result.successCount} baris transaksi berhasil diimpor.` });
      setReloadKey((k) => k + 1);
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Gagal membaca file Excel.' });
    } finally {
      setIsSubmitting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const totalDraft = draft ? hitungJumlahSetoran(draft) : 0;
  const diambilDraft = draft ? totalPengambilan(draft) : 0;
  const pinjamBaruDraft = draft ? totalPenambahan(draft) : 0;

  return (
    <div>
      <Header title="Transaksi Anggota" description="Catat setoran, pengambilan simpanan, angsuran, dan pinjaman baru. Saldo dihitung otomatis." />

      {message && <div className={`kmsg ${message.type}`}>{message.text}</div>}

      <div className="kstat-grid">
        <div className="kstat">
          <div className="kstat-label">Setoran Bulan Ini</div>
          <div className="kstat-value">{rupiah(totalSetoran)}</div>
          <div className="kstat-hint">{periodeLabel(periode)}</div>
        </div>
        <div className="kstat">
          <div className="kstat-label">Anggota Bertransaksi</div>
          <div className="kstat-value">{aktif}</div>
          <div className="kstat-hint">Dari {members.length} anggota</div>
        </div>
        <div className="kstat">
          <div className="kstat-label">Pengambilan Simpanan</div>
          <div className="kstat-value">{rupiah(totalDiambil)}</div>
          <div className="kstat-hint">Dibayarkan ke anggota</div>
        </div>
        <div className="kstat">
          <div className="kstat-label">Pinjaman Baru</div>
          <div className="kstat-value">{rupiah(totalPinjamanBaru)}</div>
          <div className="kstat-hint">Dicairkan bulan ini</div>
        </div>
      </div>

      <section className="page-section">
        <div className="page-toolbar">
          <select className="toolbar-select" value={periode} onChange={(e) => { setPeriode(e.target.value); closeModal(); setOpenRow(null); }} disabled={loading}>
            {periodOptions.map((p) => (
              <option key={p} value={p}>{periodeLabel(p)}</option>
            ))}
          </select>
          <label className="toolbar-search">
            <span className="sr-only">Cari anggota</span>
            <input type="search" placeholder="Cari nama / no. anggota" value={q} onChange={(e) => setQ(e.target.value)} />
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
          </label>
          <label className="kcheck">
            <input type="checkbox" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} />
            Hanya yang bertransaksi
          </label>
          <span className="ksmall" style={{ marginLeft: 'auto' }}>{rows.length} anggota</span>
        </div>

        <div className="page-toolbar page-toolbar--right" style={{ marginTop: -8 }}>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={handleImport} />
          <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()} disabled={isSubmitting || !periode}>Impor Excel</button>
          <button type="button" className="btn-secondary" onClick={exportExcel} disabled={!periode}>Ekspor Rekap</button>
          <button type="button" className="btn-primary" onClick={() => { setDraft(blankTx('', '', today)); setEditingLogId(null); setMessage(null); }} disabled={!periode}>Tambah Transaksi</button>
        </div>

        <div className="table-shell">
          <div style={{ overflowX: 'auto' }}>
            <table className="ktable">
              <thead>
                <tr>
                  <th>Anggota</th>
                  <th className="num">Setoran</th>
                  <th className="num">Diambil</th>
                  <th className="num">Pinjaman Baru</th>
                  <th style={{ width: 160 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading || logsLoading ? (
                  <tr><td colSpan={5}><div className="kempty">Memuat transaksi...</div></td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={5}><div className="kempty">Tidak ada anggota yang cocok.</div></td></tr>
                ) : rows.map((m) => {
                  const key = String(m.no_anggota || '').toUpperCase();
                  const t = txMap.get(key);
                  const has = !!t && hasTx(t);
                  const setoran = t ? hitungJumlahSetoran(t) : 0;
                  const diambil = t ? totalPengambilan(t) : 0;
                  const baru = t ? totalPenambahan(t) : 0;
                  const isOpen = openRow === key;
                  return (
                    <Fragment key={key}>
                      <tr>
                        <td>
                          <strong>{m.nama}</strong>
                          <div className="ksmall">{key}</div>
                        </td>
                        <td className="num"><strong>{has ? rupiah(setoran) : <span className="ksmall">—</span>}</strong></td>
                        <td className="num">{diambil > 0 ? rupiah(diambil) : <span className="ksmall">—</span>}</td>
                        <td className="num">{baru > 0 ? rupiah(baru) : <span className="ksmall">—</span>}</td>
                        <td>
                          {has && (
                            <button type="button" className="kbtn sm" onClick={() => setOpenRow(isOpen ? null : key)}>
                              {isOpen ? 'Tutup' : 'Rincian'}
                            </button>
                          )}{' '}
                          <button type="button" className={`kbtn sm ${has ? '' : 'primary'}`} onClick={() => openEdit(m)}>
                            {has ? 'Ubah' : 'Isi'}
                          </button>
                        </td>
                      </tr>
                      {isOpen && t && (
                        <tr className="detail-row">
                          <td colSpan={5}>
                            <div className="kdetail-grid">
                              {txLines(t).length === 0 ? (
                                <span className="ksmall">Tidak ada rincian transaksi.</span>
                              ) : txLines(t).map((l) => (
                                <div className="kdetail-item" key={l.label}>
                                  <span>{l.label}</span>
                                  <strong style={{ color: l.arah === 'keluar' ? '#f6bd4b' : undefined }}>
                                    {l.arah === 'keluar' ? '− ' : ''}{rupiah(l.amount)}
                                  </strong>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <Modal
        isOpen={!!draft}
        onClose={closeModal}
        wide
        title={`${editingLogId ? 'Ubah Transaksi' : 'Tambah Transaksi'} — ${periodeLabel(formPeriode || periode)}`}
      >
        {draft && (
          <div>
            <div className="kform-grid" style={{ marginBottom: 14 }}>
              <div className="kfield">
                <label htmlFor="tx-periode">Periode</label>
                <select
                  id="tx-periode"
                  value={formPeriode}
                  onChange={(e) => changeFormPeriode(e.target.value)}
                  disabled={isSubmitting || switchingPeriode}
                >
                  {periodOptions.map((p) => (
                    <option key={p} value={p}>{periodeLabel(p)}</option>
                  ))}
                </select>
              </div>
              <div className="kfield">
                <label>Anggota</label>
                <select
                  value={String(draft.no_anggota || '').toUpperCase()}
                  onChange={(e) => setField('no_anggota', e.target.value)}
                  disabled={!!editingLogId}
                >
                  <option value="">— Pilih anggota —</option>
                  {members.map((m) => (
                    <option key={m.no_anggota} value={String(m.no_anggota || '').toUpperCase()}>
                      {m.no_anggota} — {m.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="kfield">
                <label>Tanggal Transaksi</label>
                <input
                  type="date"
                  value={draft.tanggal_transaksi || today}
                  onChange={(e) => setDraft({ ...draft, tanggal_transaksi: e.target.value })}
                />
              </div>
            </div>

            {draft.no_anggota && afterCalc && (
              <div className="kimpact">
                <div className="kimpact-item">
                  <span>Simpanan (sebelum → sesudah)</span>
                  <div><strong>{rupiah(beforeSimpanan)}</strong> → <strong className="pos">{rupiah(afterCalc.simpanan)}</strong></div>
                </div>
                <div className="kimpact-item">
                  <span>Pinjaman (sebelum → sesudah)</span>
                  <div><strong>{rupiah(beforePinjaman)}</strong> → <strong className="pos">{rupiah(afterCalc.pinjaman)}</strong></div>
                </div>
              </div>
            )}

            <div className="ksection-label">Setoran Bulan Ini</div>
            <div className="kform-grid">
              {SETORAN_KEYS.map((k) => (
                <div className="kfield" key={k}>
                  <label htmlFor={`tx-${k}`}>{LABEL_TX[k]}</label>
                  <input
                    id={`tx-${k}`}
                    type="text"
                    inputMode="numeric"
                    className="knum"
                    value={num(draft, k as string) ? num(draft, k as string).toLocaleString('id-ID') : ''}
                    placeholder="0"
                    onChange={(e) => setField(k, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="ksection-label">Pengambilan Simpanan</div>
            <div className="kform-grid">
              {PENGAMBILAN_KEYS.map((k) => (
                <div className="kfield" key={k}>
                  <label htmlFor={`tx-${k}`}>{LABEL_TX[k]}</label>
                  <input
                    id={`tx-${k}`}
                    type="text"
                    inputMode="numeric"
                    className="knum"
                    value={num(draft, k as string) ? num(draft, k as string).toLocaleString('id-ID') : ''}
                    placeholder="0"
                    onChange={(e) => setField(k, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="ksection-label">Penambahan Pinjaman</div>
            <div className="kform-grid">
              {PENAMBAHAN_KEYS.map((k) => (
                <div className="kfield" key={k}>
                  <label htmlFor={`tx-${k}`}>{LABEL_TX[k]}</label>
                  <input
                    id={`tx-${k}`}
                    type="text"
                    inputMode="numeric"
                    className="knum"
                    value={num(draft, k as string) ? num(draft, k as string).toLocaleString('id-ID') : ''}
                    placeholder="0"
                    onChange={(e) => setField(k, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="kcard" style={{ marginTop: 16 }}>
              <div className="kreport-line"><span>Jumlah Setoran (otomatis)</span><strong>{rupiah(totalDraft)}</strong></div>
              <div className="kreport-line"><span>Pengambilan Simpanan</span><strong>{rupiah(diambilDraft)}</strong></div>
              <div className="kreport-line"><span>Penambahan Pinjaman</span><strong>{rupiah(pinjamBaruDraft)}</strong></div>
            </div>

            <p className="ksmall" style={{ marginTop: 12 }}>
              Menyimpan transaksi akan menghitung ulang saldo keuangan anggota. Tanggal data: {formatTanggal(draft.tanggal_transaksi || today)}.
            </p>

            <div className="page-toolbar page-toolbar--right" style={{ marginTop: 16, marginBottom: 0 }}>
              <button type="button" className="btn-secondary" onClick={closeModal} disabled={isSubmitting}>Batal</button>
              <button type="button" className="btn-primary" onClick={save} disabled={isSubmitting}>
                {isSubmitting ? 'Memproses...' : editingLogId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminTransaksi;
