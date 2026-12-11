import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  rotation: number;
  rotSpeed: number;
  isCrystal: boolean;
}

/**
 * Full-screen decorative snowfall overlay using an HTML5 Canvas.
 * Styled with an icy-white core and subtle glacial-blue halo so flakes
 * remain delicate and clearly visible over both dark hero banners and
 * light slate-50 content sections.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animationFrameId = 0;
    let lastTime = performance.now();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const getFlakeCount = (w: number) => {
      if (w < 640) return 32;
      if (w < 1024) return 48;
      return 68;
    };

    const createFlake = (randomY: boolean): Flake => {
      const depth = Math.random(); // 0 = far background, 1 = foreground
      const isCrystal = depth > 0.68 && Math.random() > 0.35;
      const radius = isCrystal
        ? 4.2 + depth * 4.2
        : 1.6 + depth * 3.2;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -20 - Math.random() * 40,
        radius,
        speedY: 18 + depth * 38,
        speedX: (Math.random() - 0.45) * 10,
        swayAmp: 12 + depth * 22,
        swayFreq: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.45 + depth * 0.45,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.8,
        isCrystal,
      };
    };

    let flakes: Flake[] = Array.from({ length: getFlakeCount(width) }, () =>
      createFlake(true)
    );

    const handleResize = () => {
      resize();
      const targetCount = getFlakeCount(width);
      if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(true));
        }
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    };

    window.addEventListener("resize", handleResize, { passive: true });

    const drawCrystal = (f: Flake, drawX: number) => {
      ctx.save();
      ctx.translate(drawX, f.y);
      ctx.rotate(f.rotation);
      ctx.globalAlpha = f.opacity;

      // Subtle glacial blue outline/glow for contrast on white & dark surfaces
      ctx.shadowColor = "rgba(37, 99, 235, 0.38)";
      ctx.shadowBlur = 4;
      ctx.strokeStyle = "rgba(186, 220, 255, 0.92)";
      ctx.lineWidth = Math.max(1, f.radius * 0.16);
      ctx.lineCap = "round";

      const r = f.radius;
      const branchPos = r * 0.56;
      const branchLen = r * 0.32;

      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        // Side barbs
        ctx.moveTo(0, -branchPos);
        ctx.lineTo(-branchLen * 0.7, -branchPos - branchLen * 0.7);
        ctx.moveTo(0, -branchPos);
        ctx.lineTo(branchLen * 0.7, -branchPos - branchLen * 0.7);
        ctx.stroke();
      }

      // Crisp white inner highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.9, r * 0.18), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawSoftFlake = (f: Flake, drawX: number) => {
      ctx.save();
      ctx.globalAlpha = f.opacity;

      const grad = ctx.createRadialGradient(
        drawX,
        f.y,
        0,
        drawX,
        f.y,
        f.radius * 1.4
      );
      grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      grad.addColorStop(0.55, "rgba(219, 234, 254, 0.85)");
      grad.addColorStop(1, "rgba(147, 197, 253, 0)");

      ctx.shadowColor = "rgba(37, 99, 235, 0.28)";
      ctx.shadowBlur = 3;
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.arc(drawX, f.y, f.radius * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        const timeSec = now / 1000;

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y += f.speedY * dt;
          f.x += f.speedX * dt;
          f.rotation += f.rotSpeed * dt;

          const swayOffset = Math.sin(timeSec * f.swayFreq + f.phase) * f.swayAmp;
          const drawX = f.x + swayOffset;

          if (f.y > height + 24) {
            flakes[i] = createFlake(false);
            continue;
          }

          if (f.x < -40) f.x = width + 30;
          else if (f.x > width + 40) f.x = -30;

          if (f.isCrystal) {
            drawCrystal(f, drawX);
          } else {
            drawSoftFlake(f, drawX);
          }
        }
      }

      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 print:hidden"
    />
  );
}

export default Snowfall;
