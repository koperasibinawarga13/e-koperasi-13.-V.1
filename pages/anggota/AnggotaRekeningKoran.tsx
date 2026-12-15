
import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Keuangan, Anggota } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { getAnggotaById } from '../../services/anggotaService';
import { getHistoryByAnggota } from '../../services/keuanganService';
import { ChevronLeftIcon, PrintIcon } from '../../components/icons/Icons';

type AccountType = 
  | 'simpanan_pokok' 
  | 'simpanan_wajib' 
  | 'simpanan_sukarela' 
  | 'simpanan_wisata' 
  | 'pinjaman_berjangka' 
  | 'pinjaman_khusus' 
  | 'pinjaman_niaga';

const accountOptions: { value: AccountType; label: string }[] = [
    { value: 'simpanan_pokok', label: 'Simpanan Pokok' },
    { value: 'simpanan_wajib', label: 'Simpanan Wajib' },
    { value: 'simpanan_sukarela', label: 'Simpanan Sukarela' },
    { value: 'simpanan_wisata', label: 'Simpanan Wisata' },
    { value: 'pinjaman_berjangka', label: 'Pinjaman Berjangka' },
    { value: 'pinjaman_khusus', label: 'Pinjaman Khusus' },
    { value: 'pinjaman_niaga', label: 'Pinjaman Niaga' },
];

const fieldMapping: Record<AccountType, { kredit: keyof Keuangan; debit: keyof Keuangan; saldo: keyof Keuangan }> = {
  simpanan_pokok: { kredit: 'transaksi_simpanan_pokok', debit: 'transaksi_pengambilan_simpanan_pokok', saldo: 'akhir_simpanan_pokok' },
  simpanan_wajib: { kredit: 'transaksi_simpanan_wajib', debit: 'transaksi_pengambilan_simpanan_wajib', saldo: 'akhir_simpanan_wajib' },
  simpanan_sukarela: { kredit: 'transaksi_simpanan_sukarela', debit: 'transaksi_pengambilan_simpanan_sukarela', saldo: 'akhir_simpanan_sukarela' },
  simpanan_wisata: { kredit: 'transaksi_simpanan_wisata', debit: 'transaksi_pengambilan_simpanan_wisata', saldo: 'akhir_simpanan_wisata' },
  pinjaman_berjangka: { kredit: 'transaksi_penambahan_pinjaman_berjangka', debit: 'transaksi_pinjaman_berjangka', saldo: 'akhir_pinjaman_berjangka' },
  pinjaman_khusus: { kredit: 'transaksi_penambahan_pinjaman_khusus', debit: 'transaksi_pinjaman_khusus', saldo: 'akhir_pinjaman_khusus' },
  pinjaman_niaga: { kredit: 'transaksi_penambahan_pinjaman_niaga', debit: 'transaksi_niaga', saldo: 'akhir_pinjaman_niaga' },
};


