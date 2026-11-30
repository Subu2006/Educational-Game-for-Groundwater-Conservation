// client/src/components/PhaserWatershedGame.jsx
// Interactive Phaser 3 2.5D Isometric Surface + Subsurface Aquifer X-Ray Game World
import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { Eye, Layers, Sun, CloudRain, Accessibility, Sparkles, Compass } from 'lucide-react';

const ZONES = [
  { id: 'FARM', label: 'Harit Farms', category: 'AGRICULTURE', xPct: 20, yPct: 38, desc: 'Irrigated croplands & deep farm borewell cluster.' },
  { id: 'RAVINE', label: 'Stream Ravine', category: 'RECHARGE', xPct: 40, yPct: 34, desc: 'Seasonal runoff channel ideal for check dams & percolation.' },
  { id: 'URBAN', label: 'Neer Township', category: 'DOMESTIC', xPct: 58, yPct: 35, desc: 'Concrete rooftops, paved roads & municipal mains.' },
  { id: 'FACTORY', label: 'Udyog Corridor', category: 'INDUSTRIAL', xPct: 76, yPct: 38, desc: 'Industrial processing cluster requiring ZLD effluent control.' },
  { id: 'COAST', label: 'Coast / Wetland', category: 'RECHARGE', xPct: 90, yPct: 40, desc: 'Recharge wetland & coastal saline boundary.' }
];

