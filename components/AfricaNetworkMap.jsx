"use client";
import { useEffect, useRef } from "react";

/*
  Real Africa continent outline path.
  ViewBox: 0 0 540 600
  Geographic coverage: W=-18° E=52° N=37° S=-35°
  Scale ≈ x=(lon+18)*7.71, y=(37-lat)*8.33
*/

const AFRICA_OUTLINE =
  "M 46,14 L 92,10 Q 132,6 162,8 Q 190,8 215,10 " +
  "Q 235,28 252,34 Q 272,10 348,10 " +
  "Q 374,10 392,44 " +
  "Q 418,88 434,158 " +
  "Q 450,182 494,194 " +
  "Q 512,220 494,250 " +
  "Q 475,278 464,300 " +
  "Q 448,316 430,330 " +
  "L 418,396 " +
  "Q 410,432 406,462 " +
  "Q 390,490 366,516 " +
  "Q 334,536 298,546 " +
  "Q 265,554 240,548 " +
  "Q 212,540 164,500 " +
  "Q 136,480 118,442 " +
  "Q 108,402 112,370 " +
  "Q 116,348 134,300 " +
  "Q 150,278 160,268 " +
  "Q 148,264 110,258 " +
  "Q 86,258 66,258 " +
  "Q 50,255 38,248 " +
  "Q 22,236 20,218 " +
  "Q 18,205 20,196 " +
  "Q 15,182 15,130 " +
  "L 12,70 " +
  "Q 24,36 46,14 Z";

/* Simplified interior country borders */
const COUNTRY_LINES = [
  // Morocco/Algeria border
  "M 92,10 L 85,45 L 80,90",
  // Western Sahara/Mauritania
  "M 46,14 L 50,80 L 58,130",
  // Mali/Algeria
  "M 162,8 L 148,80 L 138,148 L 134,195",
  // Niger/Libya
  "M 252,34 L 240,80 L 228,148 L 215,210",
  // Chad/Sudan
  "M 348,10 L 345,80 L 338,148 L 330,218",
  // Egypt/Sudan internal
  "M 392,44 L 390,80 L 388,130 L 382,165",
  // Sudan/Ethiopia
  "M 430,160 L 428,210 L 426,258 L 418,310",
  // Nigeria internal
  "M 160,268 L 175,255 L 200,250 L 228,255 L 248,268 L 250,295 L 240,318 L 215,322 L 185,318 L 165,305 L 160,285 Z",
  // DRC borders
  "M 215,322 L 215,370 L 218,415 L 230,455",
  "M 250,295 L 275,308 L 298,330 L 320,355 L 335,390 L 335,435",
  // Tanzania/Kenya border
  "M 430,330 L 418,330 L 405,335 L 395,340",
  // South Africa/Mozambique/Zimbabwe
  "M 366,516 L 355,502 L 340,490 L 325,480 L 310,490 L 295,500 L 280,508",
  // Namibia/Botswana
  "M 164,500 L 175,490 L 195,488 L 220,492 L 245,498",
  // Angola/Zambia
  "M 160,268 L 155,310 L 148,350 L 148,400 L 158,440 L 164,500",
  // East Africa - Kenya/Tanzania
  "M 418,396 L 405,392 L 390,398 L 375,415 L 360,440 L 348,478",
  // Uganda/Rwanda area
  "M 418,316 L 408,320 L 395,330 L 382,338",
];

/* Cities on the network */
const CITIES = [
  { id: "kigali",  x: 390, y: 326, main: true,  label: "Kigali",         country: "RW", athletes: "150+" },
  { id: "lagos",   x: 165, y: 260, main: false,  label: "Lagos",          country: "NG", athletes: "2.1K" },
  { id: "nairobi", x: 428, y: 318, main: false,  label: "Nairobi",        country: "KE", athletes: "890"  },
  { id: "accra",   x: 128, y: 258, main: false,  label: "Accra",          country: "GH", athletes: "620"  },
  { id: "cairo",   x: 365, y: 65,  main: false,  label: "Cairo",          country: "EG", athletes: "445"  },
  { id: "joburg",  x: 345, y: 505, main: false,  label: "Jo'burg",        country: "ZA", athletes: "780"  },
  { id: "dakar",   x: 18,  y: 185, main: false,  label: "Dakar",          country: "SN", athletes: "310"  },
  { id: "luanda",  x: 148, y: 410, main: false,  label: "Luanda",         country: "AO", athletes: "192"  },
  { id: "addis",   x: 440, y: 248, main: false,  label: "Addis Ababa",    country: "ET", athletes: "268"  },
  { id: "dar",     x: 416, y: 388, main: false,  label: "Dar es Salaam",  country: "TZ", athletes: "340"  },
];

