import { useEffect, useRef } from 'react';

/** Layered backdrop: drifting gradient → ambient glows → dot grid → particle network → cursor spotlight. */
export default function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, frame = 0;
    const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
    resize();
    const count = Math.min(60, Math.floor((w * h) / 22000));
    const pts = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
          if (d < 140) {
            ctx.strokeStyle = `rgba(233,211,166,${0.5 * (1 - d / 140)})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(250,240,220,0.9)';
        ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, 1.6, 0, Math.PI * 2); ctx.fill();
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener('resize', resize);

    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: MouseEvent) => {
      spotRef.current?.style.setProperty('--x', `${e.clientX}px`);
      spotRef.current?.style.setProperty('--y', `${e.clientY}px`);
    };
    if (fine) window.addEventListener('mousemove', onMove);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); window.removeEventListener('mousemove', onMove); };
  }, []);

  // Flowing contour lines, drawn twice side by side so they can scroll seamlessly
  const waves = Array.from({ length: 14 }, (_, i) => {
    const y = 60 + i * 55, a = 30 + (i % 4) * 14;
    return `M0 ${y} C 240 ${y - a}, 480 ${y + a}, 720 ${y} S 1200 ${y - a}, 1440 ${y}`;
  });

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 animate-drift bg-[length:300%_300%]"
        style={{ backgroundImage: 'linear-gradient(130deg,#21160F,#3E2C23,#2B1D16,#4A3328,#21160F)' }} />
      <div className="absolute -left-32 -top-40 h-[34rem] w-[34rem] animate-float rounded-full bg-burnt opacity-50 blur-[110px]" />
      <div className="absolute -bottom-40 -right-24 h-[36rem] w-[36rem] animate-float rounded-full bg-champagne opacity-30 blur-[120px] [animation-delay:-9s]" />
      <div className="absolute left-[45%] top-[30%] h-[22rem] w-[22rem] animate-float rounded-full bg-burnt-light opacity-25 blur-[100px] [animation-delay:-4s]" />
      <div className="absolute right-[20%] top-[-6rem] h-64 w-64 animate-float rounded-full border-[28px] border-champagne/10 blur-sm [animation-delay:-12s]" />
      <svg className="absolute bottom-0 left-0 h-[70%] w-[200%] animate-wave opacity-[0.14]" viewBox="0 0 2880 820" preserveAspectRatio="none">
        {[0, 1440].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`} fill="none" stroke="url(#lh-wave)" strokeWidth="1.2">
            {waves.map((d, i) => <path key={i} d={d} />)}
          </g>
        ))}
        <defs>
          <linearGradient id="lh-wave" x1="0" x2="1"><stop offset="0" stopColor="#E9D3A6" /><stop offset="1" stopColor="#E58A3D" /></linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 opacity-40"
        style={{ backgroundImage: 'radial-gradient(rgba(250,240,220,.12) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      <canvas ref={canvasRef} className="absolute inset-0 opacity-[0.18]" />
      <div ref={spotRef} className="absolute inset-0 hidden [@media(pointer:fine)]:block"
        style={{ background: 'radial-gradient(460px circle at var(--x,-999px) var(--y,-999px), rgba(229,138,61,.10), transparent 70%)' }} />
    </div>
  );
}
