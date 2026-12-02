import React, { useEffect, useRef } from 'react';
import { WebGLBlackHole } from './WebGLBlackHole';
import { BLACK_HOLE_SOURCE, getBlackHoleScene } from './blackHoleScene';

function createParticles(count, seed) {
  let value = seed;
  const random = () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
  return Array.from({ length: count }, () => ({
    angle: random() * Math.PI * 2,
    radius: .21 + random() * .44,
    speed: .34 + random() * .42,
    size: .45 + random() * 1.45,
    opacity: .18 + random() * .52,
    phase: random() * Math.PI * 2
  }));
}

const diskParticles = createParticles(320, 0x4d5054);
const stars = createParticles(150, 0x4e4558).map((star, index) => ({
  ...star, x: ((index * 0.61803398875) % 1), y: ((index * 0.38196601125) % 1)
}));

export function BlackHoleBackdrop({ cinematic = false, motionEnabled = true }) {
  const sceneRef = useRef(null);
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    let scale = 1;
    let last = 0;
    const resize = () => {
      width = window.innerWidth; height = window.innerHeight;
      scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const composition = getBlackHoleScene(width, height, cinematic);
      const imageHeight = height * composition.scale;
      const imageWidth = imageHeight * BLACK_HOLE_SOURCE.aspect;
      const style = sceneRef.current.style;
      style.setProperty('--sky-width', `${imageWidth}px`);
      style.setProperty('--sky-height', `${imageHeight}px`);
      style.setProperty('--sky-left', `${composition.centerX - imageWidth * BLACK_HOLE_SOURCE.x}px`);
      style.setProperty('--sky-top', `${composition.centerY - imageHeight * BLACK_HOLE_SOURCE.y}px`);
      draw(0);
    };
    const draw = seconds => {
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = 'screen';
      const { centerX, centerY, scale: sceneScale } = getBlackHoleScene(width, height, cinematic);
      const unit = height * sceneScale;
      stars.forEach(star => {
        const twinkle = .55 + .45 * Math.sin(seconds * (1 + star.speed * 3) + star.phase);
        const x = (star.x * width + seconds * star.speed * 3) % width;
        const y = star.y * height;
        if (Math.hypot(x - centerX, y - centerY) < unit * .155) return;
        context.beginPath(); context.arc(x, y, star.size * .65, 0, Math.PI * 2);
        context.fillStyle = `rgba(185,196,255,${star.opacity * twinkle * .55})`;
        context.fill();
      });
      context.save(); context.translate(centerX, centerY); context.rotate(-.23);
      diskParticles.forEach((particle, index) => {
        const speed = particle.speed / Math.pow(particle.radius * 4, 1.5);
        const angle = particle.angle + seconds * speed;
        const radius = unit * particle.radius;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * .19;
        if (Math.hypot(x, y) < unit * .15) return;
        const bright = .55 + .45 * Math.cos(angle);
        const alpha = particle.opacity * bright * (.68 + .3 * Math.sin(seconds * 2 + particle.phase));
        context.beginPath(); context.ellipse(0, 0, radius, radius * .19, 0, angle - .015 - particle.size * .009, angle);
        context.lineWidth = particle.size * .8;
        context.strokeStyle = index % 6 === 0 ? `rgba(185,176,255,${alpha})` : `rgba(255,214,168,${alpha})`;
        context.stroke();
      });
      context.restore(); context.globalCompositeOperation = 'source-over';
    };
    const animate = now => {
      if (!document.hidden && now - last > 24) { draw(motionEnabled ? now / 1000 : 0); last = now; }
      if (motionEnabled) frame = requestAnimationFrame(animate);
    };
    resize();
    if (motionEnabled) frame = requestAnimationFrame(animate);
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); };
  }, [cinematic, motionEnabled]);
  return <div ref={sceneRef} className="cosmos" aria-hidden="true"><div className="cosmos-image"/><WebGLBlackHole cinematic={cinematic} motionEnabled={motionEnabled}/><div className="cosmos-vignette"/><canvas ref={canvasRef} className="cosmos-particles"/></div>;
}
