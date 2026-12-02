import { prefersReducedMotion } from "./dom.ts";

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  opacity: number;
}

/** Píxeles cuadrados de pantalla por copo: cuanto mayor, menos copos. */
const AREA_PER_FLAKE = 22_000;
const MAX_FLAKES = 90;

/**
 * Nieve decorativa y sutil sobre la página. Es un lienzo fijo que no recibe
 * eventos de puntero, así que nunca interfiere con la app. No se activa si el
 * usuario prefiere movimiento reducido y se pausa con la pestaña oculta.
 */
export function mountSnow(): void {
  if (prefersReducedMotion()) return;

  const canvas = document.createElement("canvas");
  canvas.className = "snow-layer";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  const context = canvas.getContext("2d");
  if (!context) return;

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let frame = 0;
  let lastTime = 0;

  const makeFlake = (y: number): Flake => ({
    x: Math.random() * width,
    y,
    radius: 0.8 + Math.random() * 1.8,
    speed: 14 + Math.random() * 26,
    drift: 6 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.18 + Math.random() * 0.35,
  });

  const resize = (): void => {
    const ratio = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const target = Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));
    if (flakes.length > target) flakes = flakes.slice(0, target);
    while (flakes.length < target) flakes.push(makeFlake(Math.random() * height));
  };

  const draw = (time: number): void => {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
    lastTime = time;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#ffffff";
    for (const flake of flakes) {
      flake.phase += delta * 0.8;
      flake.y += flake.speed * delta;
      flake.x += Math.sin(flake.phase) * flake.drift * delta;

      if (flake.y - flake.radius > height) Object.assign(flake, makeFlake(-flake.radius));
      if (flake.x < -flake.radius) flake.x = width + flake.radius;
      else if (flake.x > width + flake.radius) flake.x = -flake.radius;

      context.globalAlpha = flake.opacity;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };

  const start = (): void => {
    if (frame) return;
    lastTime = 0;
    frame = requestAnimationFrame(draw);
  };
  const stop = (): void => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  start();
}
