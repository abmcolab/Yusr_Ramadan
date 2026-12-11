export function SunsetMasjid() {
  return (
    <main className="sunset-launch" aria-label="Ramadan Companion launch screen">
      <style>{`
        .sunset-launch {
          --night: #102b29;
          --deep: #173a35;
          --gold: #e7bd72;
          --cream: #f6ecd8;
          position: relative;
          display: flex;
          min-height: 100vh;
          min-height: 100dvh;
          width: 100%;
          overflow: hidden;
          flex-direction: column;
          align-items: center;
          color: var(--cream);
          background:
            radial-gradient(ellipse at 50% 68%, rgba(228, 151, 97, .28), transparent 39%),
            linear-gradient(180deg, #122f30 0%, #244442 34%, #9a6450 69%, #e5a86e 100%);
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          isolation: isolate;
        }
        .sunset-launch::before {
          position: absolute;
          z-index: -1;
          inset: 0;
          content: "";
          opacity: .15;
          pointer-events: none;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.23'/%3E%3C/svg%3E");
          mix-blend-mode: soft-light;
        }
        .launch-header {
          z-index: 2;
          display: flex;
          width: 100%;
          flex-direction: column;
          align-items: center;
          padding: calc(env(safe-area-inset-top, 0px) + 48px) 24px 0;
          text-align: center;
          animation: reveal-in 900ms cubic-bezier(.2,.7,.2,1) both;
        }
        .launch-mark {
          display: grid;
          width: 42px;
          height: 42px;
          place-items: center;
          margin-bottom: 17px;
          border: 1px solid rgba(231, 189, 114, .54);
          border-radius: 50%;
          color: var(--gold);
        }
        .launch-mark svg { width: 22px; height: 22px; }
        .launch-name {
          margin: 0;
          color: var(--cream);
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(27px, 7.5vw, 34px);
          font-weight: 400;
          letter-spacing: -.045em;
          line-height: 1.05;
        }
        .launch-kicker {
          margin: 13px 0 0;
          color: #e9c98f;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: .24em;
          text-transform: uppercase;
        }
        .launch-scene {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }
        .launch-message {
          position: absolute;
          z-index: 2;
          top: 32.1%;
          left: 7%;
          width: 64%;
          padding: 0;
          color: rgba(255, 237, 205, .91);
          font-family: Georgia, "Times New Roman", serif;
          font-size: 16px;
          font-style: italic;
          font-weight: 400;
          letter-spacing: .005em;
          text-align: left;
          animation: reveal-in 1100ms 180ms cubic-bezier(.2,.7,.2,1) both;
        }
        .launch-lantern {
          position: absolute;
          z-index: 1;
          top: 24%;
          right: -72px;
          width: min(78vw, 300px);
          height: auto;
          pointer-events: none;
          filter: drop-shadow(0 0 18px rgba(238, 188, 104, .26));
          animation: lantern-in 1100ms 180ms cubic-bezier(.2,.7,.2,1) both;
        }
        .launch-foot {
          position: absolute;
          z-index: 2;
          right: 20px;
          bottom: calc(env(safe-area-inset-bottom, 0px) + 27px);
          left: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 11px;
          color: rgba(255, 238, 207, .84);
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .22em;
          text-transform: uppercase;
          animation: reveal-in 1200ms 350ms cubic-bezier(.2,.7,.2,1) both;
        }
        .launch-foot::before, .launch-foot::after {
          width: 21px;
          height: 1px;
          content: "";
          background: rgba(238, 196, 128, .55);
        }
        @keyframes reveal-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes lantern-in {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .launch-header, .launch-message, .launch-lantern, .launch-foot { animation: none; }
        }
      `}</style>
      <header className="launch-header">
        <div className="launch-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M15.9 3.3a8.6 8.6 0 1 0 4.8 15.7A9.4 9.4 0 0 1 15.9 3.3Z" fill="currentColor" />
            <path d="m19.3 3 .45 1.15 1.2.45-1.2.45L19.3 6.2l-.45-1.15-1.2-.45 1.2-.45L19.3 3Z" fill="currentColor" />
          </svg>
        </div>
        <h1 className="launch-name text-center font-medium text-6xl">Yusr Ramadan</h1>
        <p className="launch-kicker">A gentler rhythm, each day</p>
      </header>
      <p className="launch-message">Track Your Ramadan the Smart way</p>
      <img
        className="launch-lantern"
        src="/__mockup/images/ramadan-lantern-user-upload.png"
        alt="Golden Ramadan lantern hanging in front of the sunset"
      />
      <svg className="launch-scene" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Mosque silhouette beneath the last light of sunset">
        <defs>
          <linearGradient id="sunset-glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4c77d" stopOpacity=".02" />
            <stop offset=".5" stopColor="#f3c17b" stopOpacity=".82" />
            <stop offset="1" stopColor="#d98863" stopOpacity=".08" />
          </linearGradient>
          <linearGradient id="horizon-haze" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#e59d68" stopOpacity="0" />
            <stop offset=".5" stopColor="#efb678" stopOpacity=".53" />
            <stop offset="1" stopColor="#e59d68" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="sun-disc">
            <stop stopColor="#ffe0a0" stopOpacity=".9" />
            <stop offset="1" stopColor="#f4b875" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="195" cy="570" r="132" fill="url(#sunset-glow)" />
        <ellipse cx="195" cy="578" rx="185" ry="86" fill="url(#sun-disc)" opacity=".46" />
        <path d="M0 571c53-10 112-6 195-1 79 5 134 4 195-5v98H0v-92Z" fill="url(#horizon-haze)" opacity=".68" />

        <g fill="#f8d8a0" opacity=".64">
          <circle cx="54" cy="163" r="1.1" /><circle cx="328" cy="188" r="1" />
          <circle cx="286" cy="102" r=".8" /><circle cx="89" cy="248" r=".9" />
          <circle cx="347" cy="299" r=".8" /><circle cx="33" cy="327" r=".7" />
        </g>
        <path d="M310 135v10m-5-5h10" stroke="#f2d49c" strokeWidth=".8" opacity=".7" />
        <path d="M76 294v7m-3.5-3.5h7" stroke="#f2d49c" strokeWidth=".7" opacity=".55" />

        {/* Distant hills lend the architecture a quiet, grounded horizon. */}
        <path d="M0 614c45-29 76-17 116-5 35 11 68 8 105-8 50-22 113-17 169 2v103H0V614Z" fill="#8d6554" opacity=".57" />
        <path d="M0 641c44-15 76-8 118 2 44 11 87 3 126-10 44-14 96-8 146 4v96H0v-92Z" fill="#4a5042" opacity=".66" />

        {/* Minarets and central dome form a crisp, readable masjid silhouette. */}
        <g fill="#19352f">
          <path d="M0 686h390v158H0z" />
          <path d="M42 686V526h8v-20h6v20h8v160h-22Z" />
          <path d="m39 526 14-27 14 27H39Z" />
          <path d="M50 492h6v-12h-6z" />
          <path d="M35 560h36v6H35zM37 594h32v5H37z" />
          <path d="M322 686V506h8v-22h6v22h8v180h-22Z" />
          <path d="m319 506 14-27 14 27h-28Z" />
          <path d="M330 475h6v-13h-6z" />
          <path d="M315 544h36v6h-36zM317 580h32v5h-32z" />
          <path d="M115 686v-70c0-10 8-18 18-18s18 8 18 18v70h-36Z" />
          <path d="M239 686v-70c0-10 8-18 18-18s18 8 18 18v70h-36Z" />
          <path d="M96 686V654c0-7 6-13 13-13s13 6 13 13v32H96ZM268 686v-32c0-7 6-13 13-13s13 6 13 13v32h-26Z" />
          <path d="M151 686v-89c0-30 19-56 44-69 25 13 44 39 44 69v89h-88Z" />
          <path d="M192 516c-1-11 0-21 3-31 3 10 4 20 3 31h-6Z" />
          <path d="M191 485h8l-4-13-4 13Z" />
          <path d="M125 686v-28a10 10 0 0 1 20 0v28h-20ZM245 686v-28a10 10 0 0 1 20 0v28h-20Z" />
          <path d="M175 686v-53c0-11 9-20 20-20s20 9 20 20v53h-40Z" />
          <path d="M0 681h390v12H0z" />
        </g>
        <g fill="#d49c62" opacity=".69">
          <path d="M191 640a4 4 0 0 1 8 0v18h-8z" />
          <path d="M48 572a3 3 0 0 1 6 0v9h-6zM335 555a3 3 0 0 1 6 0v9h-6z" />
          <path d="M123 650a4 4 0 0 1 8 0v12h-8zM259 650a4 4 0 0 1 8 0v12h-8z" />
        </g>
        <path d="M0 703c66-4 125 3 194 0 75-3 130-5 196 1v140H0V703Z" fill="#132d29" />
        <path d="M0 712c86 5 144 2 194 2 63 0 128 5 196 0" fill="none" stroke="#d49a63" strokeOpacity=".31" strokeWidth="1" />
      </svg>
      <footer className="launch-foot text-center font-bold text-base">Ramadan Mubarak</footer>
    </main>
  );
}