const AnggotaRekeningKoran: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [history, setHistory] = useState<Keuangan[]>([]);
    const [anggota, setAnggota] = useState<Anggota | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedAccount, setSelectedAccount] = useState<AccountType>('simpanan_wajib');
    const [isPrinting, setIsPrinting] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            if (user?.anggotaId) {
                try {
                    const anggotaData = await getAnggotaById(user.anggotaId);
                    setAnggota(anggotaData);
                    if (anggotaData?.no_anggota) {
                        const historyData = await getHistoryByAnggota(anggotaData.no_anggota);
                        setHistory(historyData.reverse()); // Sort oldest to newest
                    }
                } catch (error) {
                    console.error("Error fetching history data:", error);
                } finally {
                    setIsLoading(false);
                }
            } else {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user]);

    const formatCurrency = (amount: number | undefined) => {
        if (typeof amount !== 'number') return 'Rp 0';
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
    };

    const formatPeriod = (period: string) => {
        return new Date(`${period}-02`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    };

    const transactionData = useMemo(() => {
        const mapping = fieldMapping[selectedAccount];
        return history
            .map(record => {
                const kredit = record[mapping.kredit] as number || 0;
                const debit = record[mapping.debit] as number || 0;
                const saldo = record[mapping.saldo] as number || 0;
                
                // Only include months where there was a transaction or a balance
                if (kredit !== 0 || debit !== 0 || saldo !== 0) {
                    return {
                        periode: record.periode,
                        kredit,
                        debit,
                        saldo
                    };
                }
                return null;
            })
            .filter(Boolean); // Remove null entries
    }, [history, selectedAccount]);

    const latestBalance = useMemo(() => {
        if (history.length === 0) return 0;
        const latestRecord = history[history.length - 1];
        const mapping = fieldMapping[selectedAccount];
        return latestRecord[mapping.saldo] as number || 0;
    }, [history, selectedAccount]);
    
    const selectedAccountLabel = accountOptions.find(opt => opt.value === selectedAccount)?.label;

    const handlePrintPdf = () => {
        if (!anggota || transactionData.length === 0) return;
        setIsPrinting(true);

        const doc = new jsPDF();
        const selectedAccountLabel = accountOptions.find(opt => opt.value === selectedAccount)?.label || 'Rekening';

        // Title
        doc.setFontSize(18);
        doc.text(`Rekening Koran - ${selectedAccountLabel}`, 14, 22);

        // Member Info
        doc.setFontSize(11);
        doc.text(`Nama Anggota: ${anggota.nama}`, 14, 32);
        doc.text(`No. Anggota: ${anggota.no_anggota}`, 14, 38);

        // Current Balance
        doc.setFontSize(12);
        doc.text(`Saldo Terkini: ${formatCurrency(latestBalance)}`, 14, 48);
        
        const tableColumn = ["Periode", "Keterangan", "Debit", "Kredit", "Saldo Akhir"];
        const tableRows: (string | number)[][] = [];

        transactionData.forEach(item => {
            if (!item) return;
            const rowData = [
                formatPeriod(item.periode!),
                "Transaksi Bulan Ini",
                item.debit > 0 ? formatCurrency(item.debit).replace(/Rp\s*/, '') : '-',
                item.kredit > 0 ? formatCurrency(item.kredit).replace(/Rp\s*/, '') : '-',
                formatCurrency(item.saldo).replace(/Rp\s*/, '')
            ];
            tableRows.push(rowData);
        });

        (doc as any).autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 55,
            headStyles: { fillColor: [30, 41, 59] }, // slate-800
            theme: 'grid',
            styles: {
                halign: 'left'
            },
            columnStyles: {
                2: { halign: 'right' },
                3: { halign: 'right' },
                4: { halign: 'right' }
            }
        });
        
        doc.save(`Rekening_Koran_${selectedAccountLabel.replace(/ /g, '_')}_${anggota.no_anggota}.pdf`);
        setIsPrinting(false);
    };

    return (
        <div>
             <Header title="Rekening Koran" />
             <section className="detail-page-toolbar">
                <div className="flex items-center gap-4 min-w-0">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate(-1)} className="btn-secondary flex-shrink-0" aria-label="Kembali">
                            <ChevronLeftIcon className="w-5 h-5 text-dark" />
                        </button>
                        <div>
                             <div className="detail-page-heading"><h2>{anggota?.nama || 'Ringkasan transaksi anggota'}</h2></div>
                             <p className="text-sm text-gray-text">Pilih rekening untuk melihat mutasi dan saldo.</p>
                        </div>
                    </div>
                     <div className="detail-page-actions">
                        <select
                            id="account-select"
                            value={selectedAccount}
                            onChange={(e) => setSelectedAccount(e.target.value as AccountType)}
                            className="toolbar-select"
                        >
                           {accountOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                        <button
                            onClick={handlePrintPdf}
                            disabled={isPrinting || transactionData.length === 0}
                            className="btn-success"
                        >
                            <PrintIcon className="w-5 h-5" />
                            <span>{isPrinting ? 'Mencetak...' : 'Cetak PDF'}</span>
                        </button>
                    </div>
                </div>
            </section>

            {isLoading && <p className="table-empty-state">Memuat riwayat transaksi...</p>}

            {!isLoading && (
                <>
                    <section className="financial-detail-card">
                        <p className="text-sm text-gray-text">Saldo Terkini - {selectedAccountLabel}</p>
                        <p className="text-3xl font-bold text-primary">{formatCurrency(latestBalance)}</p>
                    </section>

                    <section className="page-section">
                         <div className="page-section-heading"><div><h2>Rincian Transaksi - {selectedAccountLabel}</h2><p>Riwayat transaksi dan saldo akhir per periode.</p></div></div>
                         <div className="table-shell">
                         <div className="overflow-x-auto">
                            <table className="rekening-koran-table w-full text-sm text-left text-gray-text">
                                <thead className="text-xs text-gray-text uppercase border-b border-zinc-800">
                                    <tr>
                                        <th scope="col" className="px-4 py-4 font-semibold">Periode</th>
                                        <th scope="col" className="px-4 py-4 font-semibold">Keterangan</th>
                                        <th scope="col" className="px-4 py-4 font-semibold text-right">Debit</th>
                                        <th scope="col" className="px-4 py-4 font-semibold text-right">Kredit</th>
                                        <th scope="col" className="px-4 py-4 font-semibold text-right">Saldo Akhir</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactionData.length > 0 ? transactionData.map((item, index) => (
                                        <tr key={`${item?.periode}-${index}`} className="hover:bg-zinc-800/50 transition-colors">
                                            <td data-label="Periode" className="px-4 py-4 font-medium text-dark whitespace-nowrap">{formatPeriod(item!.periode!)}</td>
                                            <td data-label="Keterangan" className="px-4 py-4">Transaksi Bulan Ini</td>
                                            <td data-label="Debit" className="px-4 py-4 text-right font-mono text-red-400">
                                                {item!.debit > 0 ? formatCurrency(item!.debit) : '-'}
                                            </td>
                                            <td data-label="Kredit" className="px-4 py-4 text-right font-mono text-green-400">
                                                {item!.kredit > 0 ? formatCurrency(item!.kredit) : '-'}
                                            </td>
                                            <td data-label="Saldo Akhir" className="px-4 py-4 text-right font-mono font-bold text-dark">{formatCurrency(item!.saldo)}</td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={5} className="text-center py-10 text-gray-text">
                                                Tidak ada riwayat transaksi untuk rekening ini.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                         </div>
                         </div>
                    </section>
                </>
            )}
        </div>
    );
};

export default AnggotaRekeningKoran;