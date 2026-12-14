import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import { PengajuanPinjaman } from '../../types';
import { CheckIcon, XMarkIcon } from '../../components/icons/Icons';
import { getAllPengajuanPinjaman, updatePengajuanStatus } from '../../services/pinjamanService';
import Modal from '../../components/Modal';
import TablePagination from '../../components/TablePagination';

type StatusFilter = 'Semua' | 'Menunggu Persetujuan' | 'Disetujui' | 'Ditolak';
const PAGE_SIZE = 10;

const AdminPinjaman: React.FC = () => {
    const [pinjamanList, setPinjamanList] = useState<PengajuanPinjaman[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<StatusFilter>('Menunggu Persetujuan');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    
    // State for action modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentPinjaman, setCurrentPinjaman] = useState<PengajuanPinjaman | null>(null);
    const [actionType, setActionType] = useState<'Disetujui' | 'Ditolak' | null>(null);
    const [adminNotes, setAdminNotes] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        const fetchPinjaman = async () => {
            setIsLoading(true);
            const data = await getAllPengajuanPinjaman();
            setPinjamanList(data);
            setIsLoading(false);
        };
        fetchPinjaman();
    }, []);

    const handleActionClick = (pinjaman: PengajuanPinjaman, type: 'Disetujui' | 'Ditolak') => {
        setCurrentPinjaman(pinjaman);
        setActionType(type);
        setAdminNotes(pinjaman.catatan_admin || ''); // Pre-fill with existing notes
        setIsModalOpen(true);
    };

    const handleConfirmAction = async () => {
        if (!currentPinjaman || !actionType) return;
        
        setIsUpdating(true);
        try {
            await updatePengajuanStatus(currentPinjaman.id!, actionType, adminNotes);
            setPinjamanList(prevList =>
                prevList.map(p => (p.id === currentPinjaman.id ? { ...p, status: actionType, catatan_admin: adminNotes } : p))
            );
            closeModal();
        } catch (error) {
            console.error("Failed to update status:", error);
            alert("Gagal memperbarui status.");
        } finally {
            setIsUpdating(false);
        }
    };
    
    const closeModal = () => {
        setIsModalOpen(false);
        setCurrentPinjaman(null);
        setActionType(null);
        setAdminNotes('');
    };

    const filteredPinjaman = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        return pinjamanList.filter(p => {
            const matchesStatus = activeTab === 'Semua' || p.status === activeTab;
            const matchesSearch = !query ||
                p.nama_anggota.toLowerCase().includes(query) ||
                p.no_anggota.toLowerCase().includes(query);
            return matchesStatus && matchesSearch;
        });
    }, [pinjamanList, activeTab, searchTerm]);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchTerm]);

    useEffect(() => {
        const lastPage = Math.max(1, Math.ceil(filteredPinjaman.length / PAGE_SIZE));
        setCurrentPage(page => Math.min(page, lastPage));
    }, [filteredPinjaman.length]);

    const visiblePinjaman = filteredPinjaman.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
    };

    const StatusBadge: React.FC<{ status: PengajuanPinjaman['status'] }> = ({ status }) => {
        const statusClass = status === 'Menunggu Persetujuan'
            ? 'status-badge--warning'
            : status === 'Disetujui'
                ? 'status-badge--success'
                : 'status-badge--danger';
        return <span className={`status-badge ${statusClass}`}>{status}</span>;
    };

    return (
        <div>
            <Header title="Pengajuan Pinjaman" />
            <section className="page-section">
                <div className="page-section-heading">
                    <div>
                        <h2>Daftar Pengajuan</h2>
                        <p>Tinjau status dan kelola permohonan pinjaman anggota.</p>
                    </div>
                    <span className="page-section-count">{filteredPinjaman.length.toLocaleString('id-ID')} pengajuan</span>
                </div>
                <div className="loan-list-toolbar">
                    <nav className="loan-tabs" aria-label="Filter status pengajuan">
                        {(['Menunggu Persetujuan', 'Disetujui', 'Ditolak', 'Semua'] as StatusFilter[]).map(tab => (
                            <button
                                type="button"
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`loan-tab ${activeTab === tab ? 'is-active' : ''}`}
                                aria-pressed={activeTab === tab}
                            >
                                {tab}
                            </button>
                        ))}
                    </nav>
                    <label className="toolbar-search loan-search">
                        <span className="sr-only">Cari nama atau nomor anggota</span>
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={event => setSearchTerm(event.target.value)}
                            placeholder="Cari nama atau nomor anggota"
                        />
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-4-4" />
                        </svg>
                    </label>
                </div>

                <div className="table-shell">
                <div className="overflow-x-auto">
                    {isLoading ? (
                        <p className="table-empty-state">Memuat data pengajuan...</p>
                    ) : visiblePinjaman.length > 0 ? (
                        <table className="w-full text-sm text-left text-gray-text">
                            <thead className="text-xs text-gray-text uppercase">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">No. Pengajuan</th>
                                    <th className="px-4 py-3 font-semibold">Nama Anggota</th>
                                    <th className="px-4 py-3 font-semibold">Jenis Pinjaman</th>
                                    <th className="px-4 py-3 font-semibold">Tanggal</th>
                                    <th className="px-4 py-3 font-semibold text-right">Jumlah</th>
                                    <th className="px-4 py-3 font-semibold text-center">Jangka Waktu</th>
                                    <th className="px-4 py-3 font-semibold text-center">Status</th>
                                    <th className="px-4 py-3 font-semibold">Catatan Admin</th>
                                    <th className="px-4 py-3 font-semibold text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visiblePinjaman.map(p => (
                                    <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3">
                                            <Link to={`/admin/pinjaman/${p.id}`} className="text-primary font-semibold hover:underline">
                                                {`${p.no_anggota.replace(/-/g, '')}${new Date(p.tanggal_pengajuan).toLocaleDateString('sv-SE').replace(/-/g, '')}`}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 font-medium text-dark">{p.nama_anggota}</td>
                                        <td className="px-4 py-3 font-semibold">{p.jenis_pinjaman}</td>
                                        <td className="px-4 py-3">{new Date(p.tanggal_pengajuan).toLocaleDateString('id-ID')}</td>
                                        <td className="px-4 py-3 text-right">{formatCurrency(p.pokok_pinjaman)}</td>
                                        <td className="px-4 py-3 text-center">{p.jangka_waktu ? `${p.jangka_waktu} bulan` : '-'}</td>
                                        <td className="px-4 py-3 text-center"><StatusBadge status={p.status} /></td>
                                        <td className="px-4 py-3 text-xs max-w-xs truncate">{p.catatan_admin || '-'}</td>
                                        <td className="px-4 py-3">
                                            {p.status === 'Menunggu Persetujuan' ? (
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleActionClick(p, 'Disetujui')}
                                                        className="icon-action-button loan-action-approve"
                                                        title="Setujui"
                                                        aria-label={`Setujui pengajuan ${p.nama_anggota}`}
                                                    >
                                                        <CheckIcon className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleActionClick(p, 'Ditolak')}
                                                        className="icon-action-button icon-action-button--danger"
                                                        title="Tolak"
                                                        aria-label={`Tolak pengajuan ${p.nama_anggota}`}
                                                    >
                                                        <XMarkIcon className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="text-center text-slate-400">-</div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="table-empty-state">Tidak ada pengajuan dengan status “{activeTab}”.</p>
                    )}
                </div>
                {!isLoading && (
                    <TablePagination
                        currentPage={currentPage}
                        pageSize={PAGE_SIZE}
                        totalItems={filteredPinjaman.length}
                        onPageChange={setCurrentPage}
                    />
                )}
                </div>
            </section>
            
            <Modal isOpen={isModalOpen} onClose={closeModal} title={`${actionType} Pengajuan Pinjaman`}>
                <div>
                    <p className="mb-4 text-dark">
                        Anda akan <span className="font-bold">{actionType?.toLowerCase()}</span> pengajuan untuk <span className="font-bold">{currentPinjaman?.nama_anggota}</span>.
                    </p>
                    <div>
                        <label htmlFor="adminNotes" className="block text-sm font-medium text-gray-text">
                           Catatan / Alasan (Opsional)
                        </label>
                        <textarea
                            id="adminNotes"
                            value={adminNotes}
                            onChange={(e) => setAdminNotes(e.target.value)}
                            rows={4}
                            className="mt-1 block w-full bg-slate-100 rounded-md p-2 text-dark"
                            placeholder={actionType === 'Ditolak' ? 'Contoh: Total pinjaman aktif melebihi batas.' : 'Contoh: Disetujui dengan syarat...'}
                        />
                    </div>
                     <div className="flex justify-end gap-4 mt-6">
                        <button onClick={closeModal} className="bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-semibold hover:bg-slate-300">Batal</button>
                        <button
                            onClick={handleConfirmAction}
                            disabled={isUpdating}
                            className={`px-4 py-2 rounded-lg font-semibold text-white disabled:bg-slate-400 ${actionType === 'Disetujui' ? 'bg-secondary hover:bg-secondary-dark' : 'bg-red-600 hover:bg-red-700'}`}
                        >
                            {isUpdating ? 'Memproses...' : `Konfirmasi & ${actionType}`}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default AdminPinjaman;