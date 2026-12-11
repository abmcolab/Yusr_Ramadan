export function LanternThreshold() {
  return (
    <main className="lantern-launch">
      <style>{`
        .lantern-launch {
          --night: #10251f;
          --night-deep: #0b1b17;
          --sage: #b7c3ae;
          --ivory: #f3ead7;
          --gold: #d7a756;
          position: relative;
          isolation: isolate;
          display: flex;
          min-height: 100svh;
          width: 100%;
          overflow: hidden;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          box-sizing: border-box;
          padding: max(36px, env(safe-area-inset-top)) 28px max(42px, env(safe-area-inset-bottom));
          background:
            radial-gradient(ellipse 76% 45% at 50% 54%, rgba(87, 91, 56, .24), transparent 74%),
            linear-gradient(165deg, #173129 0%, var(--night) 48%, var(--night-deep) 100%);
          color: var(--ivory);
          font-family: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
          text-align: center;
        }
        .lantern-launch::before {
          position: absolute;
          z-index: -1;
          inset: 0;
          content: "";
          opacity: .16;
          pointer-events: none;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.23'/%3E%3C/svg%3E");
          mix-blend-mode: soft-light;
        }
        .launch-mark {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #d1d1bb;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: .18em;
          text-transform: uppercase;
          opacity: .9;
        }
        .mark-seal {
          display: grid;
          width: 24px;
          height: 24px;
          place-items: center;
          border: 1px solid rgba(215, 167, 86, .7);
          border-radius: 50%;
          color: var(--gold);
        }
        .threshold-art {
          position: absolute;
          top: 50%;
          left: 50%;
          width: min(100%, 430px);
          height: min(72vh, 650px);
          transform: translate(-50%, -50%);
          overflow: visible;
        }
        .threshold-glow {
          transform-origin: 50% 56%;
          animation: glow-breathe 5.5s ease-in-out infinite;
        }
        .lantern-light {
          transform-origin: 50% 33%;
          animation: lantern-sway 7s ease-in-out infinite;
        }
        .launch-copy {
          position: relative;
          z-index: 1;
          margin-top: auto;
          padding-top: min(63vh, 520px);
        }
        .launch-kicker {
          margin: 0 0 14px;
          color: #d9b66e;
          font-size: 10px;
          font-weight: 500;
          letter-spacing: .26em;
          line-height: 1.4;
          text-transform: uppercase;
        }
        .launch-title {
          margin: 0;
          color: var(--ivory);
          font-family: 'Iowan Old Style', 'Palatino Linotype', Georgia, serif;
          font-size: clamp(31px, 8.2vw, 38px);
          font-weight: 500;
          letter-spacing: -.055em;
          line-height: 1.1;
        }
        .launch-caption {
          margin: 13px 0 0;
          color: #bdc5b7;
          font-size: 13px;
          font-weight: 400;
          letter-spacing: .035em;
          line-height: 1.55;
        }
        .launch-rule {
          display: flex;
          width: 70px;
          align-items: center;
          justify-content: center;
          gap: 7px;
          margin: 28px auto 0;
          color: #c79a4f;
          opacity: .82;
        }
        .launch-rule::before,
        .launch-rule::after {
          width: 23px;
          height: 1px;
          background: currentColor;
          content: "";
          opacity: .65;
        }
        @keyframes glow-breathe {
          0%, 100% { opacity: .72; transform: scale(.98); }
          50% { opacity: 1; transform: scale(1.035); }
        }
        @keyframes lantern-sway {
          0%, 100% { transform: rotate(-1deg); }
          50% { transform: rotate(1deg); }
        }
        @media (max-height: 720px) {
          .lantern-launch { padding-top: max(22px, env(safe-area-inset-top)); padding-bottom: max(22px, env(safe-area-inset-bottom)); }
          .threshold-art { height: 68vh; }
          .launch-copy { padding-top: 58vh; }
          .launch-rule { margin-top: 18px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .threshold-glow, .lantern-light { animation: none; }
        }
      `}</style>

      <div className="launch-mark" aria-label="Ramadan Companion">
        <span className="mark-seal" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M7.45 1.25a4.65 4.65 0 1 0 3.3 7.9A4.8 4.8 0 0 1 7.45 1.25Z" stroke="currentColor" strokeWidth="1.05" />
            <path d="m8.95 2.8.32.63.7.1-.51.49.12.69-.63-.33-.62.33.12-.69-.51-.49.7-.1.31-.63Z" fill="currentColor" />
          </svg>
        </span>
        <span>Ramadan, held close</span>
      </div>

      <svg className="threshold-art" viewBox="0 0 390 640" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="thresholdAura" cx="0" cy="0" r="1" gradientTransform="matrix(0 238 -166 0 195 347)" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D8A94E" stopOpacity=".48" />
            <stop offset=".52" stopColor="#C88D3E" stopOpacity=".14" />
            <stop offset="1" stopColor="#C88D3E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="doorInterior" x1="195" x2="195" y1="166" y2="553" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C79448" stopOpacity=".17" />
            <stop offset=".52" stopColor="#A8793E" stopOpacity=".2" />
            <stop offset="1" stopColor="#B99054" stopOpacity=".07" />
          </linearGradient>
          <linearGradient id="archStroke" x1="81" x2="309" y1="136" y2="555" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D0AD70" stopOpacity=".9" />
            <stop offset="1" stopColor="#927143" stopOpacity=".55" />
          </linearGradient>
          <radialGradient id="lampFlame" cx="0" cy="0" r="1" gradientTransform="matrix(0 44 -30 0 195 195)" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE6A4" />
            <stop offset=".35" stopColor="#F3BE65" stopOpacity=".88" />
            <stop offset="1" stopColor="#E1A343" stopOpacity="0" />
          </radialGradient>
          <filter id="soften" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="17" />
          </filter>
        </defs>

        <ellipse cx="195" cy="360" rx="162" ry="225" fill="url(#thresholdAura)" className="threshold-glow" />
        <circle cx="195" cy="192" r="76" fill="url(#lampFlame)" filter="url(#soften)" className="threshold-glow" />

        {/* Quiet architecture: one nested arch, with a lit threshold. */}
        <path d="M70 557V267C70 161 126 100 195 100s125 61 125 167v290" stroke="url(#archStroke)" strokeWidth="1.3" />
        <path d="M88 557V272c0-90 45-145 107-145s107 55 107 145v285" stroke="#B49765" strokeOpacity=".28" strokeWidth="1" />
        <path d="M106 557V280c0-75 34-119 89-119s89 44 89 119v277" fill="url(#doorInterior)" stroke="#D6B777" strokeOpacity=".54" strokeWidth="1.2" />
        <path d="M115 556V285c0-67 29-105 80-105s80 38 80 105v271" fill="#17251F" fillOpacity=".64" />
        <path d="M126 556V293c0-55 23-86 69-86s69 31 69 86v263" fill="url(#doorInterior)" />
        <path d="M195 209v347" stroke="#D8B36E" strokeOpacity=".22" />
        <path d="M126 556h138" stroke="#D2B171" strokeOpacity=".54" strokeWidth="1.3" />
        <path d="M69 557h252" stroke="#D6B777" strokeOpacity=".42" />

        {/* A single small lantern, hung just inside the doorway. */}
        <g className="lantern-light">
          <path d="M195 79v40" stroke="#D5B36E" strokeOpacity=".76" />
          <path d="M188 117h14" stroke="#D5B36E" strokeWidth="1.3" strokeLinecap="round" />
          <path d="m185 124 10-5 10 5-3 7h-14l-3-7Z" fill="#C89242" fillOpacity=".46" stroke="#E5BF78" strokeWidth="1" />
          <path d="M188 131h14l-2.5 22h-9L188 131Z" fill="#D49A43" fillOpacity=".2" stroke="#E5BF78" strokeWidth="1" />
          <path d="M192 136h6v12h-6z" fill="#F4C978" fillOpacity=".7" />
          <path d="M186 154h18l-3 5h-12l-3-5Z" fill="#C89242" fillOpacity=".5" stroke="#E5BF78" strokeWidth=".8" />
          <path d="M195 159v6" stroke="#E5BF78" strokeWidth=".8" />
          <circle cx="195" cy="142" r="19" fill="url(#lampFlame)" opacity=".34" />
        </g>

        {/* Sparse evening stars: a restrained, intimate sky. */}
        <circle cx="117" cy="130" r="1.2" fill="#E9CF99" fillOpacity=".68" />
        <circle cx="274" cy="151" r="1.1" fill="#E9CF99" fillOpacity=".58" />
        <circle cx="296" cy="225" r=".9" fill="#E9CF99" fillOpacity=".5" />
        <circle cx="91" cy="228" r=".8" fill="#E9CF99" fillOpacity=".52" />
        <path d="M286 184v5m-2.5-2.5h5" stroke="#E9CF99" strokeOpacity=".58" strokeWidth=".7" />
        <path d="M103 185v4m-2-2h4" stroke="#E9CF99" strokeOpacity=".52" strokeWidth=".7" />
      </svg>

      <section className="launch-copy" aria-label="Ramadan Companion">
        <p className="launch-kicker">A light for every day</p>
        <h1 className="launch-title">Ramadan<br />Companion</h1>
        <p className="launch-caption">Your days, held with care.</p>
        <div className="launch-rule" aria-hidden="true">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M5 0.8 6.2 3.8 9.2 5 6.2 6.2 5 9.2 3.8 6.2.8 5l3-1.2L5 .8Z" fill="currentColor" />
          </svg>
        </div>
      </section>
    </main>
  );
}
