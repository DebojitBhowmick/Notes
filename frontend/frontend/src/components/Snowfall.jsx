import { useEffect, useRef } from "react";

function createFlake(width, height, randomY = false) {
  const radius = 1.5 + Math.random() * 2.8;
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -radius * 2,
    radius,
    speedY: 24 + radius * 14 + Math.random() * 18,
    driftAmp: 10 + Math.random() * 18,
    driftFreq: 0.4 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.45 + Math.random() * 0.45,
  };
}

function resolveDark(themeQuery) {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === "dark") return true;
  if (explicit === "light") return false;
  return themeQuery.matches;
}

/**
 * Full-viewport non-interactive canvas overlay rendering gentle drifting snow.
 */
export default function Snowfall({ enabled = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const themeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    let isDark = resolveDark(themeQuery);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes = [];
    let rafId = 0;
    let lastTime = performance.now();

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(90, Math.max(35, Math.floor(width / 16)));
      if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(width, height, true));
        }
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    }

    function syncTheme() {
      isDark = resolveDark(themeQuery);
    }

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = now / 1000;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        flake.y += flake.speedY * dt;
        const swayX = Math.sin(elapsed * flake.driftFreq + flake.phase) * flake.driftAmp * dt;
        flake.x += swayX;

        if (flake.x < -flake.radius) flake.x = width + flake.radius;
        if (flake.x > width + flake.radius) flake.x = -flake.radius;
        if (flake.y > height + flake.radius) {
          flakes[i] = createFlake(width, height, false);
          continue;
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        if (!isDark) {
          ctx.strokeStyle = `rgba(110, 130, 150, ${(flake.opacity * 0.25).toFixed(2)})`;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity.toFixed(2)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    resize();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", resize);
    themeQuery.addEventListener("change", syncTheme);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      themeQuery.removeEventListener("change", syncTheme);
    };
  }, [enabled]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} className="snowfall-canvas" aria-hidden="true" />;
}
