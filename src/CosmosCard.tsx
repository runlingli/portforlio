import { useEffect, useRef, useState, type MouseEvent } from "react";
import "./cosmos-card.css";

const base = import.meta.env.BASE_URL;
const SPACE_URL = "/space/";

/**
 * Three rendered layers preview the 3D portfolio with pointer parallax.
 * On click, a full-screen fade matches the loading screen at /space/.
 */
export default function CosmosCard() {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const starsRef = useRef<HTMLCanvasElement | null>(null);
  const [entering, setEntering] = useState(false);

  // Pause the stars and meteors when the card leaves the viewport.
  useEffect(() => {
    const card = cardRef.current, cv = starsRef.current;
    const ctx = cv?.getContext("2d");
    if (!card || !cv || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, visible = true, shoot = { t: -1, x: 0, y: 0 };
    const stars = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.1 + 0.35, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.6 }));
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = card.clientWidth; h = card.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (ms: number) => {
      const time = ms / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * s.s + s.p));
        ctx.fillStyle = `rgba(255,244,250,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, 6.283); ctx.fill();
      }
      if (shoot.t < 0 && Math.random() < 0.004) shoot = { t: 0, x: 0.15 + Math.random() * 0.6, y: Math.random() * 0.3 };
      if (shoot.t >= 0) {
        shoot.t += 0.016;
        const k = shoot.t / 0.9, x = (shoot.x + k * 0.35) * w, y = (shoot.y + k * 0.18) * h;
        const g = ctx.createLinearGradient(x - 60, y - 31, x, y);
        g.addColorStop(0, "rgba(255,230,245,0)"); g.addColorStop(1, `rgba(255,236,248,${(0.85 * (1 - k)).toFixed(3)})`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 60, y - 31); ctx.lineTo(x, y); ctx.stroke();
        if (k >= 1) shoot.t = -1;
      }
      if (visible && !reduce) raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    });
    resize(); io.observe(card);
    if (reduce) draw(0);
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", resize); };
  }, []);

  // Foreground layers move farther than background layers.
  const onMove = (e: MouseEvent<HTMLAnchorElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    card.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const onLeave = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--mx", "0"); card.style.setProperty("--my", "0");
  };

  // Zoom toward the cottage while the loading veil expands to fill the screen.
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (entering) return;
    const card = cardRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!card || reduce) { window.location.assign(SPACE_URL); return; }
    setEntering(true);
    const r = card.getBoundingClientRect();
    const veil = document.createElement("div");
    veil.className = "cosmos-veil";
    const W = window.innerWidth, H = window.innerHeight;
    veil.style.clipPath = `inset(${r.top}px ${W - r.right}px ${H - r.bottom}px ${r.left}px round 22px)`;
    document.body.appendChild(veil);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      veil.classList.add("open");
      veil.style.clipPath = "inset(0px 0px 0px 0px round 0px)";
    }));
    window.setTimeout(() => window.location.assign(SPACE_URL), 1150);
  };

  // Reset the transition when the browser restores the page from its back-forward cache.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setEntering(false);
      document.querySelectorAll(".cosmos-veil").forEach((v) => v.remove());
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <a
      ref={cardRef}
      href={SPACE_URL}
      className={`card card-cosmos${entering ? " entering" : ""}`}
      id="cosmos-card"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onClick}
      aria-label="Enter my 3D portfolio: a flying cottage in a cosmos of projects"
    >
      <div className="cz-layer cz-bg" style={{ backgroundImage: `url(${base}cosmos/bg.webp)` }} />
      <canvas className="cz-stars" ref={starsRef} aria-hidden="true" />
      <div className="cz-layer cz-planets" style={{ backgroundImage: `url(${base}cosmos/planets.webp)` }} />
      <div className="cz-layer cz-house" style={{ backgroundImage: `url(${base}cosmos/house.webp)` }} />
      <div className="cz-label">// 3d portfolio</div>
      <div className="cz-hint">
        <span className="cz-dia" aria-hidden="true" />
        click · step into the cosmos
      </div>
    </a>
  );
}
