// client/src/pages/DropByDropPage.jsx
// Native React + 60fps HTML5 Canvas Particle Grid Puzzle ("Drop by Drop: Aquifer Carver")
// Integrated from aquaquest-groundwater-conservation 1.zip into the Main Platform
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  playTone,
  playDropChime,
  playStarChime,
  playVictoryFanfare,
  playAlertTone
} from '../utils/soundFx';
import {
  Droplets,
  Shovel,
  BrickWall,
  CloudRain,
  RotateCcw,
  Volume2,
  VolumeX,
  Star,
  Award,
  Download,
  ExternalLink,
  Layers,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

const GW = 160;
const GH = 96;
const SURFACE_ROW = 22; // Top rows render living sky & village surface

function fillRect(grid, x, y, w, h, val) {
  for (let r = y; r < y + h; r++) {
    for (let c = x; c < x + w; c++) {
      if (r >= SURFACE_ROW && r < GH && c >= 0 && c < GW) {
        grid[r * GW + c] = val;
      }
    }
  }
}

const LEVELS = [
  {
    id: 1,
    name: 'Surya Nagar',
    badge: 'Level 1 • Surya Nagar',
    prompt: 'Drag across brown soil to carve paths around the grey concrete slab into the glowing aquifer!',
    story: "Surya Nagar's dry village wells are brimming again—trees and gardens are blooming above!",
    fact: 'Urban concrete blocks up to 86% of rainfall from reaching soil. Routing roof runoff into permeable recharge pits lifts local water tables rapidly.',
    rainSpouts: [{ x: 38, type: 'clean' }, { x: 46, type: 'clean' }],
    toxicSpouts: [],
    goalDrops: 90,
    stars: [{ x: 44, y: 42 }, { x: 108, y: 58 }, { x: 84, y: 76 }],
    build(grid) {
      fillRect(grid, 18, 48, 66, 6, 2);
      fillRect(grid, 48, 84, 68, 12, 5);
    }
  },
  {
    id: 2,
    name: 'Loha Corridor',
    badge: 'Level 2 • Loha Corridor',
    prompt: 'A factory is leaking RED toxic effluent! Route it through the GREEN Bio-Filter (or seal it with Clay Dam) before reaching the aquifer.',
    story: 'You neutralized the industrial plume! Clean, filtered water is now replenishing the town.',
    fact: 'CGWB guidance stresses that artificial recharge must never inject untreated effluent—filtration and Zero-Liquid-Discharge protect drinking aquifers.',
    rainSpouts: [{ x: 34, type: 'clean' }],
    toxicSpouts: [{ x: 118, type: 'toxic' }],
    goalDrops: 95,
    stars: [{ x: 38, y: 48 }, { x: 102, y: 54 }, { x: 78, y: 74 }],
    build(grid) {
      fillRect(grid, 62, 34, 10, 32, 2);
      fillRect(grid, 90, 56, 26, 8, 4);
      fillRect(grid, 44, 84, 72, 12, 5);
    }
  },
  {
    id: 3,
    name: 'Harit Valley',
    badge: 'Level 3 • Harit Valley',
    prompt: 'Carve a Y-shaped recharge channel to split monsoon water around the central hard-rock ridge and collect all 3 stars!',
    story: 'Both farming wells in Harit Valley are restored—sustainable drip farms can thrive all summer!',
    fact: 'Over-pumping closely spaced farm borewells creates overlapping cones of depression. Check dams and split recharge channels restore basin equity.',
    rainSpouts: [{ x: 78, type: 'clean' }, { x: 82, type: 'clean' }],
    toxicSpouts: [],
    goalDrops: 105,
    stars: [{ x: 42, y: 56 }, { x: 118, y: 56 }, { x: 80, y: 74 }],
    build(grid) {
      fillRect(grid, 60, 44, 40, 12, 2);
      fillRect(grid, 20, 84, 48, 12, 5);
      fillRect(grid, 92, 84, 48, 12, 5);
    }
  },
  {
    id: 4,
    name: 'Neel Coast',
    badge: 'Level 4 • Neel Coast',
    prompt: 'Route BOTH monsoon streams past the coastal rock shelf and neutralize the factory pipe through the Bio-Filter to halt saltwater intrusion!',
    story: "Freshwater hydraulic pressure is restored—Neel Coast's drinking wells are safe from seawater!",
    fact: 'In coastal aquifers, excessive pumping drops freshwater pressure and draws seawater inland (1:40 Ghyben-Herzberg rule). Freshwater recharge barriers push salt back.',
    rainSpouts: [{ x: 30, type: 'clean' }, { x: 72, type: 'clean' }],
    toxicSpouts: [{ x: 132, type: 'toxic' }],
    goalDrops: 110,
    stars: [{ x: 52, y: 46 }, { x: 112, y: 56 }, { x: 64, y: 76 }],
    build(grid) {
      fillRect(grid, 14, 52, 42, 6, 2);
      fillRect(grid, 84, 38, 22, 6, 2);
      fillRect(grid, 102, 60, 26, 8, 4);
      fillRect(grid, 34, 84, 86, 12, 5);
    }
  },
  {
    id: 5,
    name: 'Basin Zero',
    badge: 'Level 5 • Basin Zero Finale',
    prompt: 'Master challenge! Combine soil carving, clay dams, and green bio-filtration to revive the regional watershed!',
    story: 'LEGENDARY GUARDIAN! You transformed Basin Zero into a thriving, resilient oasis!',
    fact: "India's 2025 CGWB assessment reports 448.52 BCM annual recharge vs. 247.22 BCM extraction (60.63% stage), with 730 over-exploited units needing recharge.",
    rainSpouts: [{ x: 28, type: 'clean' }, { x: 80, type: 'clean' }],
    toxicSpouts: [{ x: 130, type: 'toxic' }],
    goalDrops: 120,
    stars: [{ x: 46, y: 44 }, { x: 80, y: 64 }, { x: 122, y: 54 }],
    build(grid) {
      fillRect(grid, 12, 48, 36, 5, 2);
      fillRect(grid, 64, 50, 34, 5, 2);
      fillRect(grid, 108, 60, 28, 8, 4);
      fillRect(grid, 26, 84, 108, 12, 5);
    }
  }
];

export default function DropByDropPage({ onOpenAuth }) {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const canvasRef = useRef(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [tool, setTool] = useState('carve'); // 'carve' | 'clay'
  const [raining, setRaining] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [fillPct, setFillPct] = useState(0);
  const [purityPct, setPurityPct] = useState(100);
  const [currentStars, setCurrentStars] = useState(0);
  const [bestStars, setBestStars] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('aquaquest_drop_stars') || '[0,0,0,0,0]');
      return Array.isArray(saved) && saved.length === 5 ? saved : [0, 0, 0, 0, 0];
    } catch (e) {
      return [0, 0, 0, 0, 0];
    }
  });
  const [victoryInfo, setVictoryInfo] = useState(null);
  const [syncMessage, setSyncMessage] = useState('');
  const [showHintOverlay, setShowHintOverlay] = useState(true);

  const simRef = useRef({
    grid: new Uint8Array(GW * GH),
    particles: [],
    confetti: [],
    stars: [],
    collectedDrops: 0,
    toxicDropsHit: 0,
    won: false,
    tick: 0,
    pointerDown: false,
    lastPointer: null
  });

  const rainingRef = useRef(raining);
  const toolRef = useRef(tool);
  const soundRef = useRef(soundOn);
  const levelIdxRef = useRef(levelIdx);

  useEffect(() => { rainingRef.current = raining; }, [raining]);
  useEffect(() => { toolRef.current = tool; }, [tool]);
  useEffect(() => { soundRef.current = soundOn; }, [soundOn]);
  useEffect(() => { levelIdxRef.current = levelIdx; }, [levelIdx]);

  // Load persisted stars from backend if authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    api.get('/learning/drop-by-drop/progress').then((res) => {
      if (res?.completedLevels) {
        setBestStars((prev) => {
          const merged = [...prev];
          Object.entries(res.completedLevels).forEach(([lvlId, st]) => {
            const idx = Number(lvlId) - 1;
            if (idx >= 0 && idx < 5) {
              merged[idx] = Math.max(merged[idx], Number(st) || 0);
            }
          });
          localStorage.setItem('aquaquest_drop_stars', JSON.stringify(merged));
          return merged;
        });
      }
    }).catch(() => {});
  }, [isAuthenticated]);

  const carveCircle = useCallback((gx, gy, radius, targetVal, force = false) => {
    const grid = simRef.current.grid;
    const r2 = radius * radius;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const x = Math.round(gx + dx);
        const y = Math.round(gy + dy);
        if (x < 1 || x >= GW - 1 || y < SURFACE_ROW || y >= GH - 1) continue;
        const cur = grid[y * GW + x];
        if (!force && (cur === 2 || cur === 4 || cur === 5)) continue;
        grid[y * GW + x] = targetVal;
      }
    }
  }, []);

  const initLevel = useCallback((idx) => {
    const lvl = LEVELS[idx];
    const sim = simRef.current;
    sim.grid.fill(0);
    for (let r = SURFACE_ROW; r < GH; r++) {
      for (let c = 0; c < GW; c++) {
        sim.grid[r * GW + c] = 1;
      }
    }
    [...lvl.rainSpouts, ...lvl.toxicSpouts].forEach((sp) => {
      carveCircle(sp.x, SURFACE_ROW + 4, 6, 0, true);
    });
    lvl.build(sim.grid);

    sim.particles = [];
    sim.confetti = [];
    sim.stars = lvl.stars.map((s) => ({ ...s, collected: false }));
    sim.collectedDrops = 0;
    sim.toxicDropsHit = 0;
    sim.won = false;
    sim.lastPointer = null;

    setLevelIdx(idx);
    setRaining(false);
    setFillPct(0);
    setPurityPct(100);
    setCurrentStars(0);
    setVictoryInfo(null);
    setSyncMessage('');
    setShowHintOverlay(idx === 0);
  }, [carveCircle]);

  useEffect(() => {
    initLevel(0);
  }, [initLevel]);

  const handleVictory = useCallback(async (lvl, starsEarned, dropsSaved, toxicHit) => {
    playVictoryFanfare(soundRef.current);
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });

    const nextBest = [...bestStars];
    if (starsEarned > (nextBest[lvl.id - 1] || 0)) {
      nextBest[lvl.id - 1] = starsEarned;
      setBestStars(nextBest);
      localStorage.setItem('aquaquest_drop_stars', JSON.stringify(nextBest));
    }
    const totalStarsCollected = nextBest.reduce((a, b) => a + b, 0);

    setVictoryInfo({
      levelId: lvl.id,
      name: lvl.name,
      starsEarned,
      story: lvl.story,
      fact: lvl.fact
    });

    if (isAuthenticated) {
      try {
        const res = await api.post('/learning/drop-by-drop/complete', {
          levelId: lvl.id,
          levelName: lvl.name,
          starsEarned,
          dropsSaved,
          toxicPurified: toxicHit,
          totalStarsCollected
        });
        setSyncMessage(res.message || `Synced to profile (+${res.xpEarned} XP)`);
        refreshUser();
      } catch (e) {
        setSyncMessage('Level cleared locally.');
      }
    } else {
      setSyncMessage('Playing Guest mode — sign in to bank XP & unlock Golden Dewdrop badges!');
    }
  }, [bestStars, isAuthenticated, refreshUser]);

  // Keep latest handleVictory ref for animation loop
  const victoryCbRef = useRef(handleVictory);
  useEffect(() => { victoryCbRef.current = handleVictory; }, [handleVictory]);

  // Main 60fps simulation & render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const loop = () => {
      const sim = simRef.current;
      const lvl = LEVELS[levelIdxRef.current];
      sim.tick += 1;

      // Step physics
      if (rainingRef.current && !sim.won && sim.particles.length < 280) {
        if (sim.tick % 2 === 0) {
          for (const sp of lvl.rainSpouts) {
            sim.particles.push({
              x: sp.x + (Math.random() - 0.5) * 4,
              y: 6 + Math.random() * 4,
              vx: (Math.random() - 0.5) * 0.35,
              vy: 0.7,
              type: 'clean'
            });
          }
        }
        if (sim.tick % 5 === 0) {
          for (const sp of lvl.toxicSpouts) {
            sim.particles.push({
              x: sp.x + (Math.random() - 0.5) * 3,
              y: SURFACE_ROW - 1,
              vx: (Math.random() - 0.5) * 0.25,
              vy: 0.55,
              type: 'toxic'
            });
          }
        }
      }

      const nextParticles = [];
      for (const p of sim.particles) {
        p.vy = Math.min(1.8, p.vy + 0.09);
        const nx = p.x + p.vx;
        const ny = p.y + p.vy;
        const cx = Math.floor(nx);
        const cy = Math.floor(ny);

        if (cx < 1 || cx >= GW - 1 || cy >= GH - 1) continue;
        const cell = cy < 0 ? 0 : sim.grid[cy * GW + cx];

        if (cell === 5) {
          if (p.type === 'clean') {
            sim.collectedDrops += 1;
            if (sim.collectedDrops % 4 === 0) playDropChime(soundRef.current);
          } else {
            sim.toxicDropsHit += 1;
            sim.collectedDrops = Math.max(0, sim.collectedDrops - 1);
            if (sim.toxicDropsHit % 4 === 0) playAlertTone(soundRef.current);
          }
          continue;
        }

        if (cell === 4) {
          if (p.type === 'toxic') {
            p.type = 'clean';
            playTone(740, 0.06, 'sine', 0.025, soundRef.current);
          }
          p.x = nx;
          p.y = ny;
          p.vy = Math.min(p.vy, 0.8);
          nextParticles.push(p);
          continue;
        }

        if (cell === 0) {
          p.x = nx;
          p.y = ny;
          p.vx *= 0.96;
        } else {
          const dir = Math.random() < 0.5 ? -1 : 1;
          const tryOffsets = [[dir, 1], [-dir, 1], [dir * 2, 1], [-dir * 2, 1], [dir, 0], [-dir, 0]];
          let moved = false;
          for (const [ox, oy] of tryOffsets) {
            const tx = Math.floor(p.x + ox);
            const ty = Math.floor(p.y + oy);
            if (tx > 0 && tx < GW - 1 && ty >= 0 && ty < GH - 1) {
              const tc = sim.grid[ty * GW + tx];
              if (tc === 0 || tc === 4 || tc === 5) {
                p.x += ox * 0.85;
                p.y += oy * 0.85;
                p.vx = ox * 0.35;
                p.vy = oy * 0.45;
                moved = true;
                break;
              }
            }
          }
          if (!moved) {
            p.vy = 0;
            p.vx = (Math.random() - 0.5) * 0.6;
          }
        }

        if (p.type === 'clean') {
          for (const st of sim.stars) {
            if (!st.collected && Math.hypot(p.x - st.x, p.y - st.y) < 6.5) {
              st.collected = true;
              playStarChime(soundRef.current);
            }
          }
        }
        nextParticles.push(p);
      }
      sim.particles = nextParticles;

      const ratio = Math.min(1, sim.collectedDrops / lvl.goalDrops);
      const pct = Math.min(100, Math.round(ratio * 100));
      if (pct >= 100 && !sim.won) {
        sim.won = true;
        setRaining(false);
        const earned = Math.max(1, sim.stars.filter((s) => s.collected).length);
        setCurrentStars(earned);
        setFillPct(100);
        victoryCbRef.current(lvl, earned, sim.collectedDrops, sim.toxicDropsHit);
      } else if (sim.tick % 6 === 0) {
        setFillPct(pct);
        setPurityPct(Math.max(40, 100 - sim.toxicDropsHit * 3));
        setCurrentStars(sim.stars.filter((s) => s.collected).length);
      }

      // Render Canvas
      const w = canvas.width;
      const h = canvas.height;
      const cw = w / GW;
      const ch = h / GH;
      const surfPx = SURFACE_ROW * ch;

      const sky = ctx.createLinearGradient(0, 0, 0, surfPx);
      sky.addColorStop(0, ratio > 0.5 ? '#0b3a60' : '#182438');
      sky.addColorStop(1, ratio > 0.5 ? '#227c9d' : '#4a3d33');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, surfPx);

      ctx.fillStyle = `rgba(253, 224, 71, ${0.16 + ratio * 0.34})`;
      ctx.beginPath();
      ctx.arc(w * 0.86, surfPx * 0.42, 20 + ratio * 9, 0, Math.PI * 2);
      ctx.fill();

      // Living Grass Strip blooming with groundwater
      const rGrass = Math.round(138 - ratio * 108);
      const gGrass = Math.round(108 + ratio * 82);
      const bGrass = Math.round(68 + ratio * 34);
      ctx.fillStyle = `rgb(${rGrass},${gGrass},${bGrass})`;
      ctx.fillRect(0, surfPx - 7, w, 9);

      // Houses + blooming trees
      [0.12, 0.56, 0.72].forEach((hp, i) => {
        const hx = w * hp;
        ctx.fillStyle = '#334155';
        ctx.fillRect(hx, surfPx - 25, 24, 19);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(hx - 4, surfPx - 25);
        ctx.lineTo(hx + 12, surfPx - 36);
        ctx.lineTo(hx + 28, surfPx - 25);
        ctx.fill();
        ctx.fillStyle = ratio > 0.35 ? '#fde047' : '#64748b';
        ctx.fillRect(hx + 5, surfPx - 19, 5, 5);
        ctx.fillRect(hx + 14, surfPx - 19, 5, 5);

        const tx = hx + 33;
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(tx, surfPx - 19, 4, 13);
        if (ratio > 0.15) {
          ctx.fillStyle = i % 2 === 0 ? '#10b981' : '#22c55e';
          ctx.beginPath();
          ctx.arc(tx + 2, surfPx - 23, 5 + ratio * 7, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      lvl.rainSpouts.forEach((sp) => {
        const cx = sp.x * cw;
        ctx.fillStyle = rainingRef.current ? 'rgba(186, 230, 253, 0.92)' : 'rgba(148, 163, 184, 0.65)';
        ctx.beginPath();
        ctx.arc(cx - 12, 22, 12, 0, Math.PI * 2);
        ctx.arc(cx, 17, 16, 0, Math.PI * 2);
        ctx.arc(cx + 12, 22, 12, 0, Math.PI * 2);
        ctx.fill();
      });

      lvl.toxicSpouts.forEach((sp) => {
        const fx = sp.x * cw;
        ctx.fillStyle = '#475569';
        ctx.fillRect(fx - 13, surfPx - 28, 26, 24);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(fx - 4, surfPx - 10, 8, 12);
      });

      ctx.fillStyle = '#091521';
      ctx.fillRect(0, surfPx, w, h - surfPx);

      for (let r = SURFACE_ROW; r < GH; r++) {
        for (let c = 0; c < GW; c++) {
          const v = sim.grid[r * GW + c];
          if (v === 0) continue;
          if (v === 1) ctx.fillStyle = r < 42 ? '#7c4d2b' : r < 66 ? '#633c22' : '#4a2c1a';
          else if (v === 2) ctx.fillStyle = '#475569';
          else if (v === 3) ctx.fillStyle = '#d97706';
          else if (v === 4) ctx.fillStyle = '#10b981';
          else if (v === 5) ctx.fillStyle = 'rgba(14, 116, 144, 0.35)';
          ctx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
        }
      }

      const aqTopPx = (84 + (1 - ratio) * 11) * ch;
      ctx.fillStyle = 'rgba(45, 212, 191, 0.62)';
      for (let c = 0; c < GW; c++) {
        if (sim.grid[86 * GW + c] === 5) {
          const wave = Math.sin(c * 0.25 + sim.tick * 0.12) * 2;
          ctx.fillRect(c * cw, aqTopPx + wave, Math.ceil(cw), h - aqTopPx);
        }
      }

      for (const st of sim.stars) {
        if (st.collected) continue;
        const sx = st.x * cw;
        const sy = st.y * ch + Math.sin(sim.tick * 0.08 + st.x) * 2.5;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 15px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', sx, sy);
      }

      for (const p of sim.particles) {
        ctx.fillStyle = p.type === 'clean' ? '#38bdf8' : '#fb7185';
        ctx.beginPath();
        ctx.arc(p.x * cw, p.y * ch, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (lvl.id === 2 || lvl.id === 4 || lvl.id === 5) {
        ctx.fillStyle = 'rgba(236, 253, 245, 0.92)';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        const fx = lvl.id === 2 ? 103 * cw : lvl.id === 4 ? 115 * cw : 122 * cw;
        const fy = lvl.id === 2 ? 60 * ch : 64 * ch;
        ctx.fillText('BIO-FILTER', fx, fy);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const applyToolAt = (clientX, clientY) => {
    if (simRef.current.won) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const gx = ((clientX - rect.left) / rect.width) * GW;
    const gy = ((clientY - rect.top) / rect.height) * GH;
    if (gy < SURFACE_ROW) return;

    setShowHintOverlay(false);
    const val = toolRef.current === 'carve' ? 0 : 3;
    const radius = toolRef.current === 'carve' ? 5 : 4;
    const last = simRef.current.lastPointer;

    if (last) {
      const steps = Math.max(1, Math.ceil(Math.hypot(gx - last.x, gy - last.y) / 2));
      for (let i = 0; i <= steps; i++) {
        const ix = last.x + ((gx - last.x) * i) / steps;
        const iy = last.y + ((gy - last.y) * i) / steps;
        carveCircle(ix, iy, radius, val);
      }
    } else {
      carveCircle(gx, gy, radius, val);
    }
    simRef.current.lastPointer = { x: gx, y: gy };
    if (simRef.current.tick % 4 === 0) {
      playTone(toolRef.current === 'carve' ? 190 : 280, 0.04, 'triangle', 0.025, soundRef.current);
    }
  };

  const activeLevel = LEVELS[levelIdx];
  const totalBestStars = bestStars.reduce((a, b) => a + b, 0);
  const svgCertUrl = `/api/v1/export/certificates/${encodeURIComponent(user?.fullName || 'Aquifer Guardian')}.svg?stars=${totalBestStars}&score=${Math.min(100, 60 + totalBestStars * 2)}&rank=${encodeURIComponent(totalBestStars >= 12 ? 'Zero Runoff Master' : 'Aquifer Carver')}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Integrated Physics Arcade • Soil Carver & Bio-Filter Mode
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <Droplets className="w-8 h-8 text-cyan-400" />
            Drop by Drop: Aquifer Carver
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Carve recharge tunnels through subsurface soil, build clay diversion dams, and filter toxic factory effluent through living Bio-Filters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span className="text-slate-300">Dewdrop Stars:</span>
            <strong className="text-amber-300 font-mono text-sm">{totalBestStars} / 15</strong>
          </div>

          <button
            onClick={() => setSoundOn((prev) => !prev)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-1.5"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-teal-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            <span>Audio {soundOn ? 'ON' : 'OFF'}</span>
          </button>

          <a
            href="/standalone/drop_by_drop_aquifer_game.html"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Offline HTML5 Build
          </a>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-between text-xs text-teal-300">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-400" />
            Sign in to sync your Golden Dewdrop Stars to the backend database and unlock the Zero Runoff Master badge!
          </span>
          <button onClick={onOpenAuth} className="px-3 py-1 rounded-lg bg-teal-500 text-slate-950 font-bold">
            Sign In
          </button>
        </div>
      )}

      {/* Level Selector Strip */}
      <div className="flex flex-wrap gap-2">
        {LEVELS.map((lvl, idx) => {
          const st = bestStars[idx] || 0;
          const active = idx === levelIdx;
          return (
            <button
              key={lvl.id}
              onClick={() => {
                playTone(500, 0.07, 'sine', 0.04, soundOn);
                initLevel(idx);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                active
                  ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 border-teal-400 shadow-lg shadow-teal-500/20'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-cyan-500/40'
              }`}
            >
              <span>L{lvl.id}: {lvl.name}</span>
              {st > 0 && (
                <span className={active ? 'text-slate-900' : 'text-amber-400'}>
                  {'★'.repeat(st)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Mission Brief + Live Fill HUD */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">{activeLevel.badge}</span>
          <h2 className="text-sm sm:text-base font-bold text-white">{activeLevel.prompt}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs flex-shrink-0">
          <div className="w-44 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
            <div className="flex justify-between font-bold mb-1">
              <span className="text-slate-400">Aquifer Fill</span>
              <span className="text-teal-300 font-mono">{fillPct}%</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 transition-all duration-150"
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">Water Purity</span>
            <strong className={`font-mono text-sm ${purityPct >= 85 ? 'text-emerald-400' : 'text-amber-400'}`}>
              {purityPct}%
            </strong>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-400 text-base tracking-widest">
            {'★'.repeat(currentStars) + '☆'.repeat(3 - currentStars)}
          </div>
        </div>
      </div>

      {/* Main Tactile Canvas Arena */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          onPointerDown={(e) => {
            simRef.current.pointerDown = true;
            simRef.current.lastPointer = null;
            e.currentTarget.setPointerCapture(e.pointerId);
            applyToolAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (simRef.current.pointerDown) {
              applyToolAt(e.clientX, e.clientY);
            }
          }}
          onPointerUp={() => {
            simRef.current.pointerDown = false;
            simRef.current.lastPointer = null;
          }}
          onPointerCancel={() => {
            simRef.current.pointerDown = false;
            simRef.current.lastPointer = null;
          }}
          className="w-full h-auto block cursor-crosshair touch-none select-none"
        />

        {showHintOverlay && (
          <div className="pointer-events-none absolute top-16 left-6 bg-slate-950/85 border border-cyan-500/40 px-4 py-2 rounded-xl text-xs text-cyan-200 shadow-lg">
            1. Drag with mouse/touch to carve a tunnel from clouds to the aquifer • 2. Click <strong>Pour Monsoon</strong>!
          </div>
        )}

        {/* Controls Bar Overlaid / Docked */}
        <div className="p-4 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTool('carve')}
              className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
                tool === 'carve'
                  ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-lg shadow-teal-500/20'
                  : 'bg-slate-950 text-teal-300 border-teal-500/30 hover:bg-slate-800'
              }`}
            >
              <Shovel className="w-4 h-4" /> Carve Soil Tunnel
            </button>

            <button
              type="button"
              onClick={() => setTool('clay')}
              className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
                tool === 'clay'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20'
                  : 'bg-slate-950 text-amber-300 border-amber-500/30 hover:bg-slate-800'
              }`}
            >
              <BrickWall className="w-4 h-4" /> Build Clay Dam
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRaining((prev) => {
                  const next = !prev;
                  playTone(next ? 587 : 392, 0.12, 'sine', 0.05, soundOn);
                  return next;
                });
                setShowHintOverlay(false);
              }}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-lg transition-all ${
                raining
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 hover:scale-105'
              }`}
            >
              <CloudRain className="w-4 h-4" />
              <span>{raining ? 'Pause Monsoon' : 'Pour Monsoon'}</span>
            </button>

            <button
              type="button"
              onClick={() => initLevel(levelIdx)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Soil
            </button>
          </div>
        </div>
      </div>

      {/* Legend & Stewardship Certificate */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-teal-400" /> Subsurface Physics Legend
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
              <span className="w-4 h-4 rounded bg-[#7c4d2b] flex-shrink-0" />
              <span className="text-slate-300"><strong>Carvable Loam Soil:</strong> Clear channels for percolation.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
              <span className="w-4 h-4 rounded bg-slate-600 flex-shrink-0" />
              <span className="text-slate-300"><strong>Concrete / Basalt:</strong> Impervious barrier.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
              <span className="w-4 h-4 rounded bg-amber-600 flex-shrink-0" />
              <span className="text-slate-300"><strong>Clay Dam:</strong> Diverts streams or seals toxic leaks.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
              <span className="w-4 h-4 rounded bg-emerald-500 flex-shrink-0" />
              <span className="text-slate-300"><strong>Bio-Filter:</strong> Purifies red toxic plumes to blue!</span>
            </div>
          </div>
          <div className="pt-2 flex items-center justify-between border-t border-slate-800">
            <span className="text-slate-400">Want strategic policy management next?</span>
            <Link to="/simulator" className="text-teal-400 font-bold hover:underline">
              Open 2.5D Watershed Simulator &rarr;
            </Link>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" /> Server-Rendered SVG Certificate
            </h3>
            <span className="text-[10px] font-mono bg-teal-500/15 text-teal-300 px-2 py-0.5 rounded">Unit VI SVG API</span>
          </div>
          <p className="text-slate-400">
            Your Drop-by-Drop Dewdrop Stars automatically update your downloadable SVG Stewardship Certificate served from Express (`/api/v1/export/certificates`).
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={svgCertUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Live SVG Certificate
            </a>
            <a
              href={svgCertUrl}
              download={`aquifer-certificate-${totalBestStars}stars.svg`}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" /> Download .SVG
            </a>
          </div>
        </div>
      </div>

      {/* Level Victory Modal */}
      {victoryInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-teal-500/40 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="text-center space-y-1">
              <div className="text-3xl text-amber-400 tracking-widest">
                {'★'.repeat(victoryInfo.starsEarned) + '☆'.repeat(3 - victoryInfo.starsEarned)}
              </div>
              <h3 className="text-xl font-extrabold text-white">{victoryInfo.name} Aquifer Revived!</h3>
              <p className="text-xs text-teal-300">{victoryInfo.story}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed">
              <strong className="text-cyan-300 block mb-1">Hydrogeology Insight:</strong>
              {victoryInfo.fact}
            </div>

            {syncMessage && (
              <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{syncMessage}</span>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => initLevel(levelIdx)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white"
              >
                Replay Level
              </button>
              <button
                type="button"
                onClick={() => initLevel(levelIdx < LEVELS.length - 1 ? levelIdx + 1 : 0)}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950"
              >
                {levelIdx < LEVELS.length - 1 ? `Next: Level ${levelIdx + 2}` : 'Play Again from Level 1'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