export default function PhaserWatershedGame({
  state,
  onSelectZone,
  selectedZone,
  onEasterEggFound,
  onFilterCategory
}) {
  const containerRef = useRef(null);
  const gameRef = useRef(null);
  const stateRef = useRef(state);
  const [viewMode, setViewMode] = useState('SPLIT_XRAY'); // 'SURFACE' | 'SPLIT_XRAY' | 'SUBSURFACE'
  const [colorblindMode, setColorblindMode] = useState(false);
  const [easterEggClaimed, setEasterEggClaimed] = useState(false);

  const viewModeRef = useRef(viewMode);
  const colorblindRef = useRef(colorblindMode);
  const selectedZoneRef = useRef(selectedZone);

  stateRef.current = state;
  viewModeRef.current = viewMode;
  colorblindRef.current = colorblindMode;
  selectedZoneRef.current = selectedZone;

  useEffect(() => {
    if (!containerRef.current) return;

    class WatershedScene extends Phaser.Scene {
      constructor() {
        super('WatershedScene');
        this.particles = [];
        this.t = 0;
      }

      create() {
        this.gfx = this.add.graphics();
        this.overlayGfx = this.add.graphics();
        this.labels = [];

        // Initialize animated rain/percolation/flow particles
        for (let i = 0; i < 65; i++) {
          this.particles.push({
            x: Phaser.Math.Between(20, 880),
            y: Phaser.Math.Between(10, 400),
            vx: Phaser.Math.FloatBetween(0.4, 1.2),
            vy: Phaser.Math.FloatBetween(1.4, 3.2),
            kind: i < 28 ? 'RAIN' : i < 46 ? 'PERCOLATE' : 'DARCY'
          });
        }

        // Interactive click zones across the 900x420 logical stage
        const zoneBoxes = [
          { id: 'FARM', x: 110, y: 120, w: 190, h: 120 },
          { id: 'RAVINE', x: 300, y: 120, w: 130, h: 120 },
          { id: 'URBAN', x: 485, y: 120, w: 170, h: 120 },
          { id: 'FACTORY', x: 660, y: 120, w: 145, h: 120 },
          { id: 'COAST', x: 810, y: 120, w: 120, h: 120 }
        ];

        zoneBoxes.forEach((zb) => {
          const hit = this.add.rectangle(zb.x, zb.y, zb.w, zb.h, 0xffffff, 0).setInteractive({ useHandCursor: true });
          hit.on('pointerdown', () => {
            if (onSelectZone) onSelectZone(zb.id);
          });
        });

        // Hidden Ancient Baoli (Stepwell) Discovery Easter Egg!
        const baoliHotspot = this.add.circle(368, 152, 16, 0x2dd4bf, 0.08).setInteractive({ useHandCursor: true });
        baoliHotspot.on('pointerdown', () => {
          setEasterEggClaimed(true);
          if (onEasterEggFound) onEasterEggFound('CARD_BAOLI_DROUGHT');
        });

        this.labelGroup = this.add.group();
        this.textWaterDepth = this.add.text(786, 20, 'PIEZOMETER', { fontFamily: 'monospace', fontSize: '10px', color: '#94a3b8' });
        this.textZoneBanner = this.add.text(18, 14, '', { fontFamily: 'sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#e2e8f0' });
        this.textSubsurface = this.add.text(18, 392, '', { fontFamily: 'monospace', fontSize: '11px', color: '#5eead4' });
      }

      update(time, delta) {
        this.t += delta * 0.001;
        const g = this.gfx;
        const og = this.overlayGfx;
        g.clear();
        og.clear();

        const st = stateRef.current || {};
        const mode = viewModeRef.current;
        const cb = colorblindRef.current;
        const selZone = selectedZoneRef.current;

        const depth = Math.min(48, Math.max(3, st.currentWaterTable || 22));
        const soe = st.stageOfExtraction || 85;
        const tds = st.waterQualityTds || 450;
        const isCoastal = Boolean(st.aquiferParams?.isCoastal);
        const wedgeKm = st.saltwaterWedgeKm || 0;
        const season = st.season || 'MONSOON';
        const enacted = st.enactedPolicies || [];

        const hasDrip = enacted.includes('AGRI_DRIP_IRRIGATION');
        const hasMillets = enacted.includes('AGRI_CROP_DIVERSIFICATION');
        const hasCheckDam = enacted.includes('IND_CHECK_DAMS_WATERSHED');
        const hasRWH = enacted.includes('DOM_ROOFTOP_RWH');
        const hasPavers = enacted.includes('URB_PERMEABLE_PAVERS');
        const hasZLD = enacted.includes('IND_ZERO_LIQUID_DISCHARGE');
        const hasShafts = enacted.includes('IND_INJECTION_WELLS');
        const hasWetland = enacted.includes('ECO_WETLAND_RESTORATION');

        const isMonsoon = season === 'MONSOON';
        const isDrought = season === 'DROUGHT_SHOCK' || season === 'SUMMER';

        const groundY = mode === 'SUBSURFACE' ? 88 : mode === 'SURFACE' ? 320 : 172;
        const maxBottom = 384;
        const waterTableY =
          mode === 'SURFACE'
            ? 340
            : groundY + 18 + ((depth - 2) / 46) * (maxBottom - groundY - 38);

        // 1. SKY ATMOSPHERE
        const skyColor = isMonsoon ? 0x0b162c : isDrought ? 0x1c1411 : 0x0c2340;
        g.fillStyle(skyColor, 1);
        g.fillRect(0, 0, 900, groundY);

        // Sun or Rain Clouds
        if (isMonsoon) {
          g.fillStyle(0x334155, 0.9);
          g.fillRoundedRect(60 + Math.sin(this.t * 0.5) * 14, 24, 130, 32, 16);
          g.fillRoundedRect(380 + Math.cos(this.t * 0.4) * 16, 18, 170, 36, 18);
          g.fillRoundedRect(630 + Math.sin(this.t * 0.3) * 12, 28, 120, 28, 14);
        } else {
          const sunColor = isDrought ? 0xf59e0b : 0x38bdf8;
          g.fillStyle(sunColor, 0.9);
          g.fillCircle(690, 42, 22 + Math.sin(this.t * 2) * 1.5);
          g.lineStyle(2, sunColor, 0.25);
          g.strokeCircle(690, 42, 30);
        }

        // 2. SURFACE 2.5D ISOMETRIC INFRASTRUCTURE
        if (mode !== 'SUBSURFACE') {
          // Rolling terrain ribbon
          g.fillStyle(isDrought ? 0x3f2e1f : 0x14532d, 1);
          g.fillRect(0, groundY - 14, 770, 14);

          // ZONE 1: HARIT FARMS (X: 25..220)
          g.fillStyle(hasMillets ? 0xca8a04 : 0x16a34a, 0.85);
          g.fillRoundedRect(24, groundY - 22, 185, 16, 4);
          for (let row = 0; row < 5; row++) {
            const cx = 42 + row * 34;
            g.lineStyle(3, hasMillets ? 0xfacc15 : 0x4ade80, 1);
            g.lineBetween(cx, groundY - 20, cx - 4, groundY - 36);
            g.lineBetween(cx, groundY - 20, cx + 4, groundY - 34);
            if (hasDrip) {
              g.fillStyle(0x38bdf8, 0.9);
              g.fillCircle(cx, groundY - 19, 2.5);
            }
          }
          // Farm Borewell Motor House
          g.fillStyle(soe > 100 ? 0xe11d48 : 0x0ea5e9, 1);
          g.fillRect(182, groundY - 34, 18, 14);

          // ZONE 2: STREAM RAVINE & CHECK DAM (X: 235..390)
          g.fillStyle(0x0369a1, hasCheckDam ? 0.85 : 0.4);
          g.fillRect(240, groundY - 12, 130, 12);
          if (hasCheckDam) {
            g.fillStyle(0x94a3b8, 1);
            g.fillRect(298, groundY - 28, 18, 28);
            g.fillStyle(0x38bdf8, 0.85);
            g.fillRect(244, groundY - 22, 54, 16);
          }
          // Hidden Stepwell (Baoli) Marker
          g.lineStyle(1.5, easterEggClaimed ? 0x10b981 : 0x2dd4bf, 0.65);
          g.strokeRect(356, groundY - 18, 24, 16);

          // ZONE 3: URBAN TOWNSHIP (X: 400..570)
          const bldgs = [
            { x: 408, w: 36, h: 48, c: 0x1e293b },
            { x: 454, w: 48, h: 66, c: 0x0f172a },
            { x: 512, w: 38, h: 42, c: 0x1e293b }
          ];
          bldgs.forEach((b) => {
            g.fillStyle(b.c, 1);
            g.fillRect(b.x, groundY - b.h, b.w, b.h);
            g.lineStyle(1, 0x334155, 1);
            g.strokeRect(b.x, groundY - b.h, b.w, b.h);
            // Windows
            g.fillStyle(0x38bdf8, 0.75);
            g.fillRect(b.x + 8, groundY - b.h + 10, 6, 7);
            g.fillRect(b.x + b.w - 14, groundY - b.h + 10, 6, 7);
            if (hasRWH) {
              g.lineStyle(2.5, 0x22d3ee, 1);
              g.lineBetween(b.x, groundY - b.h - 2, b.x + b.w, groundY - b.h - 2);
              g.lineBetween(b.x + b.w, groundY - b.h - 2, b.x + b.w, groundY);
            }
          });
          if (hasPavers) {
            g.fillStyle(0x14b8a6, 0.45);
            g.fillRect(402, groundY - 5, 160, 5);
          }

          // ZONE 4: INDUSTRIAL CORRIDOR (X: 590..710)
          g.fillStyle(0x334155, 1);
          g.fillRect(595, groundY - 38, 65, 38);
          g.fillRect(666, groundY - 54, 16, 54);
          g.fillStyle(hasZLD ? 0x10b981 : 0xf43f5e, 0.9);
          g.fillCircle(628, groundY - 20, 8);

          // ZONE 5: WETLAND / COASTLINE (X: 718..770)
          if (isCoastal || hasWetland) {
            g.fillStyle(isCoastal ? 0x0284c7 : 0x10b981, 0.7);
            g.fillRect(718, groundY - 12, 52, 12);
          }
          if (hasShafts) {
            g.lineStyle(3, 0x22d3ee, 1);
            g.lineBetween(710, groundY - 18, 710, groundY);
          }
        }

        // Ground Surface Separator
        g.lineStyle(3, 0x78350f, 1);
        g.lineBetween(0, groundY, 770, groundY);

        // 3. SUBSURFACE X-RAY STRATA & AQUIFER PHYSICS
        if (mode !== 'SURFACE') {
          // Vadose unsaturated zone
          g.fillStyle(0x291c16, 0.95);
          g.fillRect(0, groundY, 770, Math.max(8, waterTableY - groundY));

          // Colorblind-safe geological texture lines
          if (cb) {
            g.lineStyle(1, 0x94a3b8, 0.25);
            for (let x = 10; x < 760; x += 22) {
              g.lineBetween(x, groundY + 6, x + 8, Math.min(waterTableY - 4, groundY + 18));
            }
          }

          // Saturated Unconfined Aquifer Body
          const waterHeight = Math.max(12, maxBottom - waterTableY);
          const waterColor = tds > 850 ? 0xa855f7 : tds > 600 ? 0x0d9488 : 0x0284c7;
          g.fillStyle(waterColor, 0.85);
          g.fillRect(0, waterTableY, 770, waterHeight);

          // Animated Cone of Depression around Farm Borewell (x = 188)
          const coneDepth = soe > 95 ? 24 : soe > 80 ? 12 : 4;
          g.fillStyle(0x291c16, 0.95);
          g.fillTriangle(145, waterTableY, 232, waterTableY, 188, Math.min(maxBottom - 6, waterTableY + coneDepth));

          // Phreatic Water Table Wave Line
          g.lineStyle(3, 0x38bdf8, 1);
          g.beginPath();
          for (let x = 0; x <= 770; x += 15) {
            const distFromPump = Math.abs(x - 188);
            const dip = distFromPump < 45 ? ((45 - distFromPump) / 45) * coneDepth : 0;
            const wave = Math.sin(this.t * 2.5 + x * 0.04) * 2;
            const py = waterTableY + dip + wave;
            if (x === 0) g.moveTo(x, py);
            else g.lineTo(x, py);
          }
          g.strokePath();

          // Industrial Toxic Plume Visualization (near X: 625)
          if (tds > 550 && !hasZLD) {
            const plumeAlpha = Math.min(0.65, (tds - 450) / 1400);
            g.fillStyle(0xf43f5e, plumeAlpha);
            g.fillEllipse(628 + Math.sin(this.t) * 6, Math.min(maxBottom - 20, waterTableY + 34), 115, 42);
          }

          // Coastal Saltwater Wedge (Ghyben-Herzberg) on Right Edge
          if (isCoastal && wedgeKm > 0.1) {
            const wedgeW = Math.min(240, wedgeKm * 55);
            g.fillStyle(0xf59e0b, 0.45);
            g.fillTriangle(770, maxBottom, 770 - wedgeW, maxBottom, 770, waterTableY + 12);
          }

          // Farm Borewell Casing Pipe & Recharge Shaft Pipe
          g.fillStyle(0x64748b, 1);
          g.fillRect(185, groundY, 6, Math.min(maxBottom - groundY - 8, waterTableY - groundY + 42));
          if (hasShafts) {
            g.fillStyle(0x22d3ee, 0.9);
            g.fillRect(708, groundY, 6, waterTableY - groundY + 18);
          }

          // Impermeable Bedrock Aquitard
          g.fillStyle(0x0f172a, 1);
          g.fillRect(0, maxBottom, 770, 36);
          g.lineStyle(2, 0x334155, 1);
          g.lineBetween(0, maxBottom, 770, maxBottom);
        }

        // 4. ANIMATED RAINFALL, PERCOLATION & DARCY PARTICLES
        this.particles.forEach((p) => {
          if (p.kind === 'RAIN') {
            if (isMonsoon || hasRWH) {
              p.y += p.vy * (isMonsoon ? 1.8 : 0.9);
              p.x -= 0.4;
              if (p.y > groundY) {
                p.y = 10;
                p.x = Phaser.Math.Between(30, 750);
              }
              g.lineStyle(1.5, 0x38bdf8, isMonsoon ? 0.65 : 0.25);
              g.lineBetween(p.x, p.y, p.x - 2, p.y + 8);
            }
          } else if (p.kind === 'PERCOLATE' && mode !== 'SURFACE') {
            if (isMonsoon || hasCheckDam || hasRWH || hasPavers) {
              p.y += p.vy * 0.65;
              if (p.y > waterTableY || p.y < groundY) {
                p.y = groundY + 4;
                p.x = hasCheckDam ? Phaser.Math.Between(245, 360) : Phaser.Math.Between(60, 720);
              }
              g.fillStyle(0x22d3ee, 0.85);
              g.fillCircle(p.x, p.y, 2.2);
            }
          } else if (p.kind === 'DARCY' && mode !== 'SURFACE') {
            p.x += p.vx * 0.7;
            if (p.x > 750 || p.y < waterTableY + 8) {
              p.x = 20;
              p.y = Phaser.Math.Between(Math.floor(waterTableY + 12), maxBottom - 10);
            }
            g.fillStyle(0x7dd3fc, 0.6);
            g.fillCircle(p.x, p.y, 2);
          }
        });

        // 5. SELECTED ZONE HIGHLIGHT RING
        if (selZone && mode !== 'SUBSURFACE') {
          const highlightMap = {
            FARM: { x: 20, w: 195 },
            RAVINE: { x: 235, w: 155 },
            URBAN: { x: 400, w: 170 },
            FACTORY: { x: 590, w: 115 },
            COAST: { x: 715, w: 58 }
          };
          const box = highlightMap[selZone];
          if (box) {
            og.lineStyle(2.5, 0x2dd4bf, 0.9);
            og.strokeRoundedRect(box.x, groundY - 72, box.w, 82, 8);
          }
        }

        // 6. OBSERVATION PIEZOMETER COLUMN (X: 785..885)
        g.fillStyle(0x090d16, 1);
        g.fillRoundedRect(782, 16, 102, 386, 8);
        g.lineStyle(1.5, 0x1e293b, 1);
        g.strokeRoundedRect(782, 16, 102, 386, 8);

        const piezoY = 85 + ((depth - 2) / 46) * 270;
        g.fillStyle(0x0284c7, 0.82);
        g.fillRect(792, piezoY, 82, Math.max(8, 384 - piezoY));
        g.fillStyle(0x38bdf8, 1);
        g.fillTriangle(784, piezoY, 792, piezoY - 5, 792, piezoY + 5);

        // Update HUD Text Labels inside Phaser
        this.textZoneBanner.setText(
          `${st.regionName || 'Neer Valley'} • ${depth.toFixed(1)} mbgl • SOE ${soe}% • TDS ${Math.round(tds)} mg/L`
        );
        this.textSubsurface.setText(
          mode === 'SURFACE'
            ? 'Click any terrain zone above (Farms, Ravine, City, Industry, Wetland) to inspect & deploy policies'
            : `SUBSURFACE X-RAY • Sy=${st.aquiferParams?.specificYield || 0.12} • Bedrock @ 45 mbgl${
                isCoastal ? ` • Coastal Wedge ${wedgeKm} km` : ''
              }`
        );
      }
    }

    const config = {
      type: Phaser.CANVAS,
      parent: containerRef.current,
      width: 900,
      height: 420,
      backgroundColor: '#020617',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      scene: WatershedScene
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
      {/* Phaser Canvas Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900/95 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-teal-300 bg-teal-500/10 border border-teal-500/30 px-2.5 py-1 rounded-full">
            <Compass className="w-3.5 h-3.5" /> Phaser 2.5D Watershed Engine
          </span>
          {easterEggClaimed && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> Discovered Ancient Stepwell (Baoli)!
            </span>
          )}
        </div>

        {/* Surface ↔ Split X-Ray ↔ Subsurface Toggle */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {[
            { id: 'SURFACE', label: 'Surface World', icon: Sun },
            { id: 'SPLIT_XRAY', label: 'Split X-Ray', icon: Layers },
            { id: 'SUBSURFACE', label: 'Underground', icon: Eye }
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  viewMode === m.id
                    ? 'bg-teal-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setColorblindMode(!colorblindMode)}
            title="Toggle colorblind-safe geological pattern overlays"
            className={`px-2 py-1 rounded-lg border transition-colors flex items-center gap-1 ${
              colorblindMode
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            <Accessibility className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Patterns</span>
          </button>
        </div>
      </div>

      {/* Live Phaser Canvas Mount */}
      <div
        ref={containerRef}
        className="w-full aspect-[900/420] bg-slate-950"
        aria-label="Interactive 2.5D Watershed and Subsurface Aquifer Simulation Canvas"
      />

      {/* Keyboard-Accessible Terrain Zone Inspector Bar (WCAG AA touch & keyboard friendly) */}
      <div className="px-4 py-2.5 bg-slate-900/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 font-medium mr-1">Inspect Zone:</span>
          {ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => {
                if (onSelectZone) onSelectZone(z.id);
                if (onFilterCategory) onFilterCategory(z.category);
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                selectedZone === z.id
                  ? 'bg-teal-500/20 text-teal-300 border-teal-500/50'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {z.label}
            </button>
          ))}
        </div>
        <div className="text-[11px] text-slate-400 font-mono">
          Tip: Click the hidden stone stepwell in the ravine to unlock a Hydro-Journal Card!
        </div>
      </div>
    </div>
  );
}
