"use client";

import { useEffect, useRef } from "react";

type InkParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  hue: number;
};

export function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (coarsePointer.matches || reducedMotion.matches) return;

    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    let frame = 0;
    let hue = 205;
    let lastX = window.innerWidth / 2;
    let lastY = window.innerHeight / 2;
    const particles: InkParticle[] = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const addInk = (x: number, y: number) => {
      const dx = x - lastX;
      const dy = y - lastY;
      hue = (hue + 2.4) % 360;

      for (let index = 0; index < 4; index += 1) {
        particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 10,
          vx: dx * 0.025 + (Math.random() - 0.5) * 0.8,
          vy: dy * 0.025 + (Math.random() - 0.5) * 0.8,
          radius: 14 + Math.random() * 21,
          life: 1,
          hue: hue + index * 13,
        });
      }

      if (particles.length > 140) particles.splice(0, particles.length - 140);
      lastX = x;
      lastY = y;
    };

    const render = () => {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      context.save();
      context.globalCompositeOperation = "screen";
      context.filter = "blur(9px) saturate(130%)";

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vx *= 0.985;
        particle.vy *= 0.985;
        particle.radius += 0.32;
        particle.life -= 0.018;

        if (particle.life <= 0) {
          particles.splice(index, 1);
          continue;
        }

        const gradient = context.createRadialGradient(
          particle.x,
          particle.y,
          0,
          particle.x,
          particle.y,
          particle.radius,
        );
        gradient.addColorStop(0, `hsla(${particle.hue}, 92%, 60%, ${particle.life * 0.3})`);
        gradient.addColorStop(0.52, `hsla(${particle.hue + 28}, 88%, 62%, ${particle.life * 0.15})`);
        gradient.addColorStop(1, `hsla(${particle.hue + 48}, 90%, 62%, 0)`);
        context.fillStyle = gradient;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();
      }

      context.restore();
      frame = window.requestAnimationFrame(render);
    };

    const handlePointer = (event: PointerEvent) => addInk(event.clientX, event.clientY);
    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", handlePointer, { passive: true });
    frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointer);
    };
  }, []);

  return (
    <div className="background-layer" aria-hidden="true">
      <div className="gradient-blob blob-blue" />
      <div className="gradient-blob blob-violet" />
      <div className="gradient-blob blob-pink" />
      <div className="gradient-blob blob-orange" />
      <div className="bottom-glow" />
      <canvas ref={canvasRef} className="ink-canvas" />
      <div className="background-noise" />
    </div>
  );
}
