export function CalligraphicCompanion() {
  return (
    <main className="calligraphic-launch" aria-label="Ramadan Companion launch screen">
      <style>{`
        .calligraphic-launch {
          --ink: #132b29;
          --ivory: #f6edda;
          --gold: #e9c98e;
          position: relative;
          display: flex;
          min-height: 100vh;
          min-height: 100dvh;
          width: 100%;
          overflow: hidden;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          isolation: isolate;
          color: var(--ivory);
          background: #172622;
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .calligraphic-backdrop {
          position: absolute;
          z-index: -2;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: 46% center;
          filter: saturate(.78);
        }
        .calligraphic-launch::after {
          position: absolute;
          z-index: -1;
          inset: 0;
          content: "";
          pointer-events: none;
          background:
            radial-gradient(ellipse at 50% 45%, rgba(21, 42, 38, .18), rgba(10, 21, 20, .48) 72%),
            linear-gradient(180deg, rgba(8, 18, 17, .50), rgba(12, 27, 24, .17) 39%, rgba(10, 20, 19, .77));
        }
        .calligraphic-grain {
          position: absolute;
          z-index: 0;
          inset: 0;
          pointer-events: none;
          opacity: .065;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.35'/%3E%3C/svg%3E");
          mix-blend-mode: soft-light;
        }
        .cc-topline {
          z-index: 1;
          width: 100%;
          padding: calc(env(safe-area-inset-top, 0px) + 42px) 28px 0;
          color: rgba(246, 237, 218, .77);
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .26em;
          text-align: center;
          text-transform: uppercase;
          animation: cc-arrive 900ms cubic-bezier(.2,.7,.2,1) both;
        }
        .cc-center {
          z-index: 1;
          display: flex;
          width: min(100%, 430px);
          flex: 1;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 20px 28px 28px;
          text-align: center;
          animation: cc-arrive 1100ms 100ms cubic-bezier(.2,.7,.2,1) both;
        }
        .cc-seal {
          position: relative;
          display: grid;
          width: clamp(178px, 53vw, 218px);
          aspect-ratio: 1;
          place-items: center;
          margin: 0 0 28px;
        }
        .cc-seal::before,
        .cc-seal::after {
          position: absolute;
          inset: 9px;
          border: 1px solid rgba(233, 201, 142, .57);
          border-radius: 50%;
          content: "";
        }
        .cc-seal::after {
          inset: 17px;
          border-color: rgba(246, 237, 218, .19);
        }
        .cc-seal svg {
          width: 78%;
          height: 78%;
          overflow: visible;
          filter: drop-shadow(0 3px 18px rgba(225, 181, 112, .12));
        }
        .cc-wordmark {
          margin: 0;
          color: var(--ivory);
          font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif;
          font-size: clamp(39px, 11vw, 49px);
          font-weight: 400;
          letter-spacing: -.055em;
          line-height: .98;
        }
        .cc-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 21px 0 15px;
          color: var(--gold);
        }
        .cc-divider::before, .cc-divider::after {
          width: 28px;
          height: 1px;
          content: "";
          background: rgba(233, 201, 142, .6);
        }
        .cc-divider span {
          font-size: 11px;
          line-height: 1;
        }
        .cc-subtitle {
          margin: 0;
          color: rgba(246, 237, 218, .78);
          font-size: 10px;
          font-weight: 500;
          letter-spacing: .24em;
          text-transform: uppercase;
        }
        .cc-footer {
          z-index: 1;
          padding: 0 24px calc(env(safe-area-inset-bottom, 0px) + 28px);
          color: rgba(246, 237, 218, .83);
          font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif;
          font-size: 15px;
          font-style: italic;
          letter-spacing: .035em;
          animation: cc-arrive 1100ms 260ms cubic-bezier(.2,.7,.2,1) both;
        }
        @keyframes cc-arrive {
          from { opacity: 0; transform: translateY(9px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .cc-topline, .cc-center, .cc-footer { animation: none; }
        }
      `}</style>
      <img
        className="calligraphic-backdrop"
        src="/__mockup/images/sunset-masjid-lantern-ramadan-night-background.png"
        alt=""
        aria-hidden="true"
      />
      <div className="calligraphic-grain" aria-hidden="true" />
      <div className="cc-topline">A gentler rhythm, each day</div>
      <section className="cc-center" aria-label="Ramadan Companion">
        <div className="cc-seal" aria-hidden="true">
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M54 128C78 133 112 127 132 105C151 84 144 53 122 49C105 46 94 63 101 76C108 89 128 87 137 73" stroke="#E9C98E" strokeWidth="3.1" strokeLinecap="round" />
            <path d="M66 144C94 151 134 139 150 110C162 88 156 67 146 58" stroke="#E9C98E" strokeWidth="1.35" strokeLinecap="round" opacity=".75" />
            <path d="M72 120C67 102 72 81 84 66C92 55 103 49 115 47" stroke="#F6EDDA" strokeWidth="1.5" strokeLinecap="round" opacity=".9" />
            <path d="M57 132C77 116 92 98 99 79C103 68 104 58 101 48" stroke="#E9C98E" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M98 49C104 38 120 34 131 40C140 45 143 55 139 63" stroke="#F6EDDA" strokeWidth="1.25" strokeLinecap="round" opacity=".82" />
            <path d="M54 128C46 129 40 135 42 141C45 148 56 146 66 140" stroke="#E9C98E" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="143" cy="67" r="2.4" fill="#E9C98E" />
            <path d="M100 30V22M100 178V170M30 100H22M178 100H170" stroke="#E9C98E" strokeWidth="1" opacity=".65" strokeLinecap="round" />
          </svg>
        </div>
        <h1 className="cc-wordmark">Ramadan<br />Companion</h1>
        <div className="cc-divider" aria-hidden="true"><span>✳</span></div>
        <p className="cc-subtitle">Make room for what matters</p>
      </section>
      <footer className="cc-footer">Ramadan Mubarak</footer>
    </main>
  );
}
