import React from 'react';

export const LogoBinaWarga: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 340 72" xmlns="http://www.w3.org/2000/svg" {...props}>
    <rect x="1" y="1" width="70" height="70" rx="20" fill="#102A4C" />
    <circle cx="26" cy="31" r="6" fill="#7FB2EE" />
    <path d="M26 40c-7 0-12 5-12 10v4h24v-4c0-5-5-10-12-10z" fill="#7FB2EE" />
    <circle cx="46" cy="31" r="6" fill="#2DD4BF" />
    <path d="M46 40c-7 0-12 5-12 10v4h24v-4c0-5-5-10-12-10z" fill="#2DD4BF" />
    <circle cx="36" cy="26" r="8" fill="#fff" />
    <path d="M36 36c-9 0-16 6-16 14v6h32v-6c0-8-7-14-16-14z" fill="#fff" />
    <rect x="20" y="59" width="32" height="5" rx="2.5" fill="#F5B301" />
    <text x="86" y="34" fontFamily="Inter, system-ui, sans-serif" fontSize="25" fontWeight="800" fill="currentColor">SiWarga</text>
    <text x="87" y="58" fontFamily="Inter, system-ui, sans-serif" fontSize="14" fontWeight="600" fill="currentColor" opacity=".72" letterSpacing="1">13 · KOPERASI WARGA</text>
  </svg>
);
