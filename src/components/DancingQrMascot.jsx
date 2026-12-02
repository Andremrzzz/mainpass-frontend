import React from "react";

export default function DancingQrMascot() {
  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Halo suave atrás do QR Code */}
      <div
        aria-hidden="true"
        className="absolute h-52 w-52 rounded-full bg-gradient-to-tr from-sky-400/25 via-indigo-400/25 to-emerald-300/20 blur-2xl animate-pulse"
      />

      {/* Personagem QR Code dançante */}
      <div className="qr-dance-wrapper relative z-10 flex flex-col items-center">
        <svg
          width="176"
          height="176"
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Mascote QR Code dançante do MainPass"
          className="drop-shadow-[0_18px_35px_rgba(0,0,0,0.55)]"
        >
          <defs>
            <linearGradient id="qrBodyGrad" x1="18" y1="18" x2="162" y2="162" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F3F6FB" />
              <stop offset="100%" stopColor="#DCE5F2" />
            </linearGradient>

            <linearGradient id="qrAccentGrad" x1="0" y1="0" x2="180" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>

            <linearGradient id="scanBeamGrad" x1="20" y1="0" x2="160" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Sombra projetada no chão que acompanha o pulo/balanço */}
          <ellipse
            cx="90"
            cy="168"
            rx="42"
            ry="6"
            fill="#020617"
            fillOpacity="0.55"
            className="qr-shadow"
          />

          {/* Corpo principal em formato de QR Code arredondado */}
          <rect
            x="24"
            y="20"
            width="132"
            height="132"
            rx="24"
            fill="url(#qrBodyGrad)"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.5"
          />

          {/* Marcadores clássicos de QR nos cantos (superior esquerdo, superior direito e inferior esquerdo) */}
          {/* Canto superior esquerdo */}
          <rect x="36" y="32" width="30" height="30" rx="7" stroke="#0F172A" strokeWidth="5.5" />
          <rect x="45.5" y="41.5" width="11" height="11" rx="2.5" fill="#0F172A" />

          {/* Canto superior direito */}
          <rect x="114" y="32" width="30" height="30" rx="7" stroke="#0F172A" strokeWidth="5.5" />
          <rect x="123.5" y="41.5" width="11" height="11" rx="2.5" fill="#0F172A" />

          {/* Canto inferior esquerdo */}
          <rect x="36" y="110" width="30" height="30" rx="7" stroke="#0F172A" strokeWidth="5.5" />
          <rect x="45.5" y="119.5" width="11" height="11" rx="2.5" fill="#0F172A" />

          {/* Módulos de dados ao redor da carinha */}
          <rect x="76" y="34" width="9" height="9" rx="2" fill="#0F172A" />
          <rect x="91" y="34" width="9" height="9" rx="2" fill="#0F172A" />
          <rect x="83.5" y="47" width="9" height="9" rx="2" fill="#334155" />

          <rect x="38" y="74" width="9" height="9" rx="2" fill="#334155" />
          <rect x="38" y="89" width="9" height="9" rx="2" fill="#0F172A" />

          <rect x="133" y="74" width="9" height="9" rx="2" fill="#0F172A" />
          <rect x="133" y="89" width="9" height="9" rx="2" fill="#334155" />

          <rect x="76" y="127" width="9" height="9" rx="2" fill="#0F172A" />
          <rect x="91" y="127" width="9" height="9" rx="2" fill="#334155" />
          <rect x="106" y="127" width="9" height="9" rx="2" fill="#0F172A" />
          <rect x="121" y="127" width="9" height="9" rx="2" fill="#0F172A" />
          <rect x="135" y="127" width="9" height="9" rx="2" fill="#334155" />

          {/* Carinha simpática no centro do QR Code */}
          <g className="qr-face">
            {/* Olhos com piscada */}
            <g className="qr-eyes">
              <circle cx="74" cy="84" r="6.5" fill="#090D16" />
              <circle cx="72" cy="81.8" r="2.2" fill="#FFFFFF" />

              <circle cx="106" cy="84" r="6.5" fill="#090D16" />
              <circle cx="104" cy="81.8" r="2.2" fill="#FFFFFF" />
            </g>

            {/* Bochechas suaves */}
            <ellipse cx="62" cy="92" rx="5.5" ry="3" fill="#818CF8" fillOpacity="0.35" />
            <ellipse cx="118" cy="92" rx="5.5" ry="3" fill="#38BDF8" fillOpacity="0.35" />

            {/* Sorriso */}
            <path
              d="M80 94.5C83.5 100.5 96.5 100.5 100 94.5"
              stroke="#090D16"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>

          {/* Linha de leitura/scan deslizando suavemente */}
          <g className="qr-scan-line">
            <rect x="28" y="0" width="124" height="3" rx="1.5" fill="url(#scanBeamGrad)" />
            <rect x="28" y="-8" width="124" height="10" rx="4" fill="url(#scanBeamGrad)" opacity="0.22" />
          </g>

          {/* Detalhe inferior / "pezinhos" discretos marcando o ritmo */}
          <rect x="62" y="155" width="18" height="6" rx="3" fill="url(#qrAccentGrad)" className="qr-foot-left" />
          <rect x="100" y="155" width="18" height="6" rx="3" fill="url(#qrAccentGrad)" className="qr-foot-right" />
        </svg>

        {/* Badge discreto abaixo do QR */}
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs font-medium text-slate-300 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="relative -ml-4 h-2 w-2 rounded-full bg-emerald-400" />
          <span>QR Code pronto para portaria</span>
        </div>
      </div>
    </div>
  );
}