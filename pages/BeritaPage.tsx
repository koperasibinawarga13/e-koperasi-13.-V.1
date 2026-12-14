import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Pengumuman } from '../types';
import { getPengumuman } from '../services/pengumumanService';
import { ChevronLeftIcon, DownloadIcon } from '../components/icons/Icons';
import { Logo } from '../components/icons/Logo';
import { usePWA } from '../context/PWAContext';

const TRUNCATE_LENGTH = 500; // Character count threshold

const BeritaPage: React.FC = () => {
    const [pengumumanList, setPengumumanList] = useState<Pengumuman[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const { installPromptEvent, triggerInstallPrompt } = usePWA();

    useEffect(() => {
        const fetchPengumuman = async () => {
            setIsLoading(true);
            const data = await getPengumuman();
            setPengumumanList(data);
            setIsLoading(false);
        };
        fetchPengumuman();
    }, []);

    const handleInstallClick = () => {
        triggerInstallPrompt();
    };
    
    const toggleExpand = (id: string) => {
        setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const formatDate = (isoString: string) => {
        return new Date(isoString).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    return (
        <div className="min-h-screen bg-background font-sans">
            <header className="public-header sticky top-0 z-10">
                <div className="container mx-auto px-4 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="public-logo w-32">
                          <Logo className="text-white"/>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {installPromptEvent && (
                            <button 
                                onClick={handleInstallClick}
                                className="btn-success animate-fade-in-up"
                                title="Instal aplikasi untuk akses lebih mudah"
                            >
                                <DownloadIcon className="w-4 h-4" />
                                <span>Instal Aplikasi</span>
                            </button>
                        )}
                        <Link to="/login" className="btn-secondary">
                            <ChevronLeftIcon className="w-4 h-4" />
                            <span>Login</span>
                        </Link>
                    </div>
                </div>
            </header>

            <main className="public-news-main container mx-auto p-4 md:p-8">
                <section className="public-news-intro">
                    <span className="public-news-eyebrow">E-Koperasi 13</span>
                    <h1>Informasi & Pengumuman</h1>
                    <p>Berita terbaru dan informasi resmi untuk anggota koperasi.</p>
                </section>
                {isLoading ? (
                    <p className="table-empty-state">Memuat pengumuman...</p>
                ) : pengumumanList.length > 0 ? (
                    <div className="space-y-6">
                        {pengumumanList.map((item) => {
                            const isLong = item.isi.length > TRUNCATE_LENGTH;
                            const isExpanded = !!expanded[item.id!];

                            return (
                                <article key={item.id} className="public-news-card animate-fade-in-up">
                                    <div className="public-news-card-content">
                                        <h2>{item.judul}</h2>
                                        <div className="public-news-meta">
                                            <span>Diterbitkan oleh {item.penulis}</span>
                                            <span className="mx-2">&bull;</span>
                                            <span>{formatDate(item.tanggal)}</span>
                                        </div>
                                        <div className={`prose max-w-none text-slate-600 leading-relaxed transition-all duration-300 ${isLong && !isExpanded ? 'max-h-48 overflow-hidden relative' : ''}`}>
                                            <div dangerouslySetInnerHTML={{ __html: item.isi }} />
                                            {isLong && !isExpanded && (
                                                <div className="absolute bottom-0 left-0 w-full h-16 bg-gradient-to-t from-white to-transparent"></div>
                                            )}
                                        </div>
                                         {isLong && (
                                            <div className="mt-4">
                                                <button onClick={() => toggleExpand(item.id!)} className="btn-link">
                                                    {isExpanded ? 'Sembunyikan' : 'Baca Selengkapnya...'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <section className="table-empty-state">
                        <h2>Belum Ada Pengumuman</h2>
                        <p>Saat ini belum ada berita atau pengumuman yang diterbitkan.</p>
                    </section>
                )}
            </main>
             <style>{`
                .prose ul { list-style-type: disc; margin-left: 1.5rem; }
                .prose ol { list-style-type: decimal; margin-left: 1.5rem; }
                .prose li { margin-bottom: 0.25rem; }
                .prose p { margin-bottom: 1em; margin-top: 1em; color: #475569; } /* slate-600 */
                .prose h1, .prose h2, .prose h3, .prose strong { color: #1e2937; } /* slate-800 */
                .prose a { color: #0ea5e9; } /* sky-500 */
                .prose img { 
                    border-radius: 0.5rem; 
                    margin-top: 1em; 
                    margin-bottom: 1em;
                    max-width: 100%;
                    height: auto;
                }
            `}</style>
        </div>
    );
};

export default BeritaPage;