import { Keuangan, TransaksiBulanan, TransaksiLog } from '../types';

export type TxLike = Partial<TransaksiBulanan> & { no_anggota?: string; nama_angota?: string; periode?: string };

export const SETORAN_KEYS: (keyof TransaksiBulanan)[] = [
  'transaksi_simpanan_pokok',
  'transaksi_simpanan_wajib',
  'transaksi_simpanan_sukarela',
  'transaksi_simpanan_wisata',
  'transaksi_pinjaman_berjangka',
  'transaksi_pinjaman_khusus',
  'transaksi_simpanan_jasa',
  'transaksi_niaga',
  'transaksi_dana_perlaya',
  'transaksi_dana_katineng',
];

export const PENGAMBILAN_KEYS: (keyof TransaksiBulanan)[] = [
  'transaksi_pengambilan_simpanan_pokok',
  'transaksi_pengambilan_simpanan_wajib',
  'transaksi_pengambilan_simpanan_sukarela',
  'transaksi_pengambilan_simpanan_wisata',
];

export const PENAMBAHAN_KEYS: (keyof TransaksiBulanan)[] = [
  'transaksi_penambahan_pinjaman_berjangka',
  'transaksi_penambahan_pinjaman_khusus',
  'transaksi_penambahan_pinjaman_niaga',
];

export const TX_KEYS: (keyof TransaksiBulanan)[] = [...SETORAN_KEYS, ...PENGAMBILAN_KEYS, ...PENAMBAHAN_KEYS];

export const LABEL_TX: Record<string, string> = {
  transaksi_simpanan_pokok: 'Simpanan Pokok',
  transaksi_simpanan_wajib: 'Simpanan Wajib',
  transaksi_simpanan_sukarela: 'Simpanan Sukarela',
  transaksi_simpanan_wisata: 'Simpanan Wisata',
  transaksi_pinjaman_berjangka: 'Angsuran Pinjaman Berjangka',
  transaksi_pinjaman_khusus: 'Angsuran Pinjaman Khusus',
  transaksi_simpanan_jasa: 'Jasa Simpanan',
  transaksi_niaga: 'Niaga',
  transaksi_dana_perlaya: 'Dana Perlaya',
  transaksi_dana_katineng: 'Dana Katineng',
  transaksi_pengambilan_simpanan_pokok: 'Pengambilan Simpanan Pokok',
  transaksi_pengambilan_simpanan_wajib: 'Pengambilan Simpanan Wajib',
  transaksi_pengambilan_simpanan_sukarela: 'Pengambilan Simpanan Sukarela',
  transaksi_pengambilan_simpanan_wisata: 'Pengambilan Simpanan Wisata',
  transaksi_penambahan_pinjaman_berjangka: 'Pinjaman Berjangka Baru',
  transaksi_penambahan_pinjaman_khusus: 'Pinjaman Khusus Baru',
  transaksi_penambahan_pinjaman_niaga: 'Pinjaman Niaga Baru',
};

export const num = (obj: unknown, key: string): number => {
  const v = Number((obj as Record<string, unknown> | null | undefined)?.[key]);
  return Number.isFinite(v) ? v : 0;
};

export const sumKeys = (tx: TxLike, keys: (keyof TransaksiBulanan)[]): number =>
  keys.reduce((a, k) => a + num(tx, k as string), 0);

export const hitungJumlahSetoran = (tx: TxLike): number => sumKeys(tx, SETORAN_KEYS);

export const totalPengambilan = (tx: TxLike): number => sumKeys(tx, PENGAMBILAN_KEYS);

export const totalPenambahan = (tx: TxLike): number => sumKeys(tx, PENAMBAHAN_KEYS);

export const cashFlowOf = (tx: TxLike): number =>
  hitungJumlahSetoran(tx) - totalPengambilan(tx) - totalPenambahan(tx);

export const rupiah = (n: number): string =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number.isFinite(n) ? n : 0);

