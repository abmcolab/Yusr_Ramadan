export function CelestialCrescent() {
  return (
    <main className="celestial-splash" aria-label="Ramadan Companion launch screen">
      <style>{`
        .celestial-splash {
          --night: #102c27;
          --night-deep: #0b211e;
          --mist: #dbe4d8;
          --gold: #d4b574;
          position: relative;
          box-sizing: border-box;
          display: flex;
          min-height: 100svh;
          width: 100%;
          flex-direction: column;
          align-items: center;
          overflow: hidden;
          padding: max(42px, env(safe-area-inset-top)) 28px max(34px, env(safe-area-inset-bottom));
          color: var(--mist);
          background:
            radial-gradient(ellipse at 50% 39%, rgba(60, 105, 86, .31) 0%, rgba(25, 62, 52, .17) 28%, transparent 57%),
            linear-gradient(164deg, #15362f 0%, var(--night) 43%, var(--night-deep) 100%);
          font-family: "Avenir Next", Avenir, "Segoe UI", sans-serif;
          isolation: isolate;
        }
        .celestial-splash *,
        .celestial-splash *::before,
        .celestial-splash *::after { box-sizing: border-box; }
        .celestial-splash::before {
          position: absolute;
          z-index: -1;
          inset: 0;
          content: "";
          opacity: .2;
          background-image: radial-gradient(rgba(224, 218, 191, .28) .55px, transparent .75px);
          background-size: 17px 17px;
          mask-image: linear-gradient(to bottom, transparent, #000 18%, #000 78%, transparent);
          pointer-events: none;
        }
        .celestial-topline {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 11px;
          margin-top: 5px;
          color: rgba(221, 224, 204, .72);
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .24em;
          text-transform: uppercase;
        }
        .celestial-topline::before,
        .celestial-topline::after {
          content: "";
          width: 25px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(212,181,116,.63));
        }
        .celestial-topline::after { transform: scaleX(-1); }
        .celestial-art {
          position: relative;
          display: grid;
          place-items: center;
          width: min(100%, 350px);
          height: 390px;
          margin-top: clamp(48px, 8vh, 78px);
          flex: 0 0 auto;
        }
        .celestial-halo {
          position: absolute;
          width: 276px;
          height: 276px;
          border: 1px solid rgba(220, 208, 169, .13);
          border-radius: 50%;
          box-shadow: 0 0 0 23px rgba(220, 208, 169, .025), 0 0 0 57px rgba(220, 208, 169, .018);
        }
        .celestial-halo::before,
        .celestial-halo::after {
          position: absolute;
          content: "";
          border-radius: 50%;
        }
        .celestial-halo::before {
          inset: 14px;
          border: 1px dashed rgba(220, 208, 169, .12);
          transform: rotate(-25deg);
        }
        .celestial-halo::after {
          width: 5px;
          height: 5px;
          top: 43px;
          right: 28px;
          background: #e5d19c;
          box-shadow: 0 0 11px rgba(229, 209, 156, .5);
        }
        .celestial-moon {
          position: relative;
          z-index: 1;
          width: 226px;
          height: 246px;
          filter: drop-shadow(0 12px 28px rgba(0,0,0,.22));
        }
        .celestial-star {
          position: absolute;
          color: rgba(230, 211, 161, .88);
          font-family: Georgia, serif;
          font-size: 14px;
          line-height: 1;
        }
        .celestial-star.one { top: 44px; left: 54px; font-size: 11px; }
        .celestial-star.two { top: 105px; right: 39px; font-size: 8px; opacity: .66; }
        .celestial-star.three { bottom: 66px; left: 37px; font-size: 8px; opacity: .7; }
        .celestial-star.four { bottom: 101px; right: 61px; font-size: 11px; }
        .celestial-orbit {
          position: absolute;
          width: 324px;
          height: 324px;
          border-radius: 50%;
          border: 1px solid transparent;
          border-top-color: rgba(220, 208, 169, .18);
          transform: rotate(31deg);
        }
        .celestial-orbit::after {
          content: "";
          position: absolute;
          top: 22px;
          left: 69px;
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background: rgba(234, 218, 175, .9);
        }
        .celestial-copy {
          position: relative;
          z-index: 2;
          display: flex;
          width: 100%;
          flex-direction: column;
          align-items: center;
          margin-top: 22px;
          text-align: center;
        }
        .celestial-kicker {
          margin: 0 0 17px;
          color: var(--gold);
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .32em;
          text-transform: uppercase;
        }
        .celestial-title {
          margin: 0;
          color: #f0ead9;
          font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif;
          font-size: clamp(39px, 11vw, 48px);
          font-weight: 400;
          letter-spacing: -.045em;
          line-height: .99;
        }
        .celestial-title span { display: block; font-style: italic; font-weight: 400; }
        .celestial-caption {
          margin: 24px 0 0;
          color: rgba(218, 225, 211, .66);
          font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif;
          font-size: 15px;
          font-style: italic;
          letter-spacing: .015em;
        }
        .celestial-footer {
          margin-top: auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding-top: 38px;
          color: rgba(218, 225, 211, .46);
          font-size: 8px;
          font-weight: 500;
          letter-spacing: .24em;
          text-transform: uppercase;
        }
        .celestial-footer-mark {
          width: 22px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(212,181,116,.75), transparent);
        }
        @media (max-height: 760px) {
          .celestial-art { height: 310px; margin-top: 30px; }
          .celestial-halo { transform: scale(.82); }
          .celestial-orbit { transform: rotate(31deg) scale(.82); }
          .celestial-moon { transform: scale(.83); }
          .celestial-copy { margin-top: 7px; }
          .celestial-footer { padding-top: 23px; }
        }
        @media (prefers-reduced-motion: no-preference) {
          .celestial-halo::after { animation: star-breathe 4.8s ease-in-out infinite; }
          @keyframes star-breathe { 0%, 100% { opacity: .58; } 50% { opacity: 1; } }
        }
        @media (prefers-reduced-motion: reduce) {
          .celestial-halo::after { animation: none; }
        }
      `}</style>

      <div className="celestial-topline">A month of light</div>

      <div className="celestial-art" aria-hidden="true">
        <div className="celestial-orbit" />
        <div className="celestial-halo" />
        <span className="celestial-star one">✦</span>
        <span className="celestial-star two">✧</span>
        <span className="celestial-star three">✦</span>
        <span className="celestial-star four">✧</span>
        <svg className="celestial-moon" viewBox="0 0 240 260" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="crescent-surface" x1="45" y1="24" x2="211" y2="227" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F0D99E" />
              <stop offset=".52" stopColor="#D7BB7A" />
              <stop offset="1" stopColor="#A9894F" />
            </linearGradient>
            <radialGradient id="crescent-light" cx="0" cy="0" r="1" gradientTransform="matrix(88 106 -104 86 66 63)" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFF1C9" stopOpacity=".72" />
              <stop offset="1" stopColor="#FFF1C9" stopOpacity="0" />
            </radialGradient>
            <mask id="crescent-cutout">
              <rect width="240" height="260" fill="black" />
              <circle cx="117" cy="130" r="91" fill="white" />
              <circle cx="163" cy="103" r="82" fill="black" />
            </mask>
          </defs>
          <circle cx="117" cy="130" r="91" fill="url(#crescent-surface)" mask="url(#crescent-cutout)" />
          <circle cx="117" cy="130" r="91" fill="url(#crescent-light)" mask="url(#crescent-cutout)" />
          <path d="M75 55c-17 19-27 45-27 73 0 56 42 101 96 107" stroke="#F7EAC8" strokeOpacity=".42" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M69 179c12 20 30 35 51 43" stroke="#8F7545" strokeOpacity=".3" strokeWidth="1" strokeLinecap="round" />
          <path d="M188 48l2.2 6.8L197 57l-6.8 2.2L188 66l-2.2-6.8L179 57l6.8-2.2L188 48Z" fill="#E7D19B" />
          <circle cx="50" cy="94" r="1.6" fill="#F1DCA8" fillOpacity=".8" />
        </svg>
      </div>

      <section className="celestial-copy">
        <p className="celestial-kicker">Your days, held gently</p>
        <h1 className="celestial-title">Ramadan <span>Companion</span></h1>
        <p className="celestial-caption">A little more present, every day.</p>
      </section>

      <footer className="celestial-footer">
        <span className="celestial-footer-mark" />
        <span>Here for the holy month</span>
      </footer>
    </main>
  );
}
