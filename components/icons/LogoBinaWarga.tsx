import React from 'react';

export const LogoBinaWarga: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 340 72" xmlns="http://www.w3.org/2000/svg" {...props}>
    <rect x="1" y="1" width="70" height="70" rx="20" fill="#102A4C" />
    <path d="M16 33 36 18l20 15" fill="none" stroke="#EAF2FC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M20 34h32v21H20z" fill="#1769D2" />
    <path d="M26 37h5v15h-5zm9 0h5v15h-5zm9 0h4v15h-4z" fill="#fff" />
    <path d="M17 57h38" stroke="#0D9488" strokeWidth="5" strokeLinecap="round" />
    <text x="86" y="34" fontFamily="Inter, system-ui, sans-serif" fontSize="21" fontWeight="700" fill="currentColor">E-KOPERASI</text>
    <text x="87" y="58" fontFamily="Inter, system-ui, sans-serif" fontSize="17" fontWeight="600" fill="currentColor" opacity=".72">13 · BINA WARGA</text>
  </svg>
);