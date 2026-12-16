import React, { useState } from "react";
import { SiteTheme, SiteThemeMotif } from "../../types";

interface ThemeArtworkProps {
  theme: SiteTheme;
  className?: string;
  compact?: boolean;
}

function MotifSvg({
  motif,
  primary,
  accent,
  heroBg,
  heroText,
}: {
  motif: SiteThemeMotif;
  primary: string;
  accent: string;
  heroBg: string;
  heroText: string;
}) {
  if (motif === "maes") {
    return (
      <svg viewBox="0 0 640 360" className="w-full h-full object-cover" aria-hidden="true">
        <defs>
          <linearGradient id="maesGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={heroBg} />
            <stop offset="100%" stopColor="#EED6CA" />
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#maesGrad)" />
        <circle cx="510" cy="70" r="120" fill={accent} fillOpacity="0.16" />
        <circle cx="130" cy="300" r="105" fill={primary} fillOpacity="0.12" />
        {/* Sculptural 3D-printed vase & organic botanical stems */}
        <g transform="translate(215, 62)">
          <path
            d="M105 18 C105 18 82 52 95 92 C108 132 104 162 104 162"
            fill="none"
            stroke="#5D725D"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M105 18 C132 28 134 56 105 64 C78 56 80 28 105 18 Z"
            fill={accent}
            fillOpacity="0.88"
          />
          <path
            d="M128 45 C148 36 164 56 144 76 C126 70 120 55 128 45 Z"
            fill={primary}
            fillOpacity="0.72"
          />
          <path
            d="M78 54 C54 44 44 68 66 84 C84 78 88 64 78 54 Z"
            fill="#708A70"
            fillOpacity="0.75"
          />
          <path
            d="M64 134 C64 114 146 114 146 134 L164 236 C166 250 144 260 105 260 C66 260 44 250 46 236 Z"
            fill="#FFFDFB"
            stroke={primary}
            strokeOpacity="0.35"
            strokeWidth="2.5"
          />
          {/* Layered 3D-print ribs */}
          <path
            d="M58 164 Q105 174 152 164"
            fill="none"
            stroke={primary}
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <path
            d="M54 186 Q105 196 156 186"
            fill="none"
            stroke={primary}
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <path
            d="M50 208 Q105 218 160 208"
            fill="none"
            stroke={primary}
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <path
            d="M48 230 Q105 240 162 230"
            fill="none"
            stroke={primary}
            strokeOpacity="0.22"
            strokeWidth="2"
          />
        </g>
        {/* Minimalist faceted side tray */}
        <polygon points="415,286 520,286 534,310 401,310" fill="#FFFFFF" fillOpacity="0.82" />
        <polygon points="415,286 520,286 510,272 425,272" fill={primary} fillOpacity="0.22" />
      </svg>
    );
  }

  if (motif === "pais") {
    return (
      <svg viewBox="0 0 640 360" className="w-full h-full object-cover" aria-hidden="true">
        <defs>
          <linearGradient id="paisGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F223D" />
            <stop offset="100%" stopColor="#1E3A5F" />
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#paisGrad)" />
        {/* Architectural grid accent */}
        <g stroke="#94A3B8" strokeOpacity="0.14" strokeWidth="1">
          <line x1="0" y1="90" x2="640" y2="90" />
          <line x1="0" y1="180" x2="640" y2="180" />
          <line x1="0" y1="270" x2="640" y2="270" />
          <line x1="160" y1="0" x2="160" y2="360" />
          <line x1="320" y1="0" x2="320" y2="360" />
          <line x1="480" y1="0" x2="480" y2="360" />
        </g>
        {/* Desk plinth */}
        <rect x="70" y="274" width="500" height="18" rx="4" fill="#334155" />
        {/* Faceted headphone / watch stand */}
        <g transform="translate(230, 68)">
          <polygon
            points="35,206 145,206 130,186 50,186"
            fill="#0B182C"
            stroke={accent}
            strokeWidth="2"
          />
          <rect
            x="80"
            y="54"
            width="20"
            height="132"
            fill="#274973"
            stroke="#93C5FD"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
          <path d="M46 54 Q90 22 134 54 L126 70 Q90 46 54 70 Z" fill={accent} />
          <circle cx="90" cy="112" r="24" fill="#0F223D" stroke={accent} strokeWidth="3" />
          <line
            x1="90"
            y1="112"
            x2="90"
            y2="98"
            stroke="#F8FAFC"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="90"
            y1="112"
            x2="101"
            y2="118"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
        {/* Modular hexagonal organizer */}
        <g transform="translate(112, 166)" fill="#1E293B" stroke="#64748B" strokeWidth="1.5">
          <polygon points="38,0 76,22 76,66 38,88 0,66 0,22" />
          <polygon points="76,22 114,44 114,88 76,110 38,88 38,44" fill="#29384D" />
        </g>
        <g
          transform="translate(432, 184)"
          fill="#1E293B"
          stroke={accent}
          strokeOpacity="0.55"
          strokeWidth="1.5"
        >
          <polygon points="34,0 68,20 68,60 34,80 0,60 0,20" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 640 360" className="w-full h-full object-cover" aria-hidden="true">
      <rect width="640" height="360" fill={heroBg} />
      <circle cx="500" cy="80" r="140" fill={primary} fillOpacity="0.16" />
      <circle cx="140" cy="290" r="120" fill={accent} fillOpacity="0.16" />
      <g transform="translate(220, 72)">
        <polygon
          points="100,12 182,60 182,156 100,204 18,156 18,60"
          fill={primary}
          fillOpacity="0.22"
          stroke={primary}
          strokeWidth="3"
        />
        <polygon
          points="100,44 154,76 154,140 100,172 46,140 46,76"
          fill={accent}
          fillOpacity="0.28"
          stroke={heroText}
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        <line
          x1="100"
          y1="12"
          x2="100"
          y2="204"
          stroke={heroText}
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <line
          x1="18"
          y1="60"
          x2="182"
          y2="156"
          stroke={heroText}
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />
        <line
          x1="182"
          y1="60"
          x2="18"
          y2="156"
          stroke={heroText}
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}

export function ThemeArtwork({ theme, className = "", compact = false }: ThemeArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const showImage = Boolean(theme.previewImageUrl) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundColor: theme.palette.heroBg }}
    >
      {showImage ? (
        <img
          src={theme.previewImageUrl}
          alt={`Prévia do tema ${theme.name}`}
          width={640}
          height={360}
          loading={compact ? "lazy" : "eager"}
          fetchPriority={compact ? "low" : "high"}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hero:scale-[1.045]"
        />
      ) : (
        <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/hero:scale-[1.035]">
          <MotifSvg
            motif={theme.decorativeMotif}
            primary={theme.palette.primary}
            accent={theme.palette.accent}
            heroBg={theme.palette.heroBg}
            heroText={theme.palette.heroText}
          />
        </div>
      )}

      {/* Subtle atmospheric scrim */}
      {!compact && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: theme.palette.isDark
              ? "linear-gradient(180deg, rgba(0,0,0,0.03) 0%, rgba(0,0,0,0.36) 100%)"
              : "linear-gradient(180deg, rgba(15,23,42,0.01) 0%, rgba(15,23,42,0.14) 100%)",
          }}
        />
      )}
    </div>
  );
}

export function SeasonalOrnament({ motif, color }: { motif: SiteThemeMotif; color: string }) {
  if (motif === "natal") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2L14.8 8.2L21.5 9L16.5 13.6L17.9 20.2L12 16.9L6.1 20.2L7.5 13.6L2.5 9L9.2 8.2L12 2Z"
          fill={color}
          fillOpacity="0.25"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (motif === "namorados") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 20.5C12 20.5 4 15.2 4 9.5C4 6.6 6.3 4.5 9 4.5C10.7 4.5 11.6 5.4 12 6.2C12.4 5.4 13.3 4.5 15 4.5C17.7 4.5 20 6.6 20 9.5C20 15.2 12 20.5 12 20.5Z"
          fill={color}
          fillOpacity="0.22"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (motif === "halloween") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle
          cx="12"
          cy="13"
          r="7.5"
          fill={color}
          fillOpacity="0.22"
          stroke={color}
          strokeWidth="1.8"
        />
        <path
          d="M12 5.5C12 3.8 13.2 2.8 14.5 2.5"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <polygon points="9,12 10.6,10.2 11.4,12" fill={color} />
        <polygon points="12.6,12 13.4,10.2 15,12" fill={color} />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon
        points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"
        fill={color}
        fillOpacity="0.18"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
