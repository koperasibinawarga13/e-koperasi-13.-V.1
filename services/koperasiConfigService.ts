import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

export interface AlokasiShu {
  cadangan: number;
  jasaAnggota: number;
  porsiModalDariJasa: number;
  pengurus: number;
  pengawas: number;
  pendidikan: number;
  sosial: number;
  pembangunan: number;
  karyawan: number;
}

export interface KoperasiConfig {
  nama: string;
  instansi: string;
  alamat: string;
  tahunBuku: number;
  saldoAwalKas: number;
  ratTanggal: string;
  alokasiShu: AlokasiShu;
}

const currentYear = new Date().getFullYear();

export const DEFAULT_ALOKASI_SHU: AlokasiShu = {
  cadangan: 25,
  jasaAnggota: 45,
  porsiModalDariJasa: 40,
  pengurus: 5,
  pengawas: 5,
  pendidikan: 5,
  sosial: 5,
  pembangunan: 5,
  karyawan: 5,
};

export const DEFAULT_KOPERASI_CONFIG: KoperasiConfig = {
  nama: 'SiWarga 13',
  instansi: 'SMP Negeri 13 Tasikmalaya',
  alamat: 'Jln Letjend H. Ibrahim Adjie Km. 2, Indihiang, Tasikmalaya',
  tahunBuku: currentYear,
  saldoAwalKas: 155477617,
  ratTanggal: `${currentYear}-06-30`,
  alokasiShu: { ...DEFAULT_ALOKASI_SHU },
};

const configDocRef = doc(db, 'pengaturan', 'koperasi');

export const getKoperasiConfig = async (): Promise<KoperasiConfig> => {
  try {
    const snap = await getDoc(configDocRef);
    if (snap.exists()) {
      const data = snap.data() as Partial<KoperasiConfig>;
      return {
        ...DEFAULT_KOPERASI_CONFIG,
        ...data,
        alokasiShu: { ...DEFAULT_ALOKASI_SHU, ...(data.alokasiShu || {}) },
      };
    }
    return { ...DEFAULT_KOPERASI_CONFIG, alokasiShu: { ...DEFAULT_ALOKASI_SHU } };
  } catch (error) {
    console.error('Error fetching koperasi config:', error);
    return { ...DEFAULT_KOPERASI_CONFIG, alokasiShu: { ...DEFAULT_ALOKASI_SHU } };
  }
};

export const updateKoperasiConfig = async (data: KoperasiConfig): Promise<void> => {
  await setDoc(configDocRef, data, { merge: true });
};
