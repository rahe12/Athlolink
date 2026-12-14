"use client";

/* ─────────────────────────────────────────────────────────
   Photorealistic 3D Basketball SVG
   Full NBA seam pattern, radial gradient shading,
   specular highlights, ground shadow + green glow halo
───────────────────────────────────────────────────────── */
export default function Basketball3D({ className = "", size = 180 }) {
  return (
    <svg
      viewBox="0 0 200 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ width: size, height: size * 1.1 }}
      aria-hidden="true"
    >
      <defs>
        {/* Main ball gradient – lit from top-left */}
        <radialGradient id="bg3d-main" cx="34%" cy="28%" r="72%">
          <stop offset="0%"   stopColor="#FAA74B" />
          <stop offset="30%"  stopColor="#F08030" />
          <stop offset="62%"  stopColor="#C85E18" />
          <stop offset="85%"  stopColor="#9A400C" />
          <stop offset="100%" stopColor="#6B2808" />
        </radialGradient>

        {/* Rim light gradient – subtle blue-white from bottom-right */}
        <radialGradient id="bg3d-rim" cx="78%" cy="82%" r="55%">
          <stop offset="0%"   stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0"    />
        </radialGradient>

        {/* Green brand glow halo */}
        <radialGradient id="bg3d-halo" cx="50%" cy="50%" r="50%">
          <stop offset="60%"  stopColor="#1DB954" stopOpacity="0"    />
          <stop offset="100%" stopColor="#1DB954" stopOpacity="0.22" />
        </radialGradient>

        {/* Ground shadow */}
        <radialGradient id="bg3d-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#000000" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0"    />
        </radialGradient>

        {/* Specular highlight filter */}
        <filter id="bg3d-spec" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" />
        </filter>

        {/* Seam soft-shadow filter */}
        <filter id="bg3d-seamShadow" x="-5%" y="-5%" width="110%" height="110%">
          <feDropShadow dx="0.5" dy="0.5" stdDeviation="0.6" floodColor="#000" floodOpacity="0.4" />
        </filter>

        {/* Ball clip circle */}
        <clipPath id="bg3d-ballClip">
          <circle cx="100" cy="98" r="88" />
        </clipPath>
      </defs>

      {/* ── Ground shadow / floor reflection ── */}
      <ellipse cx="100" cy="206" rx="62" ry="10" fill="url(#bg3d-shadow)" />

      {/* ── Green glow halo behind ball ── */}
      <circle cx="100" cy="98" r="96" fill="url(#bg3d-halo)" />

      {/* ── Main ball sphere ── */}
      <circle cx="100" cy="98" r="88" fill="url(#bg3d-main)" />

      {/* ── Rim light on sphere ── */}
      <circle cx="100" cy="98" r="88" fill="url(#bg3d-rim)" />

      {/* ══ NBA SEAM PATTERN (4 seams = 8 panels) ══ */}
      {/* Each seam is a black path with the shadow filter for depth */}

      {/* Seam 1: Equatorial – curving above center */}
      <path
        d="M 12,98 C 36,62 68,52 100,62 C 132,72 164,62 188,98"
        stroke="#1A0A02"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        clipPath="url(#bg3d-ballClip)"
        filter="url(#bg3d-seamShadow)"
        opacity="0.65"
      />

      {/* Seam 2: Equatorial – curving below center */}
      <path
        d="M 12,98 C 36,134 68,144 100,134 C 132,124 164,134 188,98"
        stroke="#1A0A02"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        clipPath="url(#bg3d-ballClip)"
        filter="url(#bg3d-seamShadow)"
        opacity="0.65"
      />

      {/* Seam 3: Left arch – curves left of vertical */}
      <path
        d="M 100,10 C 56,32 44,62 56,98 C 68,134 56,164 100,186"
        stroke="#1A0A02"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        clipPath="url(#bg3d-ballClip)"
        filter="url(#bg3d-seamShadow)"
        opacity="0.55"
      />

      {/* Seam 4: Right arch – curves right of vertical */}
      <path
        d="M 100,10 C 144,32 156,62 144,98 C 132,134 144,164 100,186"
        stroke="#1A0A02"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        clipPath="url(#bg3d-ballClip)"
        filter="url(#bg3d-seamShadow)"
        opacity="0.55"
      />

      {/* ── Seam highlight lines (light edge of each seam groove) ── */}
      <path
        d="M 12,96 C 36,60 68,50 100,60 C 132,70 164,60 188,96"
        stroke="#E8762C"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        clipPath="url(#bg3d-ballClip)"
        opacity="0.3"
      />
      <path
        d="M 12,100 C 36,136 68,146 100,136 C 132,126 164,136 188,100"
        stroke="#E8762C"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        clipPath="url(#bg3d-ballClip)"
        opacity="0.2"
      />

      {/* ── Main specular highlight (top-left bright spot) ── */}
      <ellipse
        cx="68"
        cy="52"
        rx="26"
        ry="14"
        fill="white"
        fillOpacity="0.28"
        transform="rotate(-38 68 52)"
        clipPath="url(#bg3d-ballClip)"
        filter="url(#bg3d-spec)"
      />

      {/* ── Secondary specular – tight sharp glint ── */}
      <ellipse
        cx="58"
        cy="44"
        rx="10"
        ry="5"
        fill="white"
        fillOpacity="0.52"
        transform="rotate(-38 58 44)"
        clipPath="url(#bg3d-ballClip)"
      />

      {/* ── Tiny catchlight ── */}
      <ellipse
        cx="52"
        cy="40"
        rx="4"
        ry="2.5"
        fill="white"
        fillOpacity="0.75"
        transform="rotate(-38 52 40)"
        clipPath="url(#bg3d-ballClip)"
      />

      {/* ── Dark ambient occlusion at the dark side ── */}
      <path
        d="M 158,38 C 182,62 192,80 188,98 C 184,116 178,134 165,152 C 150,172 130,182 108,186"
        stroke="#1A0A02"
        strokeWidth="18"
        strokeLinecap="round"
        fill="none"
        clipPath="url(#bg3d-ballClip)"
        opacity="0.18"
      />

      {/* ── Brand dot (subtle AthloLink branding on ball) ── */}
      <circle cx="100" cy="98" r="5" fill="#1DB954" fillOpacity="0.18" clipPath="url(#bg3d-ballClip)" />
    </svg>
  );
}