/* Scout dispatch connections (from → to) */
const CONNECTIONS = [
  { from: "kigali", to: "lagos",   d: "M 390,326 Q 285,310 165,260" },
  { from: "kigali", to: "accra",   d: "M 390,326 Q 258,315 128,258" },
  { from: "kigali", to: "cairo",   d: "M 390,326 Q 388,200 365,65"  },
  { from: "kigali", to: "joburg",  d: "M 390,326 Q 368,415 345,505" },
  { from: "kigali", to: "nairobi", d: "M 390,326 Q 408,322 428,318" },
  { from: "kigali", to: "addis",   d: "M 390,326 Q 414,290 440,248" },
  { from: "lagos",  to: "accra",   d: "M 165,260 Q 148,258 128,258" },
  { from: "nairobi","to": "dar",   d: "M 428,318 Q 422,350 416,388" },
];

/* International "scouts looking in" arcs (exit the SVG to the right) */
const SCOUT_ARCS = [
  { d: "M 494,194 Q 540,180 580,150", label: "🇫🇷 Paris" },
  { d: "M 430,330 Q 540,318 580,300", label: "🇺🇸 NYC"   },
  { d: "M 365,65  Q 480,45  580,30",  label: "🇬🇧 London" },
];

export default function AfricaNetworkMap({ dark }) {
  const color   = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)";
  const stroke  = dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";
  const borderC = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";

  /* Unique IDs to avoid collisions if rendered twice */
  const uid = "afmap";

  return (
    <svg
      viewBox="0 0 580 600"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Africa scouting network map"
      className="w-full h-full"
    >
      <defs>
        {/* Continent glow */}
        <radialGradient id={`${uid}-glow`} cx="55%" cy="55%" r="50%">
          <stop offset="0%"   stopColor="#1DB954" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#1DB954" stopOpacity="0"    />
        </radialGradient>

        {/* Green line gradient */}
        <linearGradient id={`${uid}-lineGrad`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%"   stopColor="#1DB954" stopOpacity="0"   />
          <stop offset="50%"  stopColor="#1DB954" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#1DB954" stopOpacity="0.3" />
        </linearGradient>

        {/* Scout arc gradient */}
        <linearGradient id={`${uid}-scoutGrad`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%"   stopColor="#1DB954" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#1DB954" stopOpacity="0"   />
        </linearGradient>

        {/* Dot glow filter */}
        <filter id={`${uid}-dotGlow`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Grid pattern */}
        <pattern id={`${uid}-grid`} x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke={dark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"} strokeWidth="0.5" />
        </pattern>

        {/* Clip to continent */}
        <clipPath id={`${uid}-clip`}>
          <path d={AFRICA_OUTLINE} />
        </clipPath>

        {/* Particle path animations */}
        {CONNECTIONS.map((c, i) => (
          <style key={i}>{`
            #${uid}-pkt-${i} {
              animation: ${uid}-flow-${i} ${2.5 + i * 0.3}s linear infinite;
              animation-delay: ${i * 0.6}s;
            }
            @keyframes ${uid}-flow-${i} {
              0%   { offset-distance: 0%;   opacity: 0; }
              8%   { opacity: 1; }
              88%  { opacity: 1; }
              100% { offset-distance: 100%; opacity: 0; }
            }
            #${uid}-conn-${i} {
              stroke-dasharray: 400;
              stroke-dashoffset: 400;
              animation: ${uid}-draw-${i} 1.8s ease-out forwards;
              animation-delay: ${0.3 + i * 0.15}s;
            }
            @keyframes ${uid}-draw-${i} {
              to { stroke-dashoffset: 0; }
            }
          `}</style>
        ))}

        {/* Pulse animations for city rings */}
        <style>{`
          .${uid}-pulse-main {
            animation: ${uid}-pMain 2s ease-out infinite;
          }
          .${uid}-pulse-main2 {
            animation: ${uid}-pMain 2s ease-out infinite;
            animation-delay: 0.6s;
          }
          .${uid}-pulse-sec {
            animation: ${uid}-pSec 2.8s ease-out infinite;
          }
          @keyframes ${uid}-pMain {
            0%   { r: 7; opacity: 0.7; }
            100% { r: 24; opacity: 0; }
          }
          @keyframes ${uid}-pSec {
            0%   { r: 4; opacity: 0.5; }
            100% { r: 16; opacity: 0; }
          }
          .${uid}-scout-arc {
            stroke-dasharray: 200;
            stroke-dashoffset: 200;
            animation: ${uid}-arcDraw 2s ease-out forwards;
          }
          .${uid}-scout-arc:nth-child(1) { animation-delay: 2.0s; }
          .${uid}-scout-arc:nth-child(2) { animation-delay: 2.3s; }
          .${uid}-scout-arc:nth-child(3) { animation-delay: 2.6s; }
          @keyframes ${uid}-arcDraw {
            to { stroke-dashoffset: 0; }
          }
        `}</style>
      </defs>

      {/* ── Grid background (clipped to continent) ── */}
      <rect width="580" height="600" fill={`url(#${uid}-grid)`} clipPath={`url(#${uid}-clip)`} />

      {/* ── Continent fill ── */}
      <path d={AFRICA_OUTLINE} fill={color} />

      {/* ── Interior glow ── */}
      <path d={AFRICA_OUTLINE} fill={`url(#${uid}-glow)`} />

      {/* ── Country border lines ── */}
      {COUNTRY_LINES.map((d, i) => (
        <path key={i} d={d} stroke={borderC} strokeWidth="0.8" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      ))}

      {/* ── Continent outline stroke ── */}
      <path d={AFRICA_OUTLINE} stroke={stroke} strokeWidth="1.2" fill="none" />

      {/* ── Latitude / longitude reference lines (subtle) ── */}
      {/* Equator (lat 0°) → y = 37*8.33 = 308 */}
      <line x1="0" y1="308" x2="580" y2="308" stroke={dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} strokeWidth="0.8" strokeDasharray="4 6" clipPath={`url(#${uid}-clip)`} />
      {/* Tropic of Cancer (lat 23.5°N) → y = 13.5*8.33 = 112 */}
      <line x1="0" y1="112" x2="580" y2="112" stroke={dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"} strokeWidth="0.6" strokeDasharray="4 8" clipPath={`url(#${uid}-clip)`} />
      {/* Tropic of Capricorn (lat 23.5°S) → y = 60.5*8.33 = 504 */}
      <line x1="0" y1="504" x2="580" y2="504" stroke={dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"} strokeWidth="0.6" strokeDasharray="4 8" clipPath={`url(#${uid}-clip)`} />

      {/* ── Scout dispatch arcs (going international) ── */}
      {SCOUT_ARCS.map((arc, i) => (
        <path
          key={i}
          d={arc.d}
          stroke={`url(#${uid}-scoutGrad)`}
          strokeWidth="1.5"
          fill="none"
          strokeDasharray="6 4"
          className={`${uid}-scout-arc`}
        />
      ))}

      {/* ── Connection paths between African cities ── */}
      {CONNECTIONS.map((conn, i) => (
        <g key={i}>
          {/* Glow trail */}
          <path
            d={conn.d}
            stroke="#1DB954"
            strokeWidth="4"
            strokeOpacity="0.06"
            fill="none"
            strokeLinecap="round"
          />
          {/* Main animated line */}
          <path
            id={`${uid}-conn-${i}`}
            d={conn.d}
            stroke="#1DB954"
            strokeWidth="1.2"
            strokeOpacity="0.5"
            fill="none"
            strokeLinecap="round"
            strokeDasharray="400"
          />
          {/* Data packet travelling along path */}
          <circle r="3" fill="#1DB954" id={`${uid}-pkt-${i}`} filter={`url(#${uid}-dotGlow)`}>
            <animateMotion
              dur={`${2.5 + i * 0.3}s`}
              repeatCount="indefinite"
              begin={`${i * 0.6}s`}
            >
              <mpath href={`#${uid}-conn-${i}`} />
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0;1;1;0"
              keyTimes="0;0.08;0.88;1"
              dur={`${2.5 + i * 0.3}s`}
              repeatCount="indefinite"
              begin={`${i * 0.6}s`}
            />
          </circle>
        </g>
      ))}

      {/* ── City markers ── */}
      {CITIES.map((city) => (
        <g key={city.id} transform={`translate(${city.x},${city.y})`}>
          {city.main ? (
            <>
              {/* Main hub (Kigali) - large pulsing rings */}
              <circle r="22" fill="#1DB954" fillOpacity="0" stroke="#1DB954" strokeOpacity="0" className={`${uid}-pulse-main`} />
              <circle r="15" fill="#1DB954" fillOpacity="0" stroke="#1DB954" strokeOpacity="0" className={`${uid}-pulse-main2`} />
              <circle r="9"  fill="#1DB954" fillOpacity="0.15" />
              <circle r="6"  fill="#1DB954" fillOpacity="0.3" />
              <circle r="3.5" fill="#1DB954" />
              {/* Label */}
              <text y="-14" textAnchor="middle" fill="#1DB954" fontSize="8" fontWeight="700" fontFamily="system-ui">
                {city.label}
              </text>
              <text y="-5" textAnchor="middle" fill="#1DB954" fontSize="6.5" fontWeight="500" fontFamily="system-ui" opacity="0.7">
                {city.athletes} athletes
              </text>
            </>
          ) : (
            <>
              {/* Secondary city */}
              <circle r="12" fill="#1DB954" fillOpacity="0" stroke="#1DB954" strokeOpacity="0" className={`${uid}-pulse-sec`} />
              <circle r="6"  fill="#1DB954" fillOpacity="0.1" />
              <circle r="2.5" fill="#1DB954" fillOpacity="0.7" />
              {/* Small label */}
              <text y="-8" textAnchor="middle" fill={dark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)"} fontSize="6" fontFamily="system-ui">
                {city.label}
              </text>
            </>
          )}
        </g>
      ))}

      {/* ── International scout labels at arc ends ── */}
      <text x="542" y="148" fill="#1DB954" fontSize="6.5" fontWeight="600" fontFamily="system-ui" opacity="0.7">🇫🇷 Paris</text>
      <text x="542" y="298" fill="#1DB954" fontSize="6.5" fontWeight="600" fontFamily="system-ui" opacity="0.7">🇺🇸 NYC</text>
      <text x="542" y="30"  fill="#1DB954" fontSize="6.5" fontWeight="600" fontFamily="system-ui" opacity="0.7">🇬🇧 London</text>
    </svg>
  );
}
