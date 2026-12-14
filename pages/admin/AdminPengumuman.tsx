import React, { useState, useEffect, useMemo } from 'react';
import Header from '../../components/Header';
import { Pengumuman } from '../../types';
import { PlusIcon, PencilIcon, TrashIcon } from '../../components/icons/Icons';
import Modal from '../../components/Modal';
import { getPengumuman, addPengumuman, updatePengumuman, deletePengumuman } from '../../services/pengumumanService';
import { useAuth } from '../../context/AuthContext';
import RichTextEditor from '../../components/RichTextEditor';
import TablePagination from '../../components/TablePagination';

const PAGE_SIZE = 10;

const AdminPengumuman: React.FC = () => {
    const { user } = useAuth();
    const [pengumumanList, setPengumumanList] = useState<Pengumuman[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPengumuman, setSelectedPengumuman] = useState<Pengumuman | null>(null);
    const [formData, setFormData] = useState({ judul: '', isi: '' });
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        const fetchPengumuman = async () => {
            setIsLoading(true);
            const data = await getPengumuman();
            setPengumumanList(data);
            setIsLoading(false);
        };
        fetchPengumuman();
    }, []);

    const openModal = (pengumuman: Pengumuman | null = null) => {
        setSelectedPengumuman(pengumuman);
        setFormData({
            judul: pengumuman?.judul || '',
            isi: pengumuman?.isi || '',
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedPengumuman(null);
        setFormData({ judul: '', isi: '' });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !formData.judul || !formData.isi) {
            alert('Judul dan Isi tidak boleh kosong.');
            return;
        };

        const dataToSave = {
            ...formData,
            tanggal: new Date().toISOString(),
            penulis: user.name,
        };

        if (selectedPengumuman) {
            // Update
            const updatedData = { ...selectedPengumuman, ...dataToSave };
            const result = await updatePengumuman(updatedData);
            setPengumumanList(pengumumanList.map(p => p.id === result.id ? result : p));
        } else {
            // Add
            const result = await addPengumuman(dataToSave);
            setPengumumanList([result, ...pengumumanList]);
        }
        closeModal();
    };
    
    const handleDelete = async (id: string) => {
        if(window.confirm('Apakah Anda yakin ingin menghapus pengumuman ini?')) {
            await deletePengumuman(id);
            setPengumumanList(pengumumanList.filter(p => p.id !== id));
        }
    };

    const filteredPengumuman = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        return pengumumanList.filter(item =>
            !query ||
            item.judul.toLowerCase().includes(query) ||
            item.penulis.toLowerCase().includes(query)
        );
    }, [pengumumanList, searchTerm]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    useEffect(() => {
        const lastPage = Math.max(1, Math.ceil(filteredPengumuman.length / PAGE_SIZE));
        setCurrentPage(page => Math.min(page, lastPage));
    }, [filteredPengumuman.length]);

    const visiblePengumuman = filteredPengumuman.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    return (
        <div>
            <Header title="Kelola Pengumuman & Berita Produk" />
            <section className="page-section">
                <div className="page-section-heading">
                    <div>
                        <h2>Daftar Pengumuman</h2>
                        <p>Kelola berita dan informasi yang ditampilkan kepada anggota.</p>
                    </div>
                    <span className="page-section-count">{filteredPengumuman.length.toLocaleString('id-ID')} konten</span>
                </div>
                <div className="page-toolbar">
                    <label className="toolbar-search">
                        <span className="sr-only">Cari judul atau penulis pengumuman</span>
                        <input type="search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Cari judul atau penulis" />
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-4-4" />
                        </svg>
                    </label>
                    <button onClick={() => openModal()} className="btn-primary flex items-center gap-2">
                        <PlusIcon className="w-5 h-5" />
                        Buat Konten Baru
                    </button>
                </div>
                <div className="table-shell">
                <div className="overflow-x-auto">
                    {isLoading ? <p className="table-empty-state">Memuat data pengumuman...</p> : (
                        <table className="w-full text-sm text-left text-gray-text">
                            <thead className="text-xs text-gray-text uppercase border-b border-zinc-800">
                                <tr>
                                    <th className="px-6 py-3">Judul</th>
                                    <th className="px-6 py-3">Tanggal Terbit</th>
                                    <th className="px-6 py-3">Penulis</th>
                                    <th className="px-6 py-3">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visiblePengumuman.map((item) => (
                                    <tr key={item.id} className="hover:bg-zinc-800/50">
                                        <td className="px-6 py-4 font-medium text-dark">{item.judul}</td>
                                        <td className="px-6 py-4">{new Date(item.tanggal).toLocaleDateString('id-ID')}</td>
                                        <td className="px-6 py-4">{item.penulis}</td>
                                        <td className="px-6 py-4 flex gap-4">
                                            <button onClick={() => openModal(item)} className="text-primary hover:text-primary-dark"><PencilIcon className="w-5 h-5"/></button>
                                            <button onClick={() => handleDelete(item.id!)} className="text-red-500 hover:text-red-600"><TrashIcon className="w-5 h-5"/></button>
                                        </td>
                                    </tr>
                                ))}
                                {!visiblePengumuman.length && (
                                    <tr><td colSpan={4} className="table-empty-state">Tidak ada pengumuman yang sesuai dengan pencarian.</td></tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
                {!isLoading && (
                    <TablePagination currentPage={currentPage} pageSize={PAGE_SIZE} totalItems={filteredPengumuman.length} onPageChange={setCurrentPage} />
                )}
                </div>
            </section>

            <Modal isOpen={isModalOpen} onClose={closeModal} title={selectedPengumuman ? 'Edit Konten' : 'Buat Konten Baru'}>
                <form onSubmit={handleSave} className="space-y-4">
                    <div>
                        <label htmlFor="judul" className="block text-sm font-medium text-gray-text">Judul</label>
                        <input
                            id="judul"
                            type="text"
                            value={formData.judul}
                            onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                            required
                            className="mt-1 block w-full bg-zinc-800 rounded-md py-2 px-3 text-dark"
                        />
                    </div>
                    <div>
                        <label htmlFor="isi" className="block text-sm font-medium text-gray-text">Isi Konten</label>
                        <RichTextEditor
                            value={formData.isi}
                            onChange={(html) => setFormData({ ...formData, isi: html })}
                        />
                    </div>
                    <div className="flex justify-end gap-4 pt-4">
                         <button type="button" onClick={closeModal} className="bg-zinc-700 text-dark px-4 py-2 rounded-lg font-semibold hover:bg-zinc-600">
                            Batal
                        </button>
                        <button type="submit" className="bg-primary text-black px-4 py-2 rounded-lg font-semibold hover:bg-primary-dark">
                            Simpan
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default AdminPengumuman;