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
          background: #101311;
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          isolation: isolate;
        }
        .launch-background {
          position: absolute;
          z-index: -2;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: 42% center;
          pointer-events: none;
        }
        .sunset-launch::after {
          position: absolute;
          z-index: -1;
          inset: 0;
          content: "";
          pointer-events: none;
          background: linear-gradient(
            180deg,
            rgba(7, 14, 14, .5) 0%,
            rgba(7, 14, 14, .27) 25%,
            rgba(7, 14, 14, .12) 53%,
            rgba(7, 14, 14, .38) 78%,
            rgba(7, 14, 14, .76) 100%
          );
        }
        .sunset-launch::before {
          position: absolute;
          z-index: 0;
          inset: 0;
          content: "";
          opacity: .08;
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
        @media (prefers-reduced-motion: reduce) {
          .launch-header, .launch-message, .launch-foot { animation: none; }
        }
      `}</style>
      <img
        className="launch-background"
        src="/__mockup/images/sunset-masjid-lantern-ramadan-night-background.png"
        alt=""
        aria-hidden="true"
      />
      <header className="launch-header">
        <div className="launch-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M15.9 3.3a8.6 8.6 0 1 0 4.8 15.7A9.4 9.4 0 0 1 15.9 3.3Z" fill="currentColor" />
            <path d="m19.3 3 .45 1.15 1.2.45-1.2.45L19.3 6.2l-.45-1.15-1.2-.45 1.2-.45L19.3 3Z" fill="currentColor" />
          </svg>
        </div>
        <h1 className="launch-name text-center text-6xl font-medium">Yusr Ramadan</h1>
        <p className="launch-kicker">A gentler rhythm, each day</p>
      </header>
      <p className="launch-message text-center text-lg font-normal">Track Your Ramadan the Smart way</p>
      <footer className="launch-foot text-center font-bold text-base">Ramadan Mubarak</footer>
    </main>
  );
}
