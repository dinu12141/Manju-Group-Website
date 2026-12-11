import { useEffect, useState } from "react";

interface ReindeerSpec {
  id: string;
  x: number;
  y: number;
  scale: number;
  delay: string;
  isLeader?: boolean;
  farLayer?: boolean;
}

const REINDEER_HERD: ReindeerSpec[] = [
  // Back pair (far & near)
  { id: "r1", x: 162, y: 34, scale: 0.68, delay: "0.08s", farLayer: true },
  { id: "r2", x: 175, y: 46, scale: 0.75, delay: "0s" },
  // Middle pair (far & near)
  { id: "r3", x: 232, y: 28, scale: 0.72, delay: "0.22s", farLayer: true },
  { id: "r4", x: 248, y: 41, scale: 0.78, delay: "0.14s" },
  // Lead reindeer: Rudolph at the front!
  { id: "rudolph", x: 318, y: 30, scale: 0.84, delay: "0.05s", isLeader: true },
];

/**
 * Festive animated Santa Claus on his ornate sleigh pulled by a herd of
 * 5 galloping reindeer (led by Rudolph) gliding across the sky with
 * golden stardust and snow-sparkle trails.
 */
export function SantaSleighRide() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-14 md:top-16 z-30 h-44 overflow-hidden print:hidden"
    >
      <style>{`
        @keyframes santa-flight {
          0% {
            transform: translate3d(-460px, 42px, 0) rotate(-3deg);
          }
          22% {
            transform: translate3d(20vw, 12px, 0) rotate(-1.5deg);
          }
          48% {
            transform: translate3d(52vw, 28px, 0) rotate(2deg);
          }
          75% {
            transform: translate3d(84vw, 6px, 0) rotate(-2.5deg);
          }
          86% {
            transform: translate3d(calc(100vw + 80px), 14px, 0) rotate(-1deg);
          }
          100% {
            transform: translate3d(calc(100vw + 80px), 14px, 0) rotate(-1deg);
          }
        }

        @keyframes sleigh-float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-4px);
          }
        }

        @keyframes santa-wave {
          0%, 100% {
            transform: rotate(-4deg);
          }
          50% {
            transform: rotate(6deg);
          }
        }

        @keyframes deer-gallop-body {
          0%, 100% {
            transform: translateY(0px) rotate(-2.5deg);
          }
          50% {
            transform: translateY(-7px) rotate(3.5deg);
          }
        }

        @keyframes deer-leg-fa {
          0%, 100% { transform: rotate(-34deg); }
          50% { transform: rotate(36deg); }
        }

        @keyframes deer-leg-fb {
          0%, 100% { transform: rotate(30deg); }
          50% { transform: rotate(-34deg); }
        }

        @keyframes deer-leg-ba {
          0%, 100% { transform: rotate(35deg); }
          50% { transform: rotate(-30deg); }
        }

        @keyframes deer-leg-bb {
          0%, 100% { transform: rotate(-28deg); }
          50% { transform: rotate(34deg); }
        }

        @keyframes trail-twinkle {
          0% {
            opacity: 0.95;
            transform: translate(0, 0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-38px, 8px) scale(0.15);
          }
        }

        @keyframes rudolph-pulse {
          0%, 100% { opacity: 0.85; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.22); }
        }

        .santa-caravan {
          position: absolute;
          top: 12px;
          left: 0;
          will-change: transform;
          animation: santa-flight 22s linear infinite;
        }

        .sleigh-bob {
          animation: sleigh-float 1.2s ease-in-out infinite;
        }

        .santa-arm {
          transform-origin: 95px 52px;
          animation: santa-wave 1.1s ease-in-out infinite;
        }

        .magic-trail-1 {
          animation: trail-twinkle 0.9s ease-out infinite;
        }
        .magic-trail-2 {
          animation: trail-twinkle 1.15s ease-out 0.3s infinite;
        }
        .magic-trail-3 {
          animation: trail-twinkle 1.05s ease-out 0.6s infinite;
        }

        .rudolph-nose-halo {
          transform-box: fill-box;
          transform-origin: center;
          animation: rudolph-pulse 0.8s ease-in-out infinite;
        }
      `}</style>

      <div className="santa-caravan">
        <svg
          width="430"
          height="136"
          viewBox="0 0 430 136"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[310px] sm:w-[370px] md:w-[430px] h-auto drop-shadow-[0_6px_14px_rgba(15,23,42,0.28)]"
        >
          <defs>
            <linearGradient id="sleighRed" x1="30" y1="55" x2="120" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DC2626" />
              <stop offset="55%" stopColor="#B91C1C" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
            <linearGradient id="goldTrim" x1="20" y1="50" x2="135" y2="115" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <radialGradient id="rudolphBeacon" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FF3B3B" stopOpacity="1" />
              <stop offset="45%" stopColor="#EF4444" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="deerCoat" x1="0" y1="0" x2="60" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#92400E" />
              <stop offset="100%" stopColor="#5C2D0C" />
            </linearGradient>
            <linearGradient id="deerCoatFar" x1="0" y1="0" x2="60" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#78350F" />
              <stop offset="100%" stopColor="#451A03" />
            </linearGradient>
          </defs>

          {/* Golden Stardust & Snow Magic Trail behind Sleigh */}
          <g className="magic-trail-1">
            <circle cx="24" cy="96" r="2.8" fill="#FDE68A" />
            <circle cx="12" cy="86" r="2" fill="#BAE6FD" />
            <path d="M18 102 L20 97 L22 102 L27 104 L22 106 L20 111 L18 106 L13 104 Z" fill="#FBBF24" />
          </g>
          <g className="magic-trail-2">
            <circle cx="32" cy="80" r="2.2" fill="#FFFFFF" />
            <circle cx="8" cy="96" r="1.8" fill="#FCD34D" />
            <path d="M28 90 L29.5 87 L31 90 L34 91.5 L31 93 L29.5 96 L28 93 L25 91.5 Z" fill="#E0F2FE" />
          </g>
          <g className="magic-trail-3">
            <circle cx="20" cy="74" r="1.7" fill="#93C5FD" />
            <circle cx="36" cy="103" r="2.1" fill="#FDE68A" />
          </g>

          {/* Golden Reins connecting Santa to the Reindeer Herd */}
          <g stroke="#FCD34D" strokeWidth="1.2" strokeOpacity="0.85" fill="none">
            <path d="M108 62 Q 145 72, 198 54" />
            <path d="M108 62 Q 175 74, 268 48" />
            <path d="M108 62 Q 225 78, 355 47" />
          </g>

          {/* Santa & Ornate Sleigh */}
          <g className="sleigh-bob">
            {/* Gift Sack & Presents in Back of Sleigh */}
            <path
              d="M44 64 C39 51, 48 41, 61 44 C69 46, 73 57, 70 67 Z"
              fill="#991B1B"
              stroke="#7F1D1D"
              strokeWidth="1"
            />
            {/* Wrapped Gift Boxes */}
            <rect x="49" y="47" width="11" height="10" rx="1.5" fill="#10B981" transform="rotate(-12 49 47)" />
            <path d="M54 46 L52 56 M49 51 L59 49" stroke="#FDE68A" strokeWidth="1.4" />
            <rect x="59" y="51" width="10" height="9" rx="1.5" fill="#2563EB" transform="rotate(8 59 51)" />
            <path d="M64 51 L63 60 M59 55 L69 56" stroke="#FBBF24" strokeWidth="1.3" />

            {/* Santa Claus */}
            {/* Santa Torso */}
            <path
              d="M72 67 C71 52, 79 44, 90 45 C98 46, 102 55, 101 67 Z"
              fill="#DC2626"
            />
            {/* White Coat Trim & Black Belt */}
            <path d="M74 60 L100 60" stroke="#111827" strokeWidth="3.5" />
            <rect x="88" y="58.2" width="4.5" height="3.6" rx="0.6" stroke="#FBBF24" strokeWidth="1.1" fill="none" />

            {/* Santa Waving / Reins Arm */}
            <g className="santa-arm">
              <path
                d="M93 51 C100 50, 105 55, 109 61"
                stroke="#DC2626"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <circle cx="109" cy="61.5" r="2.8" fill="#FFFFFF" />
            </g>

            {/* Santa Head & Face */}
            <circle cx="88" cy="39" r="7.5" fill="#FDBA74" />
            {/* Rosy Cheek & Eye */}
            <circle cx="91.5" cy="39.5" r="1.4" fill="#F87171" opacity="0.65" />
            <circle cx="91.8" cy="37.2" r="1" fill="#1F2937" />
            {/* Fluffy White Beard & Mustache */}
            <path
              d="M82 40 C82 48, 93 51, 96 43 C97 40, 94 39, 91 41 C88 39, 84 39, 82 40 Z"
              fill="#FFFFFF"
            />
            {/* Santa Hat */}
            <path
              d="M80 35 C81 26, 89 23, 95 27 C91 31, 86 34, 80 35 Z"
              fill="#DC2626"
            />
            <path
              d="M79 34.5 Q 88 32, 95 35"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="77.5" cy="31" r="2.7" fill="#FFFFFF" />

            {/* Sleigh Body */}
            <path
              d="M35 66 C38 83, 52 94, 82 94 C105 94, 118 85, 123 70 C114 68, 106 72, 97 72 C84 72, 70 67, 56 64 C47 62, 39 63, 35 66 Z"
              fill="url(#sleighRed)"
              stroke="url(#goldTrim)"
              strokeWidth="2.2"
            />
            {/* Sleigh Inner Gold Detail */}
            <path
              d="M46 72 C62 84, 96 86, 115 74"
              stroke="#FDE68A"
              strokeWidth="1.2"
              strokeOpacity="0.8"
              fill="none"
            />

            {/* Sleigh Golden Runners */}
            <path
              d="M28 103 L118 103 C128 103, 134 95, 130 89 C127 86, 122 88, 124 92"
              stroke="url(#goldTrim)"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M52 94 L49 103 M96 93 L99 103"
              stroke="url(#goldTrim)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>

          {/* Herd of 5 Galloping Reindeer */}
          {REINDEER_HERD.map(deer => (
            <g
              key={deer.id}
              transform={`translate(${deer.x}, ${deer.y}) scale(${deer.scale})`}
            >
              <g
                style={{
                  transformOrigin: "45px 38px",
                  animation: `deer-gallop-body 0.54s ease-in-out ${deer.delay} infinite`,
                }}
              >
                {/* Far Back Leg */}
                <g
                  style={{
                    transformOrigin: "26px 40px",
                    animation: `deer-leg-bb 0.54s ease-in-out ${deer.delay} infinite`,
                  }}
                >
                  <path
                    d="M26 40 L21 54 L18 62"
                    stroke="#3E1906"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="18" cy="63" r="2" fill="#1C1008" />
                </g>

                {/* Far Front Leg */}
                <g
                  style={{
                    transformOrigin: "55px 41px",
                    animation: `deer-leg-fb 0.54s ease-in-out ${deer.delay} infinite`,
                  }}
                >
                  <path
                    d="M55 41 L60 54 L63 62"
                    stroke="#3E1906"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="63" cy="63" r="1.9" fill="#1C1008" />
                </g>

                {/* Tail */}
                <path
                  d="M16 32 C10 29, 8 32, 10 36 C12 37, 15 35, 16 33 Z"
                  fill="#E6C29F"
                />

                {/* Torso & Neck */}
                <path
                  d="M16 33 C19 27, 32 26, 46 28 C53 29, 59 24, 62 17 C64 14, 68 13, 70 16 C69 24, 66 33, 62 40 C58 45, 50 45, 36 44 C26 44, 18 42, 16 33 Z"
                  fill={deer.farLayer ? "url(#deerCoatFar)" : "url(#deerCoat)"}
                />

                {/* Cream Chest/Belly Accent */}
                <path
                  d="M25 42 C34 43, 47 43, 55 40 C59 36, 62 30, 65 24 C62 27, 58 33, 53 38 C45 40, 34 40, 25 42 Z"
                  fill="#EBD0B0"
                  opacity={deer.farLayer ? 0.65 : 0.88}
                />

                {/* Near Back Leg */}
                <g
                  style={{
                    transformOrigin: "22px 39px",
                    animation: `deer-leg-ba 0.54s ease-in-out ${deer.delay} infinite`,
                  }}
                >
                  <path
                    d="M22 39 L16 53 L13 62"
                    stroke={deer.farLayer ? "#5C2D0C" : "#7C3F1D"}
                    strokeWidth="4.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="13" cy="63" r="2.1" fill="#1C1008" />
                </g>

                {/* Near Front Leg */}
                <g
                  style={{
                    transformOrigin: "59px 40px",
                    animation: `deer-leg-fa 0.54s ease-in-out ${deer.delay} infinite`,
                  }}
                >
                  <path
                    d="M59 40 L65 53 L69 61"
                    stroke={deer.farLayer ? "#5C2D0C" : "#7C3F1D"}
                    strokeWidth="4.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="69" cy="62" r="2" fill="#1C1008" />
                </g>

                {/* Festive Harness & Gold Bell */}
                <path
                  d="M58 21 C62 24, 65 24, 68 23"
                  stroke="#DC2626"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="66" cy="25" r="2.2" fill="#FBBF24" />

                {/* Antlers */}
                <path
                  d="M66 10 C64 4, 59 1, 54 -1 M62 5 C64 2, 65 -1, 64 -3 M58 2 C55 3, 53 2, 51 0"
                  stroke="#D4A373"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M70 10 C70 4, 68 0, 66 -3 M69 4 C72 2, 74 0, 75 -2"
                  stroke="#B88655"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />

                {/* Ear */}
                <ellipse
                  cx="63"
                  cy="12"
                  rx="3.6"
                  ry="1.8"
                  transform="rotate(-25 63 12)"
                  fill="#6E3516"
                />

                {/* Head & Snout */}
                <path
                  d="M64 13 C66 9, 72 9, 76 12 C80 14, 84 15, 84 18 C84 21, 79 22, 73 21 C69 21, 65 19, 64 13 Z"
                  fill={deer.farLayer ? "#6E3516" : "#8B4513"}
                />

                {/* Eye */}
                <circle cx="73" cy="14" r="1.3" fill="#111827" />
                <circle cx="73.4" cy="13.6" r="0.45" fill="#FFFFFF" />

                {/* Nose — Rudolph gets a bright glowing red beacon! */}
                {deer.isLeader ? (
                  <g className="rudolph-nose-halo">
                    <circle cx="84.5" cy="17.5" r="7.5" fill="url(#rudolphBeacon)" />
                    <circle cx="84.5" cy="17.5" r="2.6" fill="#EF4444" />
                    <circle cx="83.8" cy="16.8" r="0.8" fill="#FCA5A5" />
                  </g>
                ) : (
                  <circle cx="84" cy="17.5" r="1.8" fill="#1F1209" />
                )}
              </g>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

export default SantaSleighRide;
