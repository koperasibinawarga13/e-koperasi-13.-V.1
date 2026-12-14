import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import { Anggota } from '../../types';
import { PlusIcon, PencilIcon, TrashIcon, UploadIcon, SwitchHorizontalIcon, UserCircleIcon } from '../../components/icons/Icons';
import Modal from '../../components/Modal';
import AnggotaForm from '../../components/AnggotaForm';
import TablePagination from '../../components/TablePagination';
import { getAnggota, addAnggota, updateAnggota, deleteAnggota, migrateAnggotaStatus, deleteAllAnggota } from '../../services/anggotaService';

const STATUS_PREFIXES = ['AK', 'PB', 'WL', 'TT'];
const PAGE_SIZE = 10;

type MemberStatusFilter = 'all' | 'active' | 'unregistered' | 'inactive';

const getMemberStatus = (anggota: Anggota): MemberStatusFilter => {
    if (anggota.status === 'Tidak Aktif') return 'inactive';
    return anggota.password ? 'active' : 'unregistered';
};

const AdminAnggota: React.FC = () => {
    const [anggotaList, setAnggotaList] = useState<Anggota[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<MemberStatusFilter>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAnggota, setSelectedAnggota] = useState<Anggota | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();
    
    // State for status change modal
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
    const [selectedAnggotaForStatusChange, setSelectedAnggotaForStatusChange] = useState<Anggota | null>(null);
    const [confirmationInput, setConfirmationInput] = useState('');
    const [isMigrating, setIsMigrating] = useState(false);
    const [newStatusPrefix, setNewStatusPrefix] = useState<string>('');
    
    // State for delete all modal
    const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
    const [deleteAllConfirmation, setDeleteAllConfirmation] = useState('');
    const [isDeletingAll, setIsDeletingAll] = useState(false);
    const CONFIRMATION_TEXT = 'HAPUS SEMUA ANGGOTA';


    useEffect(() => {
        const fetchAnggota = async () => {
            setIsLoading(true);
            const data = await getAnggota();
            setAnggotaList(data);
            setIsLoading(false);
        };
        fetchAnggota();
    }, []);

    const handleAdd = () => {
        setSelectedAnggota(null);
        setIsModalOpen(true);
    };

    const handleEdit = (anggota: Anggota) => {
        setSelectedAnggota(anggota);
        setIsModalOpen(true);
    };
    
    const handleDelete = async (id: string) => {
        if(window.confirm('Apakah Anda yakin ingin menghapus anggota ini?')) {
            await deleteAnggota(id);
            setAnggotaList(anggotaList.filter(a => a.id !== id));
        }
    };

    const handleSave = async (anggotaData: Anggota) => {
        if (selectedAnggota) {
            // Update
            const updatedAnggota = await updateAnggota(anggotaData);
            setAnggotaList(anggotaList.map(a => a.id === updatedAnggota.id ? updatedAnggota : a));
        } else {
            // Add
            const { id, ...newAnggotaData } = anggotaData; // remove the temporary id
            const newAnggota = await addAnggota(newAnggotaData);
            setAnggotaList([...anggotaList, newAnggota]);
        }
        setIsModalOpen(false);
        setSelectedAnggota(null);
    };
    
     const handleStatusChangeClick = (anggota: Anggota) => {
        setSelectedAnggotaForStatusChange(anggota);
        const oldPrefix = anggota.no_anggota.split('-')[0];
        const newPrefixOptions = STATUS_PREFIXES.filter(p => p !== oldPrefix);
        if (newPrefixOptions.length > 0) {
            setNewStatusPrefix(newPrefixOptions[0]);
        } else {
            setNewStatusPrefix('');
        }
        setIsStatusModalOpen(true);
    };

    const handleConfirmStatusChange = async () => {
        if (!selectedAnggotaForStatusChange || !newStatusPrefix) return;

        const oldNoAnggota = selectedAnggotaForStatusChange.no_anggota;
        const oldPrefix = oldNoAnggota.split('-')[0];
        const numberPart = oldNoAnggota.substring(oldPrefix.length + 1);
        const newNoAnggota = `${newStatusPrefix}-${numberPart}`;


        if (confirmationInput !== newNoAnggota) {
            alert("Kode konfirmasi tidak sesuai. Mohon ketik kode baru dengan benar.");
            return;
        }

        setIsMigrating(true);
        try {
            await migrateAnggotaStatus(selectedAnggotaForStatusChange, newNoAnggota);
            setAnggotaList(prev => prev.map(a => a.id === selectedAnggotaForStatusChange.id ? {...a, no_anggota: newNoAnggota} : a));
            handleCloseStatusModal();
            alert("Status anggota berhasil diubah dan semua data terkait telah dimigrasikan.");
        } catch(error: any) {
            alert(error.message);
        } finally {
            setIsMigrating(false);
        }
    };

    const handleCloseStatusModal = () => {
        setIsStatusModalOpen(false);
        setSelectedAnggotaForStatusChange(null);
        setConfirmationInput('');
        setNewStatusPrefix('');
    };

    const openDeleteAllModal = () => {
        setIsDeleteAllModalOpen(true);
    };

    const closeDeleteAllModal = () => {
        setIsDeleteAllModalOpen(false);
        setDeleteAllConfirmation('');
    };

    const handleDeleteAll = async () => {
        if (deleteAllConfirmation !== CONFIRMATION_TEXT) {
            alert("Teks konfirmasi tidak cocok.");
            return;
        }
        setIsDeletingAll(true);
        try {
            await deleteAllAnggota();
            setAnggotaList([]);
            closeDeleteAllModal();
            alert('Semua data anggota berhasil dihapus.');
        } catch (error: any) {
            alert(error.message);
        } finally {
            setIsDeletingAll(false);
        }
    };
    
    const filteredAnggota = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        return anggotaList.filter(anggota => {
            const matchesSearch = !query ||
                anggota.nama.toLowerCase().includes(query) ||
                anggota.no_anggota.toLowerCase().includes(query) ||
                (anggota.no_telepon && anggota.no_telepon.toLowerCase().includes(query));
            const matchesStatus = statusFilter === 'all' || getMemberStatus(anggota) === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [anggotaList, searchTerm, statusFilter]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    useEffect(() => {
        const lastPage = Math.max(1, Math.ceil(filteredAnggota.length / PAGE_SIZE));
        setCurrentPage(page => Math.min(page, lastPage));
    }, [filteredAnggota.length]);

    const visibleAnggota = filteredAnggota.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    
    const renderStatusChangeModal = () => {
        if (!selectedAnggotaForStatusChange) return null;

        const oldNoAnggota = selectedAnggotaForStatusChange.no_anggota;
        const oldPrefix = oldNoAnggota.split('-')[0];
        const numberPart = oldNoAnggota.substring(oldPrefix.length + 1);
        const newNoAnggota = newStatusPrefix ? `${newStatusPrefix}-${numberPart}` : '';
        
        const statusOptions = STATUS_PREFIXES.filter(p => p !== oldPrefix);

        const getPrefixDescription = (prefix: string) => {
            switch (prefix) {
                case 'AK': return 'AK - Pegawai Aktif';
                case 'PB': return 'PB - Purna Bakti';
                case 'WL': return 'WL - Warga Luar';
                case 'TT': return 'TT - Titipan';
                default: return prefix;
            }
        };

        return (
          <Modal isOpen={isStatusModalOpen} onClose={handleCloseStatusModal} title="Konfirmasi Perubahan Status">
            <div>
              <p className="mb-4 text-dark">Anda akan mengubah status kepegawaian untuk anggota:</p>
              <p className="font-bold text-lg mb-4 text-center text-dark">{selectedAnggotaForStatusChange.nama}</p>
              <div className="flex justify-around items-center my-4">
                <div className="text-center">
                  <p className="text-sm text-gray-text">Kode Lama</p>
                  <p className="font-bold text-red-500 text-xl">{oldNoAnggota}</p>
                </div>
                <p className="text-2xl font-bold text-dark">&rarr;</p>
                <div className="text-center">
                  <p className="text-sm text-gray-text">Kode Baru</p>
                  <p className="font-bold text-green-500 text-xl">{newNoAnggota || 'Pilih status...'}</p>
                </div>
              </div>

               <div className="mt-4">
                <label htmlFor="newStatus" className="block text-sm font-medium text-gray-text">
                  Pilih Status Kepegawaian Baru:
                </label>
                <select
                  id="newStatus"
                  value={newStatusPrefix}
                  onChange={(e) => setNewStatusPrefix(e.target.value)}
                  className="mt-1 block w-full bg-zinc-800 rounded-md py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-dark"
                >
                  {statusOptions.map(prefix => (
                    <option key={prefix} value={prefix}>{getPrefixDescription(prefix)}</option>
                  ))}
                </select>
              </div>

              <div className="bg-amber-500/10 text-amber-300 p-3 rounded-lg text-sm mt-4">
                <strong>Peringatan:</strong> Tindakan ini akan memigrasikan semua data terkait (keuangan, riwayat transaksi, dan pinjaman) ke kode anggota yang baru. Proses ini tidak dapat dibatalkan.
              </div>
              <div className="mt-6">
                <label htmlFor="confirmation" className="block text-sm font-medium text-gray-text">
                  Ketik kode baru (<span className="font-bold">{newNoAnggota}</span>) untuk konfirmasi:
                </label>
                <input
                  type="text"
                  id="confirmation"
                  value={confirmationInput}
                  onChange={(e) => setConfirmationInput(e.target.value)}
                  className="mt-1 block w-full bg-zinc-800 rounded-md py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-dark"
                />
              </div>
              <div className="flex justify-end gap-4 mt-6">
                <button
                  onClick={handleCloseStatusModal}
                  className="bg-zinc-700 text-dark px-4 py-2 rounded-lg font-semibold hover:bg-zinc-600 transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleConfirmStatusChange}
                  disabled={isMigrating || confirmationInput !== newNoAnggota || !newNoAnggota}
                  className="bg-primary text-black px-4 py-2 rounded-lg font-semibold hover:bg-primary-dark transition-colors disabled:bg-zinc-600 disabled:text-gray-text"
                >
                  {isMigrating ? 'Memigrasikan...' : 'Konfirmasi & Ubah Status'}
                </button>
              </div>
            </div>
          </Modal>
        );
    };

  return (
    <div>
      <Header title="Data Anggota" />
      <section className="page-section">
        <div className="page-section-heading">
            <div>
                <h2>Daftar Anggota</h2>
                <p>Kelola informasi, status, dan akses anggota koperasi.</p>
            </div>
            <span className="page-section-count">{filteredAnggota.length.toLocaleString('id-ID')} anggota</span>
        </div>
        <div className="page-toolbar">
            <label className="toolbar-search">
                <span className="sr-only">Cari anggota</span>
                <input
                    type="search"
                    placeholder="Cari nama, nomor anggota, atau telepon"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                </svg>
            </label>
            <label className="toolbar-filter">
                <span className="sr-only">Filter status anggota</span>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as MemberStatusFilter)}>
                    <option value="all">Semua status</option>
                    <option value="active">Aktif</option>
                    <option value="unregistered">Belum registrasi</option>
                    <option value="inactive">Tidak aktif</option>
                </select>
            </label>
            <button
                type="button"
                onClick={handleAdd}
                className="bg-primary text-black px-4 py-2 rounded-lg font-semibold hover:bg-primary-dark transition-all flex items-center gap-2"
                aria-label="Tambah anggota"
            >
                <PlusIcon className="w-5 h-5" />
                <span>Tambah Anggota</span>
            </button>
            <div className="page-toolbar-secondary">
                <button
                    type="button"
                    onClick={openDeleteAllModal}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-all flex items-center gap-2"
                >
                    <TrashIcon className="w-5 h-5" />
                    Hapus Semua
                </button>
                <button
                    type="button"
                    onClick={() => navigate('/admin/upload')}
                    className="btn-secondary flex items-center gap-2"
                >
                    <UploadIcon className="w-5 h-5" />
                    Unggah Data
                </button>
            </div>
        </div>
        <div className="table-shell">
          <div className="overflow-x-auto">
          {isLoading ? <p className="table-empty-state">Memuat data anggota...</p> : (
            <table className="w-full text-sm text-left text-gray-text">
                <thead className="text-xs text-gray-text uppercase border-b border-zinc-800">
                    <tr>
                        <th scope="col" className="px-4 py-4 sm:px-6 font-semibold">Foto</th>
                        <th scope="col" className="px-4 py-4 sm:px-6 font-semibold">No. Anggota</th>
                        <th scope="col" className="px-4 py-4 sm:px-6 font-semibold">Nama</th>
                        <th scope="col" className="px-4 py-4 sm:px-6 font-semibold">No. HP</th>
                        <th scope="col" className="px-4 py-4 sm:px-6 font-semibold">Status</th>
                        <th scope="col" className="px-4 py-4 sm:px-6 font-semibold">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    {visibleAnggota.map((anggota) => (
                        <tr key={anggota.id} className="hover:bg-zinc-800/50 transition-colors">
                            <td className="px-4 py-4 sm:px-6">
                                {anggota.photoURL ? (
                                    <img src={anggota.photoURL} alt={anggota.nama} className="w-10 h-10 rounded-full object-cover" />
                                ) : (
                                    <UserCircleIcon className="w-10 h-10 text-zinc-600" />
                                )}
                            </td>
                            <td className="px-4 py-4 sm:px-6 font-medium text-dark">{anggota.no_anggota}</td>
                            <td className="px-4 py-4 sm:px-6 text-dark">{anggota.nama}</td>
                            <td className="px-4 py-4 sm:px-6">{anggota.no_telepon || '-'}</td>
                            <td className="px-4 py-4 sm:px-6">
                                {getMemberStatus(anggota) === 'inactive' ? (
                                    <span className="status-badge status-badge--danger">Tidak Aktif</span>
                                ) : getMemberStatus(anggota) === 'active' ? (
                                    <span className="status-badge status-badge--success">Aktif</span>
                                ) : (
                                    <span className="status-badge status-badge--warning">Belum Registrasi</span>
                                )}
                            </td>
                            <td className="px-4 py-4 sm:px-6">
                                <div className="member-row-actions">
                                    <button onClick={() => handleEdit(anggota)} className="icon-action-button" title="Edit Anggota" aria-label={`Edit ${anggota.nama}`}><PencilIcon className="w-5 h-5"/></button>
                                    <button onClick={() => handleStatusChangeClick(anggota)} className="icon-action-button" title="Ubah Status Kepegawaian" aria-label={`Ubah status ${anggota.nama}`}><SwitchHorizontalIcon className="w-5 h-5"/></button>
                                    <button onClick={() => handleDelete(anggota.id)} className="icon-action-button icon-action-button--danger" title="Hapus Anggota" aria-label={`Hapus ${anggota.nama}`}><TrashIcon className="w-5 h-5"/></button>
                                </div>
                            </td>
                        </tr>
                    ))}
                    {!isLoading && visibleAnggota.length === 0 && (
                        <tr><td colSpan={6} className="table-empty-state">Tidak ada anggota yang sesuai dengan pencarian.</td></tr>
                    )}
                </tbody>
            </table>
          )}
          </div>
          {!isLoading && (
            <TablePagination
                currentPage={currentPage}
                pageSize={PAGE_SIZE}
                totalItems={filteredAnggota.length}
                onPageChange={setCurrentPage}
            />
          )}
        </div>
      </section>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={selectedAnggota ? 'Edit Anggota' : 'Tambah Anggota'}>
        <AnggotaForm onSave={handleSave} initialData={selectedAnggota} />
      </Modal>

      <Modal isOpen={isDeleteAllModalOpen} onClose={closeDeleteAllModal} title="Konfirmasi Hapus Semua Anggota">
        <div>
            <div className="bg-red-500/10 border-l-4 border-red-500 text-red-300 p-4 mb-4" role="alert">
                <p className="font-bold">Peringatan Keras!</p>
                <p>Anda akan menghapus <strong>semua data profil anggota</strong> secara permanen.</p>
                <ul className="list-disc list-inside mt-2 text-sm">
                    <li>Tindakan ini <strong>tidak dapat dibatalkan</strong>.</li>
                    <li>Data keuangan dan riwayat transaksi yang terkait dengan nomor anggota lama <strong>TIDAK akan terhapus</strong>, namun tidak akan bisa diakses melalui profil anggota.</li>
                    <li>Sangat disarankan untuk melakukan backup data terlebih dahulu.</li>
                </ul>
            </div>
            
            <p className="mb-4 text-dark">Untuk melanjutkan, silakan ketik teks berikut di bawah ini:</p>
            <p className="text-center font-bold text-lg my-2 select-all text-dark">{CONFIRMATION_TEXT}</p>

            <input
                type="text"
                value={deleteAllConfirmation}
                onChange={(e) => setDeleteAllConfirmation(e.target.value)}
                className="w-full bg-zinc-800 rounded-md p-2 text-dark"
                placeholder="Ketik teks konfirmasi di sini"
            />
            
            <div className="flex justify-end gap-4 mt-6">
                <button
                    onClick={closeDeleteAllModal}
                    className="bg-zinc-700 text-dark px-4 py-2 rounded-lg font-semibold hover:bg-zinc-600 transition-colors"
                >
                    Batal
                </button>
                <button
                    onClick={handleDeleteAll}
                    disabled={isDeletingAll || deleteAllConfirmation !== CONFIRMATION_TEXT}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:bg-zinc-600 disabled:cursor-not-allowed"
                >
                    {isDeletingAll ? 'Menghapus...' : 'Saya Mengerti, Hapus Semua'}
                </button>
            </div>
        </div>
      </Modal>

      {renderStatusChangeModal()}
    </div>
  );
};

export default AdminAnggota;