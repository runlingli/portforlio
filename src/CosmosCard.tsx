import { useEffect, useRef, useState, type MouseEvent } from "react";
import "./cosmos-card.css";

type Lang = "en" | "zh";
const base = import.meta.env.BASE_URL;
const SPACE_URL = "/space/";

/**
 * 首页第二张卡片：3D 作品集的预览。
 * 三层真实渲染（星云背景、两颗星球、飞行小屋）跟着鼠标做视差，小屋轻轻浮动；
 * 点击后各层朝小屋放大，同时一层和宇宙载入画面相同的暮色从卡片铺满整个屏幕，再进入 /space/。
 */
export default function CosmosCard({ lang }: { lang: Lang }) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const starsRef = useRef<HTMLCanvasElement | null>(null);
  const [entering, setEntering] = useState(false);
  const t = (en: string, zh: string) => (lang === "zh" ? zh : en);

  // 闪烁的星星和偶尔划过的流星（画面不在视口里时停下）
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

  // 视差：鼠标或手指在卡片上移动时，越近的层动得越多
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

  // 点击：卡片里的画面朝小屋冲进去，同时暮色从卡片铺满全屏，接上宇宙的载入画面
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

  // 从宇宙用浏览器的返回键回来时，把状态复原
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
      aria-label={t("Enter my 3D portfolio: a flying cottage in a cosmos of projects", "进入我的 3D 作品集：一座在宇宙里飞行的小屋，每颗星都是一个项目")}
    >
      <div className="cz-layer cz-bg" style={{ backgroundImage: `url(${base}cosmos/bg.webp)` }} />
      <canvas className="cz-stars" ref={starsRef} aria-hidden="true" />
      <div className="cz-layer cz-planets" style={{ backgroundImage: `url(${base}cosmos/planets.webp)` }} />
      <div className="cz-layer cz-house" style={{ backgroundImage: `url(${base}cosmos/house.webp)` }} />
      <div className="cz-label">{t("// 3d portfolio", "// 3D 作品集")}</div>
      <div className="cz-hint">
        <span className="cz-dia" aria-hidden="true" />
        {t("click · step into the cosmos", "点击 · 走进宇宙")}
      </div>
    </a>
  );
}