export const periodeLabel = (p: string): string => {
  if (!/^\d{4}-\d{2}$/.test(p || '')) return p || '-';
  return new Date(`${p}-02T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
};

export const formatTanggal = (iso: string): string => {
  if (!iso) return '-';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const prevPeriod = (p: string): string => {
  const [y, m] = (p || '').split('-').map(Number);
  if (!y || !m) return p;
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};

export const periodEnd = (p: string): string => {
  const [y, m] = (p || '').split('-').map(Number);
  if (!y || !m) return p || '-';
  const d = new Date(y, m, 0).getDate();
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
};

export type TxLine = { label: string; amount: number; arah: 'masuk' | 'keluar' };

export const txLines = (t: TxLike): TxLine[] => {
  const lines: TxLine[] = [];
  const add = (label: string, amount: number, arah: TxLine['arah'] = 'masuk') => {
    if (amount) lines.push({ label, amount, arah });
  };
  add('Simpanan Pokok', num(t, 'transaksi_simpanan_pokok'));
  add('Simpanan Wajib', num(t, 'transaksi_simpanan_wajib'));
  add('Simpanan Sukarela', num(t, 'transaksi_simpanan_sukarela'));
  add('Simpanan Wisata', num(t, 'transaksi_simpanan_wisata'));
  add('Angsuran Pinjaman Berjangka', num(t, 'transaksi_pinjaman_berjangka'));
  add('Angsuran Pinjaman Khusus', num(t, 'transaksi_pinjaman_khusus'));
  add('Jasa Simpanan', num(t, 'transaksi_simpanan_jasa'));
  add('Niaga', num(t, 'transaksi_niaga'));
  add('Dana Perlaya', num(t, 'transaksi_dana_perlaya'));
  add('Dana Katineng', num(t, 'transaksi_dana_katineng'));
  add('Pengambilan Simpanan Pokok', num(t, 'transaksi_pengambilan_simpanan_pokok'), 'keluar');
  add('Pengambilan Simpanan Wajib', num(t, 'transaksi_pengambilan_simpanan_wajib'), 'keluar');
  add('Pengambilan Simpanan Sukarela', num(t, 'transaksi_pengambilan_simpanan_sukarela'), 'keluar');
  add('Pengambilan Simpanan Wisata', num(t, 'transaksi_pengambilan_simpanan_wisata'), 'keluar');
  add('Pinjaman Berjangka Baru', num(t, 'transaksi_penambahan_pinjaman_berjangka'), 'keluar');
  add('Pinjaman Khusus Baru', num(t, 'transaksi_penambahan_pinjaman_khusus'), 'keluar');
  add('Pinjaman Niaga Baru', num(t, 'transaksi_penambahan_pinjaman_niaga'), 'keluar');
  return lines;
};

// Satu transaksi per anggota per bulan: pakai log paling awal (sama seperti logika rebuild).
export const dedupeLogs = (logs: TransaksiLog[]): TransaksiLog[] => {
  const groups = new Map<string, TransaksiLog[]>();
  for (const log of logs) {
    const key = String(log.no_anggota || '').trim().toUpperCase();
    if (!key) continue;
    const groupKey = `${key}|${log.periode || ''}`;
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey)!.push({ ...log, no_anggota: key });
  }
  const result: TransaksiLog[] = [];
  for (const group of groups.values()) {
    group.sort((a, b) => {
      const ta = new Date(a.log_time || '').getTime();
      const tb = new Date(b.log_time || '').getTime();
      return (Number.isFinite(ta) ? ta : 0) - (Number.isFinite(tb) ? tb : 0);
    });
    result.push(group[0]);
  }
  return result;
};

export const simpananAkhir = (k: Partial<Keuangan>): number =>
  num(k, 'akhir_simpanan_pokok') + num(k, 'akhir_simpanan_wajib') + num(k, 'akhir_simpanan_sukarela') + num(k, 'akhir_simpanan_wisata');

export const pinjamanAkhir = (k: Partial<Keuangan>): number =>
  num(k, 'akhir_pinjaman_berjangka') + num(k, 'akhir_pinjaman_khusus') + num(k, 'akhir_pinjaman_niaga');

export type Neraca = {
  aset: { kas: number; piutangBerjangka: number; piutangKhusus: number; piutangNiaga: number; total: number };
  kewajiban: {
    pokok: number; wajib: number; sukarela: number; wisata: number;
    danaPerlaya: number; danaKatineng: number; total: number;
  };
  ekuitas: { awal: number; shuBerjalan: number; total: number };
  totalPasiva: number;
  seimbang: boolean;
};

export const hitungNeraca = (
  history: Keuangan[],
  config: { saldoAwalKas: number },
  period: string,
): Neraca => {
  const inPeriod = history.filter((h) => h.periode === period);
  const upto = history.filter((h) => (h.periode || '') <= period);
  const yearPrefix = `${period.slice(0, 4)}-`;
  const yearUpto = upto.filter((h) => (h.periode || '').startsWith(yearPrefix));

  const flow = (h: Keuangan) => cashFlowOf(h as unknown as TxLike);
  const kas = (Number(config.saldoAwalKas) || 0) + upto.reduce((a, h) => a + flow(h), 0);

  const sum = (arr: Keuangan[], key: string) => arr.reduce((a, h) => a + num(h, key), 0);

  const piutangBerjangka = sum(inPeriod, 'akhir_pinjaman_berjangka');
  const piutangKhusus = sum(inPeriod, 'akhir_pinjaman_khusus');
  const piutangNiaga = sum(inPeriod, 'akhir_pinjaman_niaga');
  const totalAset = kas + piutangBerjangka + piutangKhusus + piutangNiaga;

  const pokok = sum(inPeriod, 'akhir_simpanan_pokok');
  const wajib = sum(inPeriod, 'akhir_simpanan_wajib');
  const sukarela = sum(inPeriod, 'akhir_simpanan_sukarela');
  const wisata = sum(inPeriod, 'akhir_simpanan_wisata');
  const danaPerlaya = sum(upto, 'transaksi_dana_perlaya');
  const danaKatineng = sum(upto, 'transaksi_dana_katineng');
  const totalKewajiban = pokok + wajib + sukarela + wisata + danaPerlaya + danaKatineng;

  const phu = hitungPhu(yearUpto);
  const ekuitasAwal = totalAset - totalKewajiban - phu.shu;

  return {
    aset: { kas, piutangBerjangka, piutangKhusus, piutangNiaga, total: totalAset },
    kewajiban: { pokok, wajib, sukarela, wisata, danaPerlaya, danaKatineng, total: totalKewajiban },
    ekuitas: { awal: ekuitasAwal, shuBerjalan: phu.shu, total: ekuitasAwal + phu.shu },
    totalPasiva: totalKewajiban + ekuitasAwal + phu.shu,
    seimbang: Math.abs(totalAset - (totalKewajiban + ekuitasAwal + phu.shu)) < 1,
  };
};

export const hitungPhu = (history: Keuangan[]) => {
  const jasa = history.reduce((a, h) => a + num(h, 'transaksi_simpanan_jasa'), 0);
  const niaga = history.reduce((a, h) => a + num(h, 'transaksi_niaga'), 0);
  return {
    pendapatanJasa: jasa,
    pendapatanNiaga: niaga,
    totalPendapatan: jasa + niaga,
    beban: 0,
    shu: jasa + niaga,
  };
};

export const kasSebelum = (history: Keuangan[], config: { saldoAwalKas: number }, period: string): number => {
  const prev = prevPeriod(period);
  const flow = history
    .filter((h) => (h.periode || '') <= prev)
    .reduce((a, h) => a + cashFlowOf(h as unknown as TxLike), 0);
  return (Number(config.saldoAwalKas) || 0) + flow;
};

export type JournalRow = {
  tanggal: string;
  uraian: string;
  akun: string;
  debet: number;
  kredit: number;
  saldo: number;
};

export const jurnalKas = (transactions: TxLike[], saldoAwal: number): JournalRow[] => {
  const rows: JournalRow[] = [];
  let saldo = Number(saldoAwal) || 0;
  const push = (tanggal: string, uraian: string, akun: string, debet: number, kredit: number) => {
    saldo += debet - kredit;
    rows.push({ tanggal, uraian, akun, debet, kredit, saldo });
  };

  const sorted = [...transactions].sort((a, b) => String(a.periode || '').localeCompare(String(b.periode || '')));
  for (const t of sorted) {
    const tgl = periodEnd(String(t.periode || ''));
    const nama = t.nama_angota || t.no_anggota || '';
    const kode = t.no_anggota || '';
    const g = (k: string) => num(t, k);

    const masuk =
      g('transaksi_simpanan_pokok') + g('transaksi_simpanan_wajib') + g('transaksi_simpanan_sukarela') + g('transaksi_simpanan_wisata') +
      g('transaksi_pinjaman_berjangka') + g('transaksi_pinjaman_khusus') + g('transaksi_simpanan_jasa') +
      g('transaksi_niaga') + g('transaksi_dana_perlaya') + g('transaksi_dana_katineng');
    if (masuk > 0) push(tgl, `Setoran ${kode} — ${nama}`, 'Kas', masuk, 0);

    const simpPokok = g('transaksi_simpanan_pokok') - g('transaksi_pengambilan_simpanan_pokok');
    const simpWajib = g('transaksi_simpanan_wajib') - g('transaksi_pengambilan_simpanan_wajib');
    const simpSukarela = g('transaksi_simpanan_sukarela') - g('transaksi_pengambilan_simpanan_sukarela');
    const simpWisata = g('transaksi_simpanan_wisata') - g('transaksi_pengambilan_simpanan_wisata');
    if (simpPokok !== 0) push(tgl, `Simpanan Pokok ${kode}`, 'Simpanan Pokok', -simpPokok, simpPokok);
    if (simpWajib !== 0) push(tgl, `Simpanan Wajib ${kode}`, 'Simpanan Wajib', -simpWajib, simpWajib);
    if (simpSukarela !== 0) push(tgl, `Simpanan Sukarela ${kode}`, 'Simpanan Sukarela', -simpSukarela, simpSukarela);
    if (simpWisata !== 0) push(tgl, `Simpanan Wisata ${kode}`, 'Simpanan Wisata', -simpWisata, simpWisata);
    if (g('transaksi_pinjaman_berjangka')) push(tgl, `Angsuran Berjangka ${kode}`, 'Piutang Pinjaman Berjangka', 0, g('transaksi_pinjaman_berjangka'));
    if (g('transaksi_pinjaman_khusus')) push(tgl, `Angsuran Khusus ${kode}`, 'Piutang Pinjaman Khusus', 0, g('transaksi_pinjaman_khusus'));
    if (g('transaksi_simpanan_jasa')) push(tgl, `Jasa Simpanan ${kode}`, 'Pendapatan Jasa Simpanan', 0, g('transaksi_simpanan_jasa'));
    if (g('transaksi_niaga')) push(tgl, `Niaga ${kode}`, 'Pendapatan Niaga', 0, g('transaksi_niaga'));
    if (g('transaksi_dana_perlaya')) push(tgl, `Dana Perlaya ${kode}`, 'Dana Perlaya', 0, g('transaksi_dana_perlaya'));
    if (g('transaksi_dana_katineng')) push(tgl, `Dana Katineng ${kode}`, 'Dana Katineng', 0, g('transaksi_dana_katineng'));

    const keluarSimpanan =
      g('transaksi_pengambilan_simpanan_pokok') + g('transaksi_pengambilan_simpanan_wajib') +
      g('transaksi_pengambilan_simpanan_sukarela') + g('transaksi_pengambilan_simpanan_wisata');
    if (keluarSimpanan > 0) push(tgl, `Pengambilan Simpanan ${kode} — ${nama}`, 'Simpanan Anggota', keluarSimpanan, 0);
    if (g('transaksi_pengambilan_simpanan_pokok')) push(tgl, `Simpanan Pokok ${kode}`, 'Kas', 0, g('transaksi_pengambilan_simpanan_pokok'));
    if (g('transaksi_pengambilan_simpanan_wajib')) push(tgl, `Simpanan Wajib ${kode}`, 'Kas', 0, g('transaksi_pengambilan_simpanan_wajib'));
    if (g('transaksi_pengambilan_simpanan_sukarela')) push(tgl, `Simpanan Sukarela ${kode}`, 'Kas', 0, g('transaksi_pengambilan_simpanan_sukarela'));
    if (g('transaksi_pengambilan_simpanan_wisata')) push(tgl, `Simpanan Wisata ${kode}`, 'Kas', 0, g('transaksi_pengambilan_simpanan_wisata'));

    const pinjamBaru =
      g('transaksi_penambahan_pinjaman_berjangka') + g('transaksi_penambahan_pinjaman_khusus') + g('transaksi_penambahan_pinjaman_niaga');
    if (pinjamBaru > 0) push(tgl, `Pencairan Pinjaman ${kode} — ${nama}`, 'Piutang Pinjaman', pinjamBaru, 0);
    if (g('transaksi_penambahan_pinjaman_berjangka')) push(tgl, `Pinjaman Berjangka ${kode}`, 'Kas', 0, g('transaksi_penambahan_pinjaman_berjangka'));
    if (g('transaksi_penambahan_pinjaman_khusus')) push(tgl, `Pinjaman Khusus ${kode}`, 'Kas', 0, g('transaksi_penambahan_pinjaman_khusus'));
    if (g('transaksi_penambahan_pinjaman_niaga')) push(tgl, `Pinjaman Niaga ${kode}`, 'Kas', 0, g('transaksi_penambahan_pinjaman_niaga'));
  }
  return rows;
};
