// client/src/pages/AquaSanctumPage.jsx
// PRANA: Living Oasis — Real-Time 60fps Living Valley, Harmonic Soundscape & Aquifer Rescue Game
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { VALLEY_LANDMARKS, STORY_WAVES, VILLAGER_STORIES } from '../data/sanctumConfig';
import { sanctumAudio } from '../utils/sanctumAudio';
import {
  Sparkles,
  Play,
  Infinity as InfinityIcon,
  Volume2,
  VolumeX,
  Pause,
  RotateCcw,
  CloudRain,
  Droplets,
  Download,
  HeartHandshake,
  Trophy,
  Zap,
  CheckCircle2,
  ArrowUpCircle,
  Compass
} from 'lucide-react';

const W = 960;
const H = 540;
const SURFACE_Y = 342;

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgb(${r},${g},${b})`;
}

export default function AquaSanctumPage({ onOpenAuth }) {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const canvasRef = useRef(null);

  // High-level UI / Modal states
  const [phase, setPhase] = useState('TITLE'); // 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEPLETED'
  const [mode, setMode] = useState('CAMPAIGN'); // 'CAMPAIGN' | 'ZEN'
  const [soundOn, setSoundOn] = useState(true);
  const [hud, setHud] = useState({
    aquiferHealth: 44,
    energy: 85,
    varshaCharge: 25,
    varshaActiveSec: 0,
    score: 0,
    combo: 0,
    peakCombo: 1,
    wave: 1,
    waveProgress: 0,
    litersSaved: 18500,
    leaksFixed: 0,
    levels: { johad: 0, baoli: 0, rooftop: 0, drip: 0, biofilter: 0 }
  });
  const [storyFeed, setStoryFeed] = useState('"Welcome to Neer Valley. Tap a rain cloud or fix a pulsing leak to stir life underground!"');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState(null);
  const [posterUrl, setPosterUrl] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [pledgeSubmitted, setPledgeSubmitted] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Mutable 60fps simulation engine state stored cleanly in ref
  const simRef = useRef({
    tick: 0,
    aquiferHealth: 44,
    energy: 85,
    varshaCharge: 25,
    varshaTimer: 0,
    score: 0,
    combo: 0,
    comboDecayTimer: 0,
    peakCombo: 1,
    waveIdx: 0,
    waveElapsed: 0,
    litersSaved: 18500,
    leaksFixed: 0,
    levels: { johad: 0, baoli: 0, rooftop: 0, drip: 0, biofilter: 0 },
    clouds: [],
    anomalies: [],
    skyOrbs: [],
    runoffStreams: [],
    rainDrops: [],
    particles: [],
    floatTexts: [],
    veins: [],
    herons: [],
    fireflies: [],
    anomalyCooldown: 1.5,
    orbCooldown: 3.5,
    hoverLandmarkId: null
  });

  const phaseRef = useRef(phase);
  const modeRef = useRef(mode);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { modeRef.current = mode; }, [mode]);

  const loadLeaderboard = useCallback(() => {
    api.get('/learning/sanctuary/leaderboard').then((res) => {
      if (Array.isArray(res?.leaderboard)) {
        setLeaderboard(res.leaderboard);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    loadLeaderboard();
    return () => {
      sanctumAudio.stopAmbient();
    };
  }, [loadLeaderboard]);

  const seedInitialWorld = useCallback(() => {
    const sim = simRef.current;
    sim.tick = 0;
    sim.aquiferHealth = 44;
    sim.energy = 90;
    sim.varshaCharge = 30;
    sim.varshaTimer = 0;
    sim.score = 0;
    sim.combo = 0;
    sim.comboDecayTimer = 0;
    sim.peakCombo = 1;
    sim.waveIdx = 0;
    sim.waveElapsed = 0;
    sim.litersSaved = 24000;
    sim.leaksFixed = 0;
    sim.levels = { johad: 0, baoli: 0, rooftop: 0, drip: 0, biofilter: 0 };
    sim.anomalies = [
      { id: 1, kind: 'LEAK', x: 505, y: 312, age: 0, maxAge: 14, label: 'Tap Leak' }
    ];
    sim.skyOrbs = [];
    sim.runoffStreams = [];
    sim.rainDrops = [];
    sim.particles = [];
    sim.floatTexts = [];
    sim.veins = [];
    sim.anomalyCooldown = 2.6;
    sim.orbCooldown = 3.2;

    sim.clouds = [
      { id: 'c1', x: 180, y: 66, scale: 1.05, vx: 12, burstTimer: 0 },
      { id: 'c2', x: 480, y: 54, scale: 1.2, vx: 9, burstTimer: 0 },
      { id: 'c3', x: 770, y: 74, scale: 0.95, vx: 14, burstTimer: 0 }
    ];

    sim.herons = [
      { x: 140, y: 120, speed: 34, phase: 0 },
      { x: 520, y: 98, speed: 28, phase: 1.9 },
      { x: 820, y: 136, speed: 31, phase: 3.7 }
    ];

    sim.fireflies = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 41 + 30) % W,
      y: 230 + ((i * 29) % 105),
      phase: i * 0.7,
      speed: 8 + (i % 5) * 3
    }));

    setPosterUrl('');
    setPledgeSubmitted(false);
    setSaveMessage('');
    setStoryFeed(STORY_WAVES[0].villagerOpening);
  }, []);

  useEffect(() => {
    seedInitialWorld();
  }, [seedInitialWorld]);

  const pushParticles = (x, y, color, count = 14) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 25 + Math.random() * 75;
      sim.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        color,
        life: 0.55 + Math.random() * 0.35
      });
    }
  };

  const pushFloatText = (x, y, text, color = '#5eead4') => {
    simRef.current.floatTexts.push({ x, y, text, color, life: 1.4 });
  };

  const pushVein = (startX, startY, color = '#38bdf8') => {
    simRef.current.veins.push({ x: startX, y: startY, targetY: 420, progress: 0, color });
  };

  const startGame = (chosenMode) => {
    setMode(chosenMode);
    seedInitialWorld();
    sanctumAudio.setEnabled(soundOn);
    if (soundOn) sanctumAudio.startAmbient();
    sanctumAudio.playBuildChime();
    setPhase('PLAYING');
  };

  const finalizeRun = useCallback(async (didAwaken) => {
    const sim = simRef.current;
    sanctumAudio.updateMood(didAwaken ? 100 : sim.aquiferHealth, 0.05);
    if (didAwaken) {
      sanctumAudio.playSanctuaryCrescendo();
      confetti({ particleCount: 150, spread: 95, origin: { y: 0.55 } });
    } else {
      sanctumAudio.playAlertPulse();
    }

    if (canvasRef.current) {
      try {
        setPosterUrl(canvasRef.current.toDataURL('image/png'));
      } catch (e) {
        // ignore canvas export errors
      }
    }

    setPhase(didAwaken ? 'VICTORY' : 'DEPLETED');

    const totalScore = Math.round(sim.score + (didAwaken ? 1500 : 0) + sim.aquiferHealth * 15);
    if (isAuthenticated) {
      try {
        const res = await api.post('/learning/sanctuary/complete', {
          mode: modeRef.current,
          score: totalScore,
          wavesCleared: Math.min(5, sim.waveIdx + 1),
          aquiferHealth: Math.round(sim.aquiferHealth),
          peakCombo: sim.peakCombo,
          litersEquivalent: sim.litersSaved,
          sanctuaryAwakened: didAwaken
        });
        setSaveMessage(res.message || 'Saved to Oasis Architects Hall of Fame!');
        refreshUser();
        loadLeaderboard();
      } catch (e) {
        setSaveMessage('Completed offline — could not reach leaderboard.');
      }
    } else {
      setSaveMessage('Sign in to bank XP, unlock the Living Oasis Architect badge & join the Hall of Fame!');
    }
  }, [isAuthenticated, loadLeaderboard, refreshUser]);

  const triggerVarshaBlessing = useCallback(() => {
    const sim = simRef.current;
    if (phaseRef.current !== 'PLAYING' || sim.varshaCharge < 100 || sim.varshaTimer > 0) return;

    sim.varshaCharge = 0;
    sim.varshaTimer = 7.0;
    sim.score += 350;
    sanctumAudio.playVarshaBlessing();

    // Auto-resolve all active leaks gracefully
    sim.anomalies.forEach((a) => {
      pushParticles(a.x, a.y, '#fde047', 16);
      pushVein(a.x, SURFACE_Y, '#fde047');
      sim.leaksFixed += 1;
      sim.litersSaved += 18000;
    });
    sim.anomalies = [];
    setStoryFeed('VARSHA BLESSING UNLEASHED! Golden monsoon light sweeps across every terrace and stepwell!');
    pushFloatText(W / 2, 175, 'VARSHA BLESSING • GOLDEN MONSOON!', '#fde047');
  }, []);

  const buildOrUpgradeLandmark = useCallback((lmId) => {
    if (phaseRef.current !== 'PLAYING') return;
    const sim = simRef.current;
    const lm = VALLEY_LANDMARKS.find((item) => item.id === lmId);
    if (!lm) return;
    const curLv = sim.levels[lmId] || 0;
    if (curLv >= 3) {
      setStoryFeed(`${lm.name} is already at Eternal Oasis Lv.3! Focus on leaks or other hotspots.`);
      return;
    }

    const reqCost = curLv === 0 ? lm.cost : lm.upgradeCost + curLv * 10;
    if (sim.energy < reqCost) {
      setStoryFeed(`Need ${reqCost} Dew Energy for ${lm.shortLabel} — tap rain clouds or fix pulsing leaks!`);
      sanctumAudio.playAlertPulse();
      return;
    }

    sim.energy -= reqCost;
    sim.levels[lmId] = curLv + 1;
    sim.aquiferHealth = Math.min(100, sim.aquiferHealth + 5.5);
    sim.varshaCharge = Math.min(100, sim.varshaCharge + 14);
    sim.score += 180 + curLv * 90;
    sim.litersSaved += lm.litersPerLevel;

    sanctumAudio.playBuildChime();
    pushParticles(lm.x, lm.y, lm.color, 22);
    pushVein(lm.x, SURFACE_Y, lm.color);
    pushFloatText(lm.x, lm.y - 32, `${lm.shortLabel} Lv.${curLv + 1}!`, lm.color);

    const stories = VILLAGER_STORIES.UPGRADED;
    setStoryFeed(`${lm.name} upgraded to Lv.${curLv + 1}: ${stories[Math.floor(Math.random() * stories.length)]}`);
  }, []);

  // Keyboard shortcuts (Space = Varsha Blessing, P = Pause, M = Mute, 1-5 = Quick Build Landmark)
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        triggerVarshaBlessing();
      } else if (e.key === 'm' || e.key === 'M') {
        setSoundOn((prev) => {
          sanctumAudio.setEnabled(!prev);
          return !prev;
        });
      } else if (e.key === 'p' || e.key === 'P') {
        setPhase((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
      } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const lm = VALLEY_LANDMARKS[idx];
        if (lm) buildOrUpgradeLandmark(lm.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [buildOrUpgradeLandmark, triggerVarshaBlessing]);

  // Canvas Interaction (tap anomalies, burst clouds, catch sky orbs, tap flood streaks, build landmarks)
  const handleCanvasPointer = useCallback((clientX, clientY, isMoveOnly = false) => {
    if (phaseRef.current !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    const py = ((clientY - rect.top) / rect.height) * H;
    const sim = simRef.current;

    if (isMoveOnly) {
      const hovered = VALLEY_LANDMARKS.find((lm) => Math.hypot(px - lm.x, py - lm.y) < 42);
      sim.hoverLandmarkId = hovered?.id || null;
      return;
    }

    // 1. Check active anomalies (leaks / industrial plumes / overpumps)
    for (let i = sim.anomalies.length - 1; i >= 0; i--) {
      const a = sim.anomalies[i];
      if (Math.hypot(px - a.x, py - a.y) < 44) {
        sim.anomalies.splice(i, 1);
        sim.combo += 1;
        sim.comboDecayTimer = 5.5;
        sim.peakCombo = Math.max(sim.peakCombo, sim.combo);
        const mult = Math.min(5, 1 + Math.floor(sim.combo / 2));

        sim.energy += 14 + mult * 3;
        sim.aquiferHealth = Math.min(100, sim.aquiferHealth + 2.8);
        sim.varshaCharge = Math.min(100, sim.varshaCharge + 10);
        sim.score += 95 * mult;
        sim.leaksFixed += 1;
        const deltaL = a.kind === 'PLUME' ? 42000 : a.kind === 'OVERPUMP' ? 28000 : 10950;
        sim.litersSaved += deltaL;

        sanctumAudio.playComboChime(sim.combo);
        pushParticles(a.x, a.y, a.kind === 'PLUME' ? '#34d399' : '#38bdf8', 18);
        pushVein(a.x, SURFACE_Y, '#2dd4bf');
        pushFloatText(a.x, a.y - 24, `+${(95 * mult)} pts • x${sim.combo} Streak!`, '#fde047');

        const bucket = a.kind === 'PLUME' ? VILLAGER_STORIES.PLUME_CLEANED : VILLAGER_STORIES.LEAK_FIXED;
        setStoryFeed(bucket[Math.floor(Math.random() * bucket.length)]);
        return;
      }
    }

    // 2. Check golden falling Dew-Orbs
    for (let i = sim.skyOrbs.length - 1; i >= 0; i--) {
      const orb = sim.skyOrbs[i];
      if (Math.hypot(px - orb.x, py - orb.y) < 38) {
        sim.skyOrbs.splice(i, 1);
        sim.energy += 22;
        sim.varshaCharge = Math.min(100, sim.varshaCharge + 14);
        sim.aquiferHealth = Math.min(100, sim.aquiferHealth + 2.0);
        sim.score += 120;
        sanctumAudio.playComboChime(Math.max(3, sim.combo + 1));
        pushParticles(orb.x, orb.y, '#fde047', 16);
        pushFloatText(orb.x, orb.y - 16, '+22 Dew Energy!', '#fde047');
        return;
      }
    }

    // 3. Check escaping Runoff Streams -> divert underground
    for (let i = sim.runoffStreams.length - 1; i >= 0; i--) {
      const st = sim.runoffStreams[i];
      if (Math.hypot(px - st.x, py - st.y) < 42) {
        sim.runoffStreams.splice(i, 1);
        sim.energy += 16;
        sim.aquiferHealth = Math.min(100, sim.aquiferHealth + 2.6);
        sim.varshaCharge = Math.min(100, sim.varshaCharge + 9);
        sim.score += 110;
        sim.litersSaved += 35000;
        sanctumAudio.playComboChime(sim.combo + 1);
        pushParticles(st.x, st.y, '#38bdf8', 14);
        pushVein(st.x, SURFACE_Y, '#38bdf8');
        pushFloatText(st.x, st.y - 20, 'Runoff Harvested!', '#38bdf8');
        setStoryFeed(VILLAGER_STORIES.RUNOFF_SAVED[Math.floor(Math.random() * VILLAGER_STORIES.RUNOFF_SAVED.length)]);
        return;
      }
    }

    // 4. Check Clouds -> Burst refreshing Monsoon Shower
    for (const cl of sim.clouds) {
      if (Math.hypot(px - cl.x, py - cl.y) < 58 && cl.burstTimer <= 0.4) {
        cl.burstTimer = 2.6;
        sim.energy += 10;
        sim.aquiferHealth = Math.min(100, sim.aquiferHealth + 2.2);
        sim.varshaCharge = Math.min(100, sim.varshaCharge + 8);
        sim.score += 60;
        sim.litersSaved += 14000;
        sanctumAudio.playCloudBurst();
        pushParticles(cl.x, cl.y + 12, '#7dd3fc', 12);
        pushFloatText(cl.x, cl.y + 28, 'Monsoon Burst +10', '#7dd3fc');
        return;
      }
    }

    // 5. Check Valley Landmarks -> select & build/upgrade directly on the map!
    const lm = VALLEY_LANDMARKS.find((item) => Math.hypot(px - item.x, py - item.y) < 46);
    if (lm) {
      setSelectedLandmarkId(lm.id);
      buildOrUpgradeLandmark(lm.id);
    }
  }, [buildOrUpgradeLandmark]);

  // Main 60fps simulation & renderer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const frame = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const sim = simRef.current;
      const curPhase = phaseRef.current;
      const curMode = modeRef.current;
      const curWave = STORY_WAVES[Math.min(STORY_WAVES.length - 1, sim.waveIdx)];

      if (curPhase === 'PLAYING') {
        sim.tick += dt;

        // Combo decay
        if (sim.combo > 0) {
          sim.comboDecayTimer -= dt;
          if (sim.comboDecayTimer <= 0) sim.combo = 0;
        }

        // Varsha Blessing timer
        const inVarsha = sim.varshaTimer > 0;
        if (inVarsha) {
          sim.varshaTimer = Math.max(0, sim.varshaTimer - dt);
        }

        // Structure steady recharge + passive energy regeneration
        const totalLevels = Object.values(sim.levels).reduce((a, b) => a + b, 0);
        const structureBoost =
          sim.levels.johad * 0.42 +
          sim.levels.baoli * 0.50 +
          sim.levels.rooftop * 0.36 +
          sim.levels.drip * 0.48 +
          sim.levels.biofilter * 0.44;

        const drainPenalty = sim.anomalies.length * 0.95;
        const baseDrain = curMode === 'ZEN' ? 1.15 : curWave.drainPerSec;
        const effectiveDrain = Math.max(0.25, baseDrain - sim.levels.drip * 0.16);
        const varshaBoost = inVarsha ? 4.8 : 0;

        sim.aquiferHealth = Math.max(
          0,
          Math.min(100, sim.aquiferHealth + (structureBoost + varshaBoost - effectiveDrain - drainPenalty) * dt)
        );

        sim.energy = Math.min(260, sim.energy + (2.6 + totalLevels * 0.45 + (inVarsha ? 5.5 : 0)) * dt);
        sim.score += (6 + totalLevels * 3 + (inVarsha ? 25 : 0)) * dt;
        sim.litersSaved += (320 + totalLevels * 180) * dt;
        if (!inVarsha) {
          sim.varshaCharge = Math.min(100, sim.varshaCharge + (2.2 + totalLevels * 0.25) * dt);
        }

        // Wave progression
        sim.waveElapsed += dt;
        if (curMode === 'CAMPAIGN') {
          if (sim.waveIdx === STORY_WAVES.length - 1 && sim.aquiferHealth >= 99.5) {
            finalizeRun(true);
          } else if (sim.waveElapsed >= curWave.durationSec) {
            if (sim.waveIdx < STORY_WAVES.length - 1) {
              sim.waveIdx += 1;
              sim.waveElapsed = 0;
              const nextWave = STORY_WAVES[sim.waveIdx];
              setStoryFeed(nextWave.villagerOpening);
              pushFloatText(W / 2, 130, nextWave.title, '#2dd4bf');
              sanctumAudio.playBuildChime();
            } else {
              finalizeRun(sim.aquiferHealth >= 75);
            }
          }
        } else {
          // ZEN endless mode cycles softly every 45s
          if (sim.waveElapsed >= 45) {
            sim.waveIdx = (sim.waveIdx + 1) % STORY_WAVES.length;
            sim.waveElapsed = 0;
            pushFloatText(W / 2, 130, 'New Seasonal Harmony Cycle', '#2dd4bf');
          }
        }

        if (sim.aquiferHealth <= 0.1 && curMode === 'CAMPAIGN') {
          finalizeRun(false);
        }

        // Spawn Anomalies (leaks, industrial plumes, flood runoff)
        sim.anomalyCooldown -= dt;
        const rateSec = curMode === 'ZEN' ? 4.2 : curWave.anomalyRateSec;
        if (sim.anomalyCooldown <= 0 && sim.anomalies.length < 4) {
          sim.anomalyCooldown = rateSec * (0.8 + Math.random() * 0.4);
          const waveNum = sim.waveIdx + 1;
          if (waveNum >= 4 && Math.random() < 0.36 && sim.levels.biofilter < 2) {
            sim.anomalies.push({
              id: Date.now() + Math.random(),
              kind: 'PLUME',
              x: 805 + (Math.random() - 0.5) * 70,
              y: 318,
              age: 0,
              maxAge: 11,
              label: 'Toxic Plume'
            });
          } else if (waveNum >= 2 && Math.random() < 0.35) {
            // Spawns storm runoff streak across hill
            if (sim.levels.johad >= 2) {
              // Auto-intercepted visually by upgraded Check Dam!
              sim.energy += 8;
              sim.aquiferHealth = Math.min(100, sim.aquiferHealth + 1.4);
              pushVein(158, SURFACE_Y, '#38bdf8');
              pushFloatText(158, 285, 'Johad Caught Storm!', '#38bdf8');
            } else {
              sim.runoffStreams.push({
                id: Date.now() + Math.random(),
                x: 80,
                y: 334,
                vx: 145
              });
            }
          } else {
            const spot = Math.random() < 0.5 ? { x: 515 + (Math.random() - 0.5) * 65, kind: 'LEAK', label: 'Pipe Leak' } : { x: 695 + (Math.random() - 0.5) * 70, kind: 'OVERPUMP', label: 'Pump Waste' };
            sim.anomalies.push({
              id: Date.now() + Math.random(),
              kind: spot.kind,
              x: spot.x,
              y: 318,
              age: 0,
              maxAge: 12,
              label: spot.label
            });
          }
        }

        // Age & remove timed anomalies
        for (let i = sim.anomalies.length - 1; i >= 0; i--) {
          sim.anomalies[i].age += dt;
          if (sim.anomalies[i].age >= sim.anomalies[i].maxAge) {
            sim.anomalies.splice(i, 1);
          }
        }

        // Spawn drifting golden Sky Dew-Orbs
        sim.orbCooldown -= dt;
        if (sim.orbCooldown <= 0 && sim.skyOrbs.length < 3) {
          sim.orbCooldown = 4.6 + Math.random() * 2.5;
          sim.skyOrbs.push({
            x: 110 + Math.random() * (W - 220),
            y: 30,
            vy: 34 + Math.random() * 14,
            swayPhase: Math.random() * 6
          });
        }

        // Update Sky Orbs
        for (let i = sim.skyOrbs.length - 1; i >= 0; i--) {
          const o = sim.skyOrbs[i];
          o.y += o.vy * dt;
          o.x += Math.sin(sim.tick * 2 + o.swayPhase) * 22 * dt;
          if (o.y > SURFACE_Y - 12) sim.skyOrbs.splice(i, 1);
        }

        // Update Flash Runoff Streaks
        for (let i = sim.runoffStreams.length - 1; i >= 0; i--) {
          const r = sim.runoffStreams[i];
          r.x += r.vx * dt;
          if (sim.levels.johad >= 1 && r.x >= 140 && r.x <= 185) {
            sim.runoffStreams.splice(i, 1);
            sim.aquiferHealth = Math.min(100, sim.aquiferHealth + 2.0);
            sim.energy += 12;
            pushVein(158, SURFACE_Y, '#38bdf8');
            pushFloatText(158, 290, 'Check Dam Capture +12', '#38bdf8');
          } else if (r.x > W + 30) {
            sim.runoffStreams.splice(i, 1);
          }
        }

        // Update Cloud rain bursts & Ambient Audio Mood
        let activeRainRatio = inVarsha ? 1.0 : 0.08;
        sim.clouds.forEach((c) => {
          c.x += c.vx * dt;
          if (c.x > W + 90) c.x = -90;
          if (c.burstTimer > 0) {
            c.burstTimer = Math.max(0, c.burstTimer - dt);
            activeRainRatio = Math.max(activeRainRatio, 0.72);
            if (Math.random() < 0.7) {
              sim.rainDrops.push({
                x: c.x + (Math.random() - 0.5) * 85,
                y: c.y + 18,
                vy: 290 + Math.random() * 90,
                golden: inVarsha
              });
            }
          }
        });

        if (inVarsha && Math.random() < 0.95) {
          for (let k = 0; k < 2; k++) {
            sim.rainDrops.push({
              x: Math.random() * W,
              y: 12,
              vy: 330 + Math.random() * 120,
              golden: true
            });
          }
        }

        // Rain drops hitting ground create tiny soak splashes & percolation veins
        for (let i = sim.rainDrops.length - 1; i >= 0; i--) {
          const d = sim.rainDrops[i];
          d.y += d.vy * dt;
          if (d.y >= SURFACE_Y) {
            if (Math.random() < 0.12) {
              pushVein(d.x, SURFACE_Y, d.golden ? '#fde047' : '#38bdf8');
            }
            sim.rainDrops.splice(i, 1);
          }
        }

        sanctumAudio.updateMood(sim.aquiferHealth, activeRainRatio);
      } else {
        // Gentle idle background life on Title / Pause screens
        sim.tick += dt * 0.6;
        sim.clouds.forEach((c) => {
          c.x += c.vx * 0.5 * dt;
          if (c.x > W + 90) c.x = -90;
        });
      }

      // Always animate particles, floatTexts, veins, herons & fireflies smoothly
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.life -= dt;
        if (p.life <= 0) sim.particles.splice(i, 1);
      }

      for (let i = sim.floatTexts.length - 1; i >= 0; i--) {
        const f = sim.floatTexts[i];
        f.y -= 28 * dt;
        f.life -= dt;
        if (f.life <= 0) sim.floatTexts.splice(i, 1);
      }

      for (let i = sim.veins.length - 1; i >= 0; i--) {
        sim.veins[i].progress += dt * 1.4;
        if (sim.veins[i].progress >= 1) sim.veins.splice(i, 1);
      }

      sim.herons.forEach((h) => {
        h.x += h.speed * dt;
        if (h.x > W + 40) h.x = -40;
      });

      sim.fireflies.forEach((ff) => {
        ff.x += Math.sin(sim.tick + ff.phase) * ff.speed * dt;
        ff.y += Math.cos(sim.tick * 1.3 + ff.phase) * 7 * dt;
      });

      // Sync React HUD cleanly at ~10 Hz
      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.1) {
        uiSyncAccum = 0;
        const wavePct = curMode === 'ZEN'
          ? Math.round((sim.waveElapsed / 45) * 100)
          : Math.min(100, Math.round((sim.waveElapsed / curWave.durationSec) * 100));
        setHud({
          aquiferHealth: Math.round(sim.aquiferHealth),
          energy: Math.floor(sim.energy),
          varshaCharge: Math.floor(sim.varshaCharge),
          varshaActiveSec: Math.ceil(sim.varshaTimer),
          score: Math.round(sim.score),
          combo: sim.combo,
          peakCombo: sim.peakCombo,
          wave: sim.waveIdx + 1,
          waveProgress: wavePct,
          litersSaved: Math.round(sim.litersSaved),
          leaksFixed: sim.leaksFixed,
          levels: { ...sim.levels }
        });
      }

      // =========================================================================
      // PANORAMIC LIVING WORLD RENDERER
      // =========================================================================
      const hRatio = Math.max(0, Math.min(1, sim.aquiferHealth / 100));
      const inVarsha = sim.varshaTimer > 0;

      // 1. Dynamic Morphing Sky Gradient
      const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
      const topSky = inVarsha
        ? '#0f172a'
        : lerpColor([69, 34, 24], [8, 47, 73], hRatio); // Parched terracotta dusk -> deep oceanic teal-blue
      const midSky = inVarsha
        ? '#115e59'
        : lerpColor([146, 64, 34], [14, 116, 144], hRatio);
      const botSky = inVarsha
        ? '#fde047'
        : lerpColor([217, 119, 6], [56, 189, 248], hRatio);
      sky.addColorStop(0, topSky);
      sky.addColorStop(0.58, midSky);
      sky.addColorStop(1, botSky);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, SURFACE_Y);

      // 2. Aurora Ribbon (appears gently as Valley nears Sanctuary or in Varsha Blessing)
      if (hRatio > 0.62 || inVarsha) {
        const alpha = inVarsha ? 0.36 : (hRatio - 0.62) * 0.65;
        ctx.save();
        ctx.strokeStyle = `rgba(45, 212, 191, ${alpha})`;
        ctx.lineWidth = 26;
        ctx.lineCap = 'round';
        ctx.filter = 'blur(14px)';
        ctx.beginPath();
        for (let x = 0; x <= W; x += 48) {
          const ay = 75 + Math.sin(x * 0.008 + sim.tick * 0.8) * 26;
          if (x === 0) ctx.moveTo(x, ay);
          else ctx.lineTo(x, ay);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 3. Sun / Halo
      const sunX = W * 0.82;
      const sunY = 95;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 95);
      sunHalo.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      sunHalo.addColorStop(0.35, 'rgba(253, 224, 71, 0.32)');
      sunHalo.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 95, 0, Math.PI * 2);
      ctx.fill();

      // 4. Layered Atmospheric Mountain Silhouettes
      const mtFarColor = lerpColor([67, 38, 34], [15, 52, 78], hRatio);
      ctx.fillStyle = mtFarColor;
      ctx.beginPath();
      ctx.moveTo(0, SURFACE_Y);
      ctx.lineTo(0, 220);
      ctx.lineTo(140, 165);
      ctx.lineTo(310, 228);
      ctx.lineTo(480, 180);
      ctx.lineTo(660, 232);
      ctx.lineTo(830, 170);
      ctx.lineTo(W, 215);
      ctx.lineTo(W, SURFACE_Y);
      ctx.closePath();
      ctx.fill();

      const mtNearColor = lerpColor([88, 52, 36], [19, 78, 74], hRatio);
      ctx.fillStyle = mtNearColor;
      ctx.beginPath();
      ctx.moveTo(0, SURFACE_Y);
      ctx.lineTo(0, 275);
      ctx.quadraticCurveTo(180, 210, 380, 285);
      ctx.quadraticCurveTo(600, 230, 790, 275);
      ctx.quadraticCurveTo(890, 250, W, 278);
      ctx.lineTo(W, SURFACE_Y);
      ctx.closePath();
      ctx.fill();

      // 5. Flying White Herons when valley revives
      if (hRatio >= 0.48) {
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
        ctx.lineWidth = 2;
        sim.herons.forEach((b) => {
          const wing = Math.sin(sim.tick * 7 + b.phase) * 6;
          ctx.beginPath();
          ctx.moveTo(b.x - 9, b.y + wing);
          ctx.quadraticCurveTo(b.x - 3, b.y - 4, b.x, b.y);
          ctx.quadraticCurveTo(b.x + 3, b.y - 4, b.x + 9, b.y + wing);
          ctx.stroke();
        });
      }

      // 6. Drifting Interactive Monsoon Clouds
      sim.clouds.forEach((c) => {
        const bursting = c.burstTimer > 0;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.scale, c.scale);
        ctx.fillStyle = bursting ? 'rgba(186, 230, 253, 0.96)' : 'rgba(241, 245, 249, 0.78)';
        if (bursting) {
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.arc(-22, 6, 18, 0, Math.PI * 2);
        ctx.arc(0, -4, 24, 0, Math.PI * 2);
        ctx.arc(24, 6, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 7. Living Meadow Topsoil Strip & Shimmering River Ribbon
      const groundColor = lerpColor([146, 98, 56], [22, 163, 74], hRatio);
      ctx.fillStyle = groundColor;
      ctx.fillRect(0, SURFACE_Y - 14, W, 18);

      // Stream / Creek flowing along valley floor
      if (hRatio > 0.25) {
        ctx.fillStyle = inVarsha ? 'rgba(56, 189, 248, 0.92)' : `rgba(14, 165, 233, ${Math.min(0.88, hRatio)})`;
        ctx.fillRect(110, SURFACE_Y - 6, W - 110, 6);
      }

      // 8. Draw 5 Interactive Valley Landmarks
      VALLEY_LANDMARKS.forEach((lm, idx) => {
        const lv = sim.levels[lm.id] || 0;
        const hovered = sim.hoverLandmarkId === lm.id;

        ctx.save();
        if (hovered) {
          ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
          ctx.beginPath();
          ctx.arc(lm.x, lm.y, 44, 0, Math.PI * 2);
          ctx.fill();
        }

        if (lm.id === 'johad') {
          // Stone Check Dam & Impoundment Pool
          ctx.fillStyle = lv > 0 ? '#d97706' : '#57534e';
          for (let s = 0; s < 3 + lv * 2; s++) {
            ctx.beginPath();
            ctx.arc(lm.x - 18 + s * 8, SURFACE_Y - 8 - (s % 2) * 5, 7, 0, Math.PI * 2);
            ctx.fill();
          }
          if (lv > 0) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.fillRect(lm.x - 42, SURFACE_Y - 12 - lv * 2, 34, 8 + lv * 2);
          }
        } else if (lm.id === 'baoli') {
          // Ancient Geometric Baoli Stepwell
          ctx.fillStyle = lv > 0 ? '#f59e0b' : '#78716c';
          ctx.fillRect(lm.x - 28, SURFACE_Y - 22, 56, 20);
          ctx.fillStyle = lv > 0 ? '#06b6d4' : '#292524';
          ctx.fillRect(lm.x - 18, SURFACE_Y - 16, 36, 14);
          // Stepped arches
          ctx.fillStyle = lv > 0 ? '#fde047' : '#a8a29e';
          ctx.fillRect(lm.x - 24, SURFACE_Y - 27, 48, 5);
          if (lv >= 2) {
            // Glowing lotus lanterns
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(lm.x - 22, SURFACE_Y - 31, 3, 0, Math.PI * 2);
            ctx.arc(lm.x + 22, SURFACE_Y - 31, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (lm.id === 'rooftop') {
          // Village Cottages + RWH Blue Gutters + Blooming Trees
          [-22, 10].forEach((offset, hIdx) => {
            const hx = lm.x + offset;
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(hx - 12, SURFACE_Y - 24, 24, 18);
            ctx.fillStyle = lv > 0 ? '#0284c7' : '#9a3412';
            ctx.beginPath();
            ctx.moveTo(hx - 16, SURFACE_Y - 24);
            ctx.lineTo(hx, SURFACE_Y - 37);
            ctx.lineTo(hx + 16, SURFACE_Y - 24);
            ctx.fill();
            // Warm glowing windows
            ctx.fillStyle = lv > 0 || hRatio > 0.5 ? '#fde047' : '#475569';
            ctx.fillRect(hx - 5, SURFACE_Y - 18, 5, 6);
            ctx.fillRect(hx + 3, SURFACE_Y - 18, 5, 6);
            // Tree next to cottage blooms
            if (hIdx === 1) {
              const tx = hx + 24;
              ctx.fillStyle = '#78350f';
              ctx.fillRect(tx - 2, SURFACE_Y - 20, 4, 14);
              if (hRatio > 0.35 || lv > 0) {
                ctx.fillStyle = lv >= 2 ? '#10b981' : '#22c55e';
                ctx.beginPath();
                ctx.arc(tx, SURFACE_Y - 25, 8 + lv * 3, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          });
        } else if (lm.id === 'drip') {
          // Farming Belt + Swaying Millet Stalks + Micro-Drip Arcs
          ctx.fillStyle = lv > 0 ? '#15803d' : '#78350f';
          ctx.fillRect(lm.x - 36, SURFACE_Y - 10, 72, 8);
          const stalks = 5 + lv * 3;
          for (let s = 0; s < stalks; s++) {
            const sx = lm.x - 30 + (s * 60) / Math.max(1, stalks - 1);
            const sway = Math.sin(sim.tick * 3 + s) * 2.5;
            ctx.strokeStyle = lv > 0 ? '#34d399' : '#a16207';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sx, SURFACE_Y - 8);
            ctx.lineTo(sx + sway, SURFACE_Y - 18 - lv * 5);
            ctx.stroke();
            if (lv >= 2) {
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(sx + sway, SURFACE_Y - 20 - lv * 5, 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (lm.id === 'biofilter') {
          // Factory + Reed-Bed Bio-Filter + Solar Arrays
          ctx.fillStyle = '#334155';
          ctx.fillRect(lm.x - 22, SURFACE_Y - 34, 24, 28);
          ctx.fillStyle = '#475569';
          ctx.fillRect(lm.x - 16, SURFACE_Y - 46, 7, 14);
          if (lv > 0) {
            // Emerald Typha reeds + gleaming solar wing
            for (let r = 0; r < 4 + lv * 2; r++) {
              ctx.strokeStyle = '#10b981';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(lm.x + 10 + r * 5, SURFACE_Y - 6);
              ctx.lineTo(lm.x + 11 + r * 5, SURFACE_Y - 22 - lv * 2);
              ctx.stroke();
            }
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(lm.x - 24, SURFACE_Y - 36, 18, 4);
          }
        }

        // Small clean Landmark Level badge below surface
        ctx.fillStyle = lv > 0 ? 'rgba(15, 23, 42, 0.88)' : 'rgba(30, 41, 59, 0.78)';
        ctx.fillRect(lm.x - 36, SURFACE_Y + 6, 72, 16);
        ctx.strokeStyle = lv > 0 ? lm.color : '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(lm.x - 36, SURFACE_Y + 6, 72, 16);
        ctx.fillStyle = lv > 0 ? '#f8fafc' : '#cbd5e1';
        ctx.font = 'bold 9.5px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lv === 0 ? `[${idx + 1}] ${lm.shortLabel}` : `${lm.shortLabel} Lv.${lv}`, lm.x, SURFACE_Y + 17);
        ctx.restore();
      });

      // 9. Subsurface Living Earth Cross-Section & Glowing Aquifer Cavern
      ctx.fillStyle = '#1f1512';
      ctx.fillRect(0, SURFACE_Y + 4, W, 62);
      ctx.fillStyle = '#131624';
      ctx.fillRect(0, SURFACE_Y + 66, W, H - SURFACE_Y - 66);

      // Luminous Aquifer Basin Rising with Health
      const waterTopY = lerp(508, 412, hRatio);
      const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, H);
      waterGrad.addColorStop(0, inVarsha ? 'rgba(103, 232, 249, 0.92)' : 'rgba(45, 212, 191, 0.84)');
      waterGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.88)');
      waterGrad.addColorStop(1, 'rgba(3, 105, 161, 0.96)');
      ctx.fillStyle = waterGrad;

      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 18) {
        const wave = Math.sin(x * 0.025 + sim.tick * 2.5) * 3.5;
        ctx.lineTo(x, waterTopY + wave);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Phreatic Glow Rim + Hydrological Depth Telemetry Label
      ctx.strokeStyle = inVarsha ? '#fde047' : '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 18) {
        const wave = Math.sin(x * 0.025 + sim.tick * 2.5) * 3.5;
        if (x === 0) ctx.moveTo(x, waterTopY + wave);
        else ctx.lineTo(x, waterTopY + wave);
      }
      ctx.stroke();

      const depthMbgl = (38 - hRatio * 29).toFixed(1);
      ctx.fillStyle = 'rgba(240, 253, 250, 0.92)';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`PHREATIC WATER TABLE: ${depthMbgl} mbgl • AQUIFER HEALTH ${Math.round(sim.aquiferHealth)}%`, 18, Math.max(waterTopY + 20, 442));

      // Percolating Capillary Recharge Veins
      sim.veins.forEach((v) => {
        const curY = lerp(v.y, waterTopY, v.progress);
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 1 - v.progress * 0.7;
        ctx.beginPath();
        ctx.moveTo(v.x, v.y);
        ctx.lineTo(v.x + Math.sin(v.progress * 10) * 6, curY);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // 10. Active Rain Curtains
      ctx.lineWidth = 1.8;
      sim.rainDrops.forEach((d) => {
        ctx.strokeStyle = d.golden ? 'rgba(253, 224, 71, 0.85)' : 'rgba(125, 211, 252, 0.72)';
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 2, d.y + 11);
        ctx.stroke();
      });

      // 11. Flash Flood Runoff Streaks
      sim.runoffStreams.forEach((st) => {
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(st.x - 18, st.y - 5, 36, 10, 5);
        } else {
          ctx.rect(st.x - 18, st.y - 5, 36, 10);
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TAP FLOOD', st.x, st.y - 11);
      });

      // 12. Falling Golden Dewdrop Orbs
      sim.skyOrbs.forEach((o) => {
        const pulse = 13 + Math.sin(sim.tick * 5) * 2.5;
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.beginPath();
        ctx.arc(o.x, o.y, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(o.x, o.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(o.x - 2, o.y - 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // 13. Pulsing Waste / Plume Anomalies (Tap to Seal!)
      sim.anomalies.forEach((a) => {
        const pulseR = 16 + Math.sin(sim.tick * 8) * 5;
        const col = a.kind === 'PLUME' ? '#c084fc' : '#fb7185';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(a.x, a.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(a.label.toUpperCase(), a.x, a.y - 23);
      });

      // 14. Glowing Fireflies in twilight/healthy oasis
      if (hRatio >= 0.52 || inVarsha) {
        sim.fireflies.forEach((ff) => {
          const a = 0.35 + Math.abs(Math.sin(sim.tick * 2.5 + ff.phase)) * 0.65;
          ctx.fillStyle = `rgba(253, 224, 71, ${a})`;
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, 2.3, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 15. Burst Particles & Floating Combo Text
      sim.particles.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life * 1.4);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      sim.floatTexts.forEach((f) => {
        ctx.fillStyle = f.color;
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(f.text, f.x, f.y);
        ctx.globalAlpha = 1;
      });

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [finalizeRun]);

  const handleTurnIntoRealPledge = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    try {
      await api.post('/learning/pledges', {
        title: `Living Oasis Commitment: Fix Tap Leaks & Support Rooftop RWH (~${hud.litersSaved.toLocaleString()} L virtual eq)`,
        category: 'LEAK_FIX',
        reflection: `Completed PRANA: Living Oasis (Score ${hud.score.toLocaleString()}, Aquifer Health ${hud.aquiferHealth}%) and committed to auditing home/school taps and terrace rainwater catchment this week.`,
        estimatedLitersYear: Math.max(5000, Math.min(50000, hud.leaksFixed * 10950 || 12000))
      });
      setPledgeSubmitted(true);
    } catch (e) {
      alert(e.message || 'Could not log pledge right now.');
    }
  };

  const activeWave = STORY_WAVES[Math.min(STORY_WAVES.length - 1, hud.wave - 1)];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> PRANA: Living Oasis • Interactive Ecosystem &amp; Soundscape
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Awaken the Sleeping Aquifer
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Tap monsoon clouds, catch golden dew-orbs, seal leaks for harmonic combos, and build Check Dams &amp; Stepwells before thirst sets in.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              sanctumAudio.setEnabled(next);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-1.5"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-teal-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            <span>Soundscape {soundOn ? 'ON' : 'OFF'}</span>
          </button>

          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setPhase('PAUSED')}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center gap-1.5"
            >
              <Pause className="w-3.5 h-3.5" /> Pause
            </button>
          )}

          {phase === 'PAUSED' && (
            <button
              type="button"
              onClick={() => setPhase('PLAYING')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-teal-500 text-slate-950 flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Resume
            </button>
          )}

          <button
            type="button"
            onClick={() => startGame(mode)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restart
          </button>
        </div>
      </div>

      {/* Live Glassmorphic Telemetry HUD */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 col-span-2 lg:col-span-2">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-bold text-slate-300">Aquifer Resonance &amp; Depth</span>
            <span className={`font-mono font-bold ${hud.aquiferHealth >= 75 ? 'text-emerald-400' : hud.aquiferHealth < 30 ? 'text-rose-400' : 'text-cyan-300'}`}>
              {hud.aquiferHealth}% ({(38 - (hud.aquiferHealth / 100) * 29).toFixed(1)} mbgl)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-150 ${
                hud.aquiferHealth >= 75
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                  : hud.aquiferHealth < 30
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                  : 'bg-gradient-to-r from-cyan-500 to-teal-400'
              }`}
              style={{ width: `${hud.aquiferHealth}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block text-[11px]">Dew Energy</span>
            <strong className="text-xl font-mono text-sky-300">{hud.energy}</strong>
          </div>
          <Droplets className="w-6 h-6 text-sky-400" />
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[11px]">{mode === 'ZEN' ? 'Harmony Score' : activeWave.title}</span>
            <span className="font-mono text-amber-300 font-bold">{hud.score.toLocaleString()}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden mt-1.5">
            <div className="h-full bg-amber-400 transition-all duration-150" style={{ width: `${hud.waveProgress}%` }} />
          </div>
        </div>

        <button
          type="button"
          disabled={phase !== 'PLAYING' || hud.varshaCharge < 100 || hud.varshaActiveSec > 0}
          onClick={triggerVarshaBlessing}
          className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between ${
            hud.varshaActiveSec > 0
              ? 'bg-amber-500/25 border-amber-400 text-amber-200 animate-pulse'
              : hud.varshaCharge >= 100 && phase === 'PLAYING'
              ? 'bg-gradient-to-r from-amber-500 to-teal-400 text-slate-950 border-white shadow-lg shadow-amber-500/30 cursor-pointer hover:scale-[1.02]'
              : 'bg-slate-900/90 border-slate-800 text-slate-400'
          }`}
        >
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider">
              {hud.varshaActiveSec > 0 ? 'VARSHA BLESSING ACTIVE!' : hud.varshaCharge >= 100 ? 'READY (PRESS SPACE)' : 'Varsha Blessing'}
            </span>
            <strong className="font-mono text-base">
              {hud.varshaActiveSec > 0 ? `${hud.varshaActiveSec}s Surge` : `${hud.varshaCharge}%`}
            </strong>
          </div>
          <Zap className="w-5 h-5 flex-shrink-0" />
        </button>
      </div>

      {/* Live Villager Story / Feed Ribbon */}
      <div className="p-3 px-4 rounded-xl bg-slate-900 border border-teal-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-teal-200">
          <HeartHandshake className="w-4 h-4 text-teal-400 flex-shrink-0" />
          <span>{storyFeed}</span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          {hud.combo >= 2 && (
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
              Combo x{hud.combo}
            </span>
          )}
          <span className="text-emerald-300">Impact Eq: {hud.litersSaved.toLocaleString()} L/yr</span>
        </div>
      </div>

      {/* Main Panoramic Living World Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={(e) => handleCanvasPointer(e.clientX, e.clientY, false)}
          onPointerMove={(e) => handleCanvasPointer(e.clientX, e.clientY, true)}
          className="w-full h-auto block cursor-pointer touch-none select-none"
        />

        {/* TITLE OVERLAY */}
        {phase === 'TITLE' && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="max-w-xl w-full bg-slate-900/95 border border-teal-500/35 rounded-3xl p-6 sm:p-8 text-center shadow-2xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Interactive Living Oasis Game
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                PRANA: Living Oasis
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Heal a thirsty valley into a bioluminescent sanctuary in real time. Tap rain clouds, catch falling dew orbs, seal pipe leaks for harmonic combos, and restore Check Dams, Stepwells &amp; Bio-Filters!
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startGame('CAMPAIGN')}
                  className="p-4 rounded-2xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-extrabold text-sm shadow-lg shadow-teal-500/25 flex flex-col items-center gap-1 transition hover:scale-[1.02]"
                >
                  <span className="flex items-center gap-2"><Play className="w-4 h-4 fill-current" /> Play 5-Wave Story Journey</span>
                  <span className="text-[11px] font-semibold opacity-80">Drought &rarr; Monsoon &rarr; 100% Sanctuary</span>
                </button>

                <button
                  type="button"
                  onClick={() => startGame('ZEN')}
                  className="p-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold text-sm flex flex-col items-center gap-1 transition hover:scale-[1.02]"
                >
                  <span className="flex items-center gap-2 text-sky-300"><InfinityIcon className="w-4 h-4" /> Endless Zen Oasis Mode</span>
                  <span className="text-[11px] text-slate-400">Soothing cycles &amp; high-score chase</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PAUSE OVERLAY */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-700 text-center space-y-4">
              <h3 className="text-xl font-bold text-white">Valley Time Paused</h3>
              <button
                type="button"
                onClick={() => setPhase('PLAYING')}
                className="px-6 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-bold text-sm"
              >
                Resume Oasis
              </button>
            </div>
          </div>
        )}

        {/* VICTORY / DEPLETED POST-RUN MODAL */}
        {(phase === 'VICTORY' || phase === 'DEPLETED') && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
            <div className="max-w-lg w-full bg-slate-900 border border-teal-500/40 rounded-3xl p-6 shadow-2xl space-y-4 text-center">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {phase === 'VICTORY' ? 'SANCTUARY AWAKENED • 100% HARMONY' : 'VALLEY DRYOUT — RETRY STRATEGY'}
              </div>
              <h3 className="text-2xl font-extrabold text-white">
                {phase === 'VICTORY' ? 'Neer Valley Flourishes Forever!' : 'Almost There — Build Check Dams Early!'}
              </h3>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">Final Score</span>
                  <strong className="text-lg font-mono text-amber-300">{hud.score.toLocaleString()}</strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">Peak Streak</span>
                  <strong className="text-lg font-mono text-teal-300">x{hud.peakCombo}</strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">Real Impact Eq.</span>
                  <strong className="text-sm font-mono text-emerald-300">{hud.litersSaved.toLocaleString()} L</strong>
                </div>
              </div>

              {saveMessage && (
                <div className="p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs text-teal-200 flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 flex-shrink-0" />
                  <span>{saveMessage}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2 justify-center">
                {posterUrl && (
                  <a
                    href={posterUrl}
                    download={`living-oasis-${hud.score}.png`}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" /> Save Oasis Poster (.PNG)
                  </a>
                )}

                {!pledgeSubmitted ? (
                  <button
                    type="button"
                    onClick={handleTurnIntoRealPledge}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <HeartHandshake className="w-4 h-4" /> Turn Into Real-World Pledge
                  </button>
                ) : (
                  <span className="px-4 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
                    Real-World Pledge Logged!
                  </span>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => startGame(mode)}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 font-extrabold text-xs"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => startGame('ZEN')}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-semibold"
                >
                  Try Zen Mode
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Landmark Upgrade Dock (Direct Click OR 1-5 Keys) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
        {VALLEY_LANDMARKS.map((lm, idx) => {
          const lv = hud.levels[lm.id] || 0;
          const cost = lv === 0 ? lm.cost : lm.upgradeCost + lv * 10;
          const canAfford = hud.energy >= cost && lv < 3 && phase === 'PLAYING';
          const selected = selectedLandmarkId === lm.id;
          return (
            <button
              key={lm.id}
              type="button"
              onClick={() => {
                setSelectedLandmarkId(lm.id);
                buildOrUpgradeLandmark(lm.id);
              }}
              className={`p-3.5 rounded-2xl border text-left transition-all space-y-1.5 ${
                selected ? 'border-teal-400 bg-slate-900 shadow-lg' : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
              } ${canAfford ? 'ring-1 ring-teal-500/30' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                  [{idx + 1}] Lv.{lv}/3
                </span>
                <span className={`font-mono font-bold ${lv >= 3 ? 'text-emerald-400' : canAfford ? 'text-sky-300' : 'text-slate-500'}`}>
                  {lv >= 3 ? 'MAX' : `${cost} Dew`}
                </span>
              </div>
              <div className="font-bold text-white flex items-center gap-1">
                <ArrowUpCircle className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
                <span>{lm.shortLabel}</span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2">{lm.tagline}</p>
            </button>
          );
        })}
      </div>

      {/* Selected Engineering Fact + Hall of Oasis Architects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Compass className="w-5 h-5 text-cyan-400" /> Real-World Engineering Behind Each Action
          </h3>
          {VALLEY_LANDMARKS.map((lm) => (
            <div key={lm.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <strong className="text-teal-300">{lm.name}:</strong>{' '}
              <span className="text-slate-300">{lm.scienceNote}</span>
            </div>
          ))}
          <div className="pt-2 flex flex-wrap gap-3 border-t border-slate-800">
            <Link to="/simulator" className="text-teal-400 font-bold hover:underline">
              2.5D Policy Strategy &rarr;
            </Link>
            <Link to="/drop-by-drop" className="text-sky-400 font-bold hover:underline">
              Drop-by-Drop Soil Carver &rarr;
            </Link>
            <Link to="/water-audit" className="text-blue-400 font-bold hover:underline">
              Calculate Home RWH Potential &rarr;
            </Link>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" /> Global Hall of Oasis Architects
            </h3>
            <span className="text-[10px] font-mono text-slate-400">Live Prisma Leaderboard</span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-slate-400 space-y-2">
              <CloudRain className="w-7 h-7 mx-auto text-teal-400 opacity-75" />
              <p>Be the first steward to awaken the valley today and claim the #1 Living Oasis rank!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {leaderboard.map((row, idx) => (
                <div key={row.id || idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold font-mono ${
                      idx === 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}>
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-white">{row.playerName}</div>
                      <div className="text-[10px] text-slate-400">
                        {row.mode} • Wave {row.wavesCleared} • Streak x{row.peakCombo}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-teal-300">{row.score.toLocaleString()} pts</div>
                    <div className="text-[10px] text-emerald-400 font-mono">{(row.litersEquivalent || 0).toLocaleString()} L eq</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
