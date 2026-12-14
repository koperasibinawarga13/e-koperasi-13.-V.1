import React, { useEffect, useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import StatCard from '../../components/StatCard';
import { UsersIcon, ChartBarIcon, CreditCardIcon, BuildingOfficeIcon, CheckIcon, XMarkIcon } from '../../components/icons/Icons';
import { getAnggota } from '../../services/anggotaService';
import { getKeuangan } from '../../services/keuanganService';
import { getPengajuanPinjamanByStatus, updatePengajuanStatus } from '../../services/pinjamanService';
import { getLogsByPeriod } from '../../services/transaksiLogService';
import { Keuangan, PengajuanPinjaman, TransaksiLog } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { Activity } from 'lucide-react';

const AdminDashboard: React.FC = () => {
    const [stats, setStats] = useState({
        totalAnggota: 0,
        totalSimpanan: 0,
        totalPinjaman: 0,
        saldoKas: 0,
    });
    const [chartData, setChartData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [pendingLoans, setPendingLoans] = useState<PengajuanPinjaman[]>([]);
    const [recentLogs, setRecentLogs] = useState<TransaksiLog[]>([]);
    const [topMembers, setTopMembers] = useState<Keuangan[]>([]);
    const [isUpdatingLoan, setIsUpdatingLoan] = useState<string | null>(null);

    const CHART_COLORS = ['#1769D2', '#0D9488', '#4F8CD7', '#F59E0B', '#0B7D73', '#64748B'];
    const { user } = useAuth();

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const now = new Date();
                const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                const [anggotaData, keuanganData, pendingLoansData, logsData] = await Promise.all([
                    getAnggota(),
                    getKeuangan(),
                    getPengajuanPinjamanByStatus('Menunggu Persetujuan'),
                    getLogsByPeriod(currentPeriod),
                ]);

                const totalSimpanan = keuanganData.reduce((acc, curr) => acc + (curr.jumlah_total_simpanan || 0), 0);
                const totalPinjaman = keuanganData.reduce((acc, curr) => acc + (curr.jumlah_total_pinjaman || 0), 0);
                
                setStats({
                    totalAnggota: anggotaData.length,
                    totalSimpanan,
                    totalPinjaman,
                    saldoKas: totalSimpanan - totalPinjaman,
                });

                setPendingLoans(pendingLoansData);
                setTopMembers(
                    [...keuanganData]
                        .sort((a, b) => (b.jumlah_total_simpanan || 0) - (a.jumlah_total_simpanan || 0))
                        .slice(0, 5)
                );
                setRecentLogs(
                    logsData
                        .sort((a, b) => new Date(b.log_time).getTime() - new Date(a.log_time).getTime())
                        .slice(0, 5)
                );

                // Prepare data for the chart: Aggregate final balances
                const finalBalanceTotals = keuanganData.reduce((acc, curr) => {
                    acc.wajib += curr.akhir_simpanan_wajib || 0;
                    acc.sukarela += curr.akhir_simpanan_sukarela || 0;
                    acc.wisata += curr.akhir_simpanan_wisata || 0;
                    acc.pinjamanBerjangka += curr.akhir_pinjaman_berjangka || 0;
                    acc.pinjamanKhusus += curr.akhir_pinjaman_khusus || 0;
                    acc.pinjamanNiaga += curr.akhir_pinjaman_niaga || 0;
                    return acc;
                }, {
                    wajib: 0,
                    sukarela: 0,
                    wisata: 0,
                    pinjamanBerjangka: 0,
                    pinjamanKhusus: 0,
                    pinjamanNiaga: 0,
                });

                const aggregatedChartData = [
                    { name: 'Simpanan Wajib', total: finalBalanceTotals.wajib },
                    { name: 'Simpanan Sukarela', total: finalBalanceTotals.sukarela },
                    { name: 'Simpanan Wisata', total: finalBalanceTotals.wisata },
                    { name: 'Pinjaman Berjangka', total: finalBalanceTotals.pinjamanBerjangka },
                    { name: 'Pinjaman Khusus', total: finalBalanceTotals.pinjamanKhusus },
                    { name: 'Pinjaman Niaga', total: finalBalanceTotals.pinjamanNiaga },
                ];
                
                setChartData(aggregatedChartData);

            } catch (error) {
                console.error("Failed to fetch dashboard data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);
    
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
    };

    const handleLoanAction = async (id: string, action: 'Disetujui' | 'Ditolak') => {
        if (!window.confirm(`Apakah Anda yakin ingin ${action === 'Disetujui' ? 'menyetujui' : 'menolak'} pengajuan ini?`)) {
            return;
        }
        
        setIsUpdatingLoan(id);
        try {
            await updatePengajuanStatus(id, action);
            setPendingLoans(prevLoans => prevLoans.filter(loan => loan.id !== id));
        } catch (error) {
            console.error(`Failed to ${action} loan:`, error);
            alert(`Gagal memperbarui status pengajuan. Silakan coba lagi.`);
        } finally {
            setIsUpdatingLoan(null);
        }
    };

    if (isLoading) {
        return (
             <div>
                <Header title="Dashboard Admin" />
                <div className="text-center p-10">Memuat data dashboard...</div>
            </div>
        )
    }

    return (
        <div>
            <Header title="Dashboard Admin" />
            <section className="dashboard-welcome">
                <div>
                    <h2>Selamat datang, {user?.name || 'Admin'}</h2>
                    <p>Berikut ringkasan kondisi keuangan koperasi saat ini.</p>
                </div>
            </section>
            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-4 mb-8">
                <StatCard title="Total Anggota" value={stats.totalAnggota.toLocaleString('id-ID')} icon={<UsersIcon className="w-6 h-6" />} iconBgColor="bg-primary" />
                <StatCard title="Total Simpanan" value={formatCurrency(stats.totalSimpanan)} icon={<CreditCardIcon className="w-6 h-6" />} iconBgColor="bg-secondary" />
                <StatCard title="Total Pinjaman" value={formatCurrency(stats.totalPinjaman)} icon={<ChartBarIcon className="w-6 h-6" />} iconBgColor="bg-accent" />
                <StatCard title="Saldo Kas" value={formatCurrency(stats.saldoKas)} icon={<BuildingOfficeIcon className="w-6 h-6" />} iconBgColor="bg-rose-500" />
            </div>
            <div className="grid grid-cols-1 2xl:grid-cols-3 gap-6">
            <section className="bg-surface p-6 rounded-xl 2xl:col-span-2">
                <h2 className="text-lg md:text-xl font-bold text-dark mb-4">Komposisi Saldo Akhir</h2>
                 {chartData.length > 0 ? (
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <BarChart data={chartData} margin={{ top: 16, right: 18, left: 4, bottom: 12 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0"/>
                                <XAxis dataKey="name" angle={-15} textAnchor="end" height={58} tick={{ fill: '#64748B', fontSize: 11 }} />
                                <YAxis tickFormatter={(tick) => `${(tick / 1000000).toLocaleString('id-ID')} Jt`} tick={{ fill: '#64748B', fontSize: 12 }}/>
                                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #E2E8F0', borderRadius: '10px', color: '#172B4D' }} cursor={{fill: 'rgba(23, 105, 210, 0.08)'}}/>
                                <Legend wrapperStyle={{ color: '#64748B', fontSize: 12 }}/>
                                <Bar dataKey="total" name="Total Saldo Akhir">
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                 ) : (
                    <p className="text-center text-gray-text py-10">Data tidak tersedia untuk menampilkan grafik.</p>
                 )}
            </section>
            <section className="bg-surface p-6 rounded-xl">
                <div className="flex items-center gap-2 mb-4">
                    <Activity size={18} className="text-primary" aria-hidden="true" />
                    <h2 className="text-lg md:text-xl font-bold text-dark">Aktivitas Terbaru</h2>
                </div>
                {recentLogs.length > 0 ? (
                    <div className="dashboard-activity-list">
                        {recentLogs.map(log => (
                            <div key={log.id} className="dashboard-activity-row">
                                <span className="dashboard-activity-marker" aria-hidden="true" />
                                <div className="min-w-0 flex-1">
                                    <p className="dashboard-activity-title">
                                        {log.type === 'UPLOAD BULANAN' ? 'Unggah transaksi bulanan' : log.type === 'EDIT' ? 'Perubahan transaksi' : 'Transaksi baru'}
                                    </p>
                                    <p className="dashboard-activity-detail">
                                        {log.nama_angota || 'Anggota'} · {log.no_anggota}
                                    </p>
                                </div>
                                <time className="dashboard-activity-time" dateTime={log.log_time}>
                                    {new Date(log.log_time).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                </time>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-gray-text py-6">Belum ada aktivitas pada periode berjalan.</p>
                )}
            </section>
            </div>

            <section className="bg-surface p-6 rounded-xl mt-6">
                <div className="page-section-heading">
                    <div>
                        <h2>Rincian Keuangan Anggota</h2>
                        <p>Lima anggota dengan total simpanan terbesar.</p>
                    </div>
                    <Link to="/admin/laporan" className="btn-secondary">Lihat laporan lengkap</Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-text">
                        <thead>
                            <tr>
                                <th className="px-4 py-3 font-semibold">No. Anggota</th>
                                <th className="px-4 py-3 font-semibold">Nama</th>
                                <th className="px-4 py-3 font-semibold text-right">Total Simpanan</th>
                                <th className="px-4 py-3 font-semibold text-right">Total Pinjaman</th>
                            </tr>
                        </thead>
                        <tbody>
                            {topMembers.map(member => (
                                <tr key={member.no_anggota}>
                                    <td className="px-4 py-3 font-medium text-dark">{member.no_anggota}</td>
                                    <td className="px-4 py-3 text-dark">{member.nama_angota}</td>
                                    <td className="px-4 py-3 text-right">{formatCurrency(member.jumlah_total_simpanan || 0)}</td>
                                    <td className="px-4 py-3 text-right">{formatCurrency(member.jumlah_total_pinjaman || 0)}</td>
                                </tr>
                            ))}
                            {topMembers.length === 0 && (
                                <tr><td colSpan={4} className="table-empty-state">Data keuangan anggota belum tersedia.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="bg-surface p-6 rounded-xl mt-6">
                <h2 className="text-lg md:text-xl font-bold text-dark mb-4">Pengajuan Pinjaman Baru</h2>
                {pendingLoans.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-gray-text">
                            <thead className="text-xs text-gray-text uppercase">
                                <tr>
                                    <th className="px-4 py-4 font-semibold">Nama Anggota</th>
                                    <th className="px-4 py-4 font-semibold">Jenis</th>
                                    <th className="px-4 py-4 font-semibold">Tanggal</th>
                                    <th className="px-4 py-4 font-semibold text-right">Jumlah Pinjaman</th>
                                    <th className="px-4 py-4 font-semibold text-center">Jangka Waktu</th>
                                    <th className="px-4 py-4 font-semibold text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pendingLoans.map(loan => (
                                    <tr key={loan.id} className="border-t border-zinc-800 hover:bg-zinc-900 transition-colors">
                                        <td className="px-4 py-4 font-medium text-dark">{loan.nama_anggota}</td>
                                        <td className="px-4 py-4 font-semibold">{loan.jenis_pinjaman}</td>
                                        <td className="px-4 py-4">{new Date(loan.tanggal_pengajuan).toLocaleDateString('id-ID')}</td>
                                        <td className="px-4 py-4 text-right">{formatCurrency(loan.pokok_pinjaman)}</td>
                                        <td className="px-4 py-4 text-center">{loan.jangka_waktu ? `${loan.jangka_waktu} bulan` : '-'}</td>
                                        <td className="px-4 py-4 text-center">
                                            <div className="flex justify-center gap-2">
                                                <button
                                                    onClick={() => handleLoanAction(loan.id!, 'Disetujui')}
                                                    disabled={isUpdatingLoan === loan.id}
                                                    className="p-2 rounded-full bg-green-500/10 text-green-400 hover:bg-green-500/20 disabled:opacity-50"
                                                    title="Setujui"
                                                >
                                                    <CheckIcon className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleLoanAction(loan.id!, 'Ditolak')}
                                                    disabled={isUpdatingLoan === loan.id}
                                                    className="p-2 rounded-full bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                                                    title="Tolak"
                                                >
                                                    <XMarkIcon className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-center text-gray-text py-6">Tidak ada pengajuan pinjaman baru.</p>
                )}
            </section>
        </div>
    );
};

export default AdminDashboard;