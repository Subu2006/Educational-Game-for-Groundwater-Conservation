// client/src/pages/Village3DPage.jsx
// Interactive Three.js 3D Village & Subsurface Aquifer X-Ray Inspector (Integrated from JalRakshak 3D Engine)
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { api } from '../services/api';
import {
  Sun,
  Moon,
  Layers,
  Eye,
  Compass,
  Droplets,
  RotateCcw,
  ArrowRight,
  Info,
  AlertTriangle,
  CheckCircle2,
  Camera
} from 'lucide-react';

const LANDMARK_CATALOG = {
  CHECK_DAM: {
    id: 'CHECK_DAM',
    title: 'Masonry Check Dam & Weir',
    category: 'Artificial Recharge Structure',
    role: 'Intercepts monsoon stream velocity so runoff has residence time to percolate into the fractured basalt / alluvial aquifer.',
    metric: 'Captures ~6,000 m³/unit • 75% Recharge Efficiency',
    actionPath: '/hydro-lab',
    actionLabel: 'Test Check Dams in Balance Engine'
  },
  PERCOLATION_TANK: {
    id: 'PERCOLATION_TANK',
    title: 'Percolation Tank & Recharge Shaft',
    category: 'Community MAR Infrastructure',
    role: 'Spreads harvested runoff over a permeable filter bed with a vertical gravel-filled shaft bypassing low-permeability clay caps.',
    metric: 'Captures ~25,000 m³/unit • 80% Recharge Efficiency',
    actionPath: '/simulator',
    actionLabel: 'Deploy in Watershed Simulator'
  },
  ROOFTOP_RWH: {
    id: 'ROOFTOP_RWH',
    title: 'Rooftop Rainwater Harvesting Home',
    category: 'Decentralized Domestic RWH',
    role: 'Routes clean roof runoff through first-flush sand filters into domestic storage drums and a recharge bore soak-pit.',
    metric: 'Roof Harvest Q = A x R x C (C = 0.85)',
    actionPath: '/water-audit',
    actionLabel: 'Calculate Your Home RWH'
  },
  SUGARCANE_FLOOD: {
    id: 'SUGARCANE_FLOOD',
    title: 'Flood-Irrigated Water-Intensive Plot',
    category: 'High-Draft Crop Zone',
    role: 'Flooding sugarcane / paddy evaporates ~55% of pumped groundwater before reaching roots, accelerating aquifer drawdown.',
    metric: 'Sugarcane: 18,000 m³/ha • 45% Field Efficiency',
    actionPath: '/hydro-lab',
    actionLabel: 'Compare Crop Water Demand'
  },
  MILLET_DRIP: {
    id: 'MILLET_DRIP',
    title: 'Drip-Irrigated Climate-Resilient Millets',
    category: 'Demand-Side Conservation',
    role: 'Delivering droplets directly to the root zone paired with Bajra/Jowar reduces agricultural draft by 48–80% while sustaining income.',
    metric: 'Millets: 1,800 m³/ha • Drip: 90% Field Efficiency',
    actionPath: '/simulator',
    actionLabel: 'Enact Micro-Irrigation Policy'
  },
  BOREWELL_CONE: {
    id: 'BOREWELL_CONE',
    title: 'Deep Borewell & Cone of Depression',
    category: 'Extraction Stress Indicator',
    role: 'Notice the translucent red funnel underground: heavy continuous pumping pulls down local hydraulic head (H), drying nearby shallow dugwells.',
    metric: 'Darcy Law Drawdown • Monitored via Piezometers',
    actionPath: '/hydro-lab',
    actionLabel: 'Inspect Cutaway Physics'
  },
  VILLAGE_TALAB: {
    id: 'VILLAGE_TALAB',
    title: 'Community Talab Pond & Ghat',
    category: 'Surface-Groundwater Conjunctive Link',
    role: 'Village ponds mirror the local water table. Desilting pond beds restores vertical hydraulic connectivity during monsoon rains.',
    metric: 'Conjunctive Surface + Aquifer Storage Buffer',
    actionPath: '/drop-by-drop',
    actionLabel: 'Play Drop-by-Drop Soil Carver'
  },
  PANCHAYAT_OHT: {
    id: 'PANCHAYAT_OHT',
    title: 'Gram Panchayat Water Samiti & Overhead Tank',
    category: 'Participatory Governance (Atal Bhujal Model)',
    role: 'Houses community piezometer records, village water budgets, and equitable solar-pumped drinking water distribution.',
    metric: 'Target: 55 LPCD (Jal Jeevan Mission Norm)',
    actionPath: '/quizzes',
    actionLabel: 'Test Water Governance Knowledge'
  }
};

const REGIONAL_PRESETS = [
  { id: 'balanced', label: 'Balanced Watershed (Adarsh Gaon)', rainfallMm: 820, checkDam: true, drip: true, percTank: true, rwh: true },
  { id: 'overexploited', label: 'Over-Exploited Flood Belt (Punjab Stress)', rainfallMm: 520, checkDam: false, drip: false, percTank: false, rwh: false },
  { id: 'deccan', label: 'Deccan Hard-Rock Recharge Model', rainfallMm: 680, checkDam: true, drip: true, percTank: true, rwh: false },
  { id: 'monsoon_peak', label: 'Monsoon Peak Harvesting', rainfallMm: 1250, checkDam: true, drip: true, percTank: true, rwh: true }
];

export default function Village3DPage() {
  const mountRef = useRef(null);
  const sceneRefs = useRef({});
  const cameraMoveRef = useRef(null);

  const [isNight, setIsNight] = useState(false);
  const [xrayMode, setXrayMode] = useState(true);
  const [checkDamActive, setCheckDamActive] = useState(true);
  const [dripActive, setDripActive] = useState(true);
  const [percTankActive, setPercTankActive] = useState(true);
  const [rwhActive, setRwhActive] = useState(true);
  const [rainfallMm, setRainfallMm] = useState(820);
  const [selectedLandmark, setSelectedLandmark] = useState(LANDMARK_CATALOG.BOREWELL_CONE);
  const [balanceData, setBalanceData] = useState(null);
  const [webglError, setWebglError] = useState(false);

  // Live volumetric balance synced with backend engine
  useEffect(() => {
    const timer = setTimeout(() => {
      api
        .post('/simulation/water-balance', {
          season: 'Monsoon',
          soilType: 'HARD_ROCK',
          slope: 'MODERATE',
          rainfallMm: Number(rainfallMm),
          irrigationMethod: dripActive ? 'DRIP' : 'FLOOD',
          crops: dripActive
            ? [{ crop: 'MILLETS', hectares: 120 }, { crop: 'PULSES', hectares: 80 }]
            : [{ crop: 'SUGARCANE', hectares: 110 }, { crop: 'PADDY', hectares: 90 }],
          interventions: {
            checkDamsCount: checkDamActive ? 4 : 0,
            percolationTanksCount: percTankActive ? 2 : 0,
            farmPondsCount: 4,
            rooftopRWHUnits: rwhActive ? 90 : 0
          },
          wastewaterManagement: 'SOAK_PITS',
          bioFiltersActive: true
        })
        .then((res) => setBalanceData(res))
        .catch(() => {});
    }, 120);
    return () => clearTimeout(timer);
  }, [rainfallMm, checkDamActive, dripActive, percTankActive, rwhActive]);

  const storagePct = balanceData?.aquiferState?.storagePercentage ?? 62;
  const stageOfExtraction = balanceData?.aquiferState?.stageOfExtractionPct ?? 74;
  const cgwbCategory = balanceData?.aquiferState?.cgwbCategory ?? 'SEMI_CRITICAL';

  // Store latest dynamic params for animation loop without rebuilding WebGL context
  const liveParamsRef = useRef({
    storagePct: 62,
    stageOfExtraction: 74,
    rainfallMm: 820,
    isNight: false,
    xrayMode: true,
    checkDamActive: true,
    dripActive: true,
    percTankActive: true,
    rwhActive: true
  });

  useEffect(() => {
    liveParamsRef.current = {
      storagePct,
      stageOfExtraction,
      rainfallMm,
      isNight,
      xrayMode,
      checkDamActive,
      dripActive,
      percTankActive,
      rwhActive
    };
  }, [storagePct, stageOfExtraction, rainfallMm, isNight, xrayMode, checkDamActive, dripActive, percTankActive, rwhActive]);

  // Build Three.js Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c1e36');
    scene.fog = new THREE.FogExp2('#0c1e36', 0.012);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 180);
    camera.position.set(18, 12, 20);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minDistance = 8;
    controls.maxDistance = 42;
    controls.target.set(0, -1, 0);

    // Lighting
    const ambientLight = new THREE.AmbientLight('#bfdbfe', 0.75);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight('#fffbeb', 1.45);
    sunLight.position.set(16, 24, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);
    const aquiferGlow = new THREE.PointLight('#22d3ee', 1.2, 26);
    aquiferGlow.position.set(0, -4.5, 0);
    scene.add(aquiferGlow);

    const interactiveMeshes = [];
    const registerInteractive = (rootObj, landmarkId) => {
      rootObj.traverse((child) => {
        if (child.isMesh) {
          child.userData.landmarkId = landmarkId;
          interactiveMeshes.push(child);
        }
      });
    };

    // 1. Subsurface Cutaway Geological Layers (Surface Terrain + Vadose + Bedrock + Dynamic Aquifer)
    const surfaceMat = new THREE.MeshStandardMaterial({
      color: '#1e3a2f',
      roughness: 0.9,
      transparent: true,
      opacity: 0.25
    });
    const surfaceSlab = new THREE.Mesh(new THREE.BoxGeometry(24, 0.35, 18), surfaceMat);
    surfaceSlab.position.set(0, -0.18, 0);
    surfaceSlab.receiveShadow = true;
    scene.add(surfaceSlab);

    const vadoseMat = new THREE.MeshStandardMaterial({
      color: '#5c4033',
      roughness: 0.95,
      transparent: true,
      opacity: 0.22
    });
    const vadoseBlock = new THREE.Mesh(new THREE.BoxGeometry(23.6, 2.3, 17.6), vadoseMat);
    vadoseBlock.position.set(0, -1.5, 0);
    scene.add(vadoseBlock);

    const aquiferRock = new THREE.Mesh(
      new THREE.BoxGeometry(23.6, 4.0, 17.6),
      new THREE.MeshStandardMaterial({ color: '#1e293b', wireframe: true, transparent: true, opacity: 0.45 })
    );
    aquiferRock.position.set(0, -4.65, 0);
    scene.add(aquiferRock);

    const bedrockSlab = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.6, 18),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 })
    );
    bedrockSlab.position.set(0, -6.9, 0);
    scene.add(bedrockSlab);

    // Saturated Dynamic Water Volume
    const waterBlockMat = new THREE.MeshPhysicalMaterial({
      color: '#0284c7',
      emissive: '#0c4a6e',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.68,
      roughness: 0.15
    });
    const waterBlock = new THREE.Mesh(new THREE.BoxGeometry(23.2, 3.6, 17.2), waterBlockMat);
    waterBlock.position.set(0, -4.8, 0);
    scene.add(waterBlock);

    // 2. River Channel + Check Dam (West / Left)
    const riverBed = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.2, 18),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.4, transparent: true, opacity: 0.65 })
    );
    riverBed.position.set(-7.5, 0.04, 0);
    scene.add(riverBed);

    const checkDamGroup = new THREE.Group();
    const damWall = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 1.15, 0.65),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.75 })
    );
    damWall.position.set(-7.5, 0.55, 0.4);
    checkDamGroup.add(damWall);
    const impoundedPool = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.72, 6.2),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.8, roughness: 0.1 })
    );
    impoundedPool.position.set(-7.5, 0.36, -3.1);
    checkDamGroup.add(impoundedPool);
    registerInteractive(checkDamGroup, 'CHECK_DAM');
    scene.add(checkDamGroup);

    // 3. Percolation Tank & Vertical Recharge Shaft
    const percGroup = new THREE.Group();
    const bund = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.55, 4.2),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
    );
    bund.position.set(-1.5, 0.25, -5.2);
    percGroup.add(bund);
    const percWater = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.4, 3.4),
      new THREE.MeshStandardMaterial({ color: '#06b6d4', transparent: true, opacity: 0.85 })
    );
    percWater.position.set(-1.5, 0.38, -5.2);
    percGroup.add(percWater);
    const rechargeShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 5.2, 16),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4 })
    );
    rechargeShaft.position.set(-1.5, -2.3, -5.2);
    percGroup.add(rechargeShaft);
    registerInteractive(percGroup, 'PERCOLATION_TANK');
    scene.add(percGroup);

    // 4. Rooftop RWH Home
    const rwhGroup = new THREE.Group();
    const houseBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 2.0, 2.5),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 })
    );
    houseBody.position.set(5.2, 1.0, -5.0);
    rwhGroup.add(houseBody);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.4, 1.2, 4),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.6 })
    );
    roof.position.set(5.2, 2.55, -5.0);
    roof.rotation.y = Math.PI / 4;
    rwhGroup.add(roof);
    const windowMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.2 });
    const houseWindow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.1), windowMat);
    houseWindow.position.set(5.2, 1.1, -3.72);
    rwhGroup.add(houseWindow);
    const rwhDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.35, 16),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.3 })
    );
    rwhDrum.position.set(7.05, 0.68, -4.4);
    rwhGroup.add(rwhDrum);
    const rwhSoakPit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 3.2, 12),
      new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.65 })
    );
    rwhSoakPit.position.set(7.05, -1.6, -4.4);
    rwhGroup.add(rwhSoakPit);
    registerInteractive(rwhGroup, 'ROOFTOP_RWH');
    scene.add(rwhGroup);

    // 5. Sugarcane Flood Field (South-West)
    const sugarGroup = new THREE.Group();
    const sugarSoil = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.18, 4.2),
      new THREE.MeshStandardMaterial({ color: '#3f6212' })
    );
    sugarSoil.position.set(-3.2, 0.08, 4.8);
    sugarGroup.add(sugarSoil);
    const floodSheet = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.08, 3.9),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.65 })
    );
    floodSheet.position.set(-3.2, 0.19, 4.8);
    sugarGroup.add(floodSheet);
    for (let i = 0; i < 12; i++) {
      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 1.45, 6),
        new THREE.MeshStandardMaterial({ color: '#84cc16' })
      );
      stalk.position.set(-5.1 + (i % 4) * 1.25, 0.85, 3.5 + Math.floor(i / 4) * 1.3);
      sugarGroup.add(stalk);
    }
    registerInteractive(sugarGroup, 'SUGARCANE_FLOOD');
    scene.add(sugarGroup);

    // 6. Drip-Irrigated Millet Field (South-East)
    const milletGroup = new THREE.Group();
    const milletSoil = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.18, 4.2),
      new THREE.MeshStandardMaterial({ color: '#713f12' })
    );
    milletSoil.position.set(4.5, 0.08, 4.8);
    milletGroup.add(milletSoil);
    for (let r = 0; r < 3; r++) {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 5.0, 8),
        new THREE.MeshStandardMaterial({ color: '#0f172a' })
      );
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(4.5, 0.22, 3.6 + r * 1.2);
      milletGroup.add(pipe);
      for (let c = 0; c < 4; c++) {
        const plant = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.85, 7),
          new THREE.MeshStandardMaterial({ color: '#10b981' })
        );
        plant.position.set(2.8 + c * 1.15, 0.55, 3.6 + r * 1.2);
        milletGroup.add(plant);
      }
    }
    registerInteractive(milletGroup, 'MILLET_DRIP');
    scene.add(milletGroup);

    // 7. High-Extraction Borewell + Red Cone of Depression
    const borewellGroup = new THREE.Group();
    const pumpHouse = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.3, 1.5),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.6 })
    );
    pumpHouse.position.set(8.6, 0.65, 1.5);
    borewellGroup.add(pumpHouse);
    const casing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 6.2, 12),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.5 })
    );
    casing.position.set(8.6, -2.5, 1.5);
    borewellGroup.add(casing);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.42,
      wireframe: false,
      side: THREE.DoubleSide
    });
    const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 24, 1, true), coneMat);
    coneMesh.rotation.x = Math.PI;
    coneMesh.position.set(8.6, -3.7, 1.5);
    borewellGroup.add(coneMesh);
    registerInteractive(borewellGroup, 'BOREWELL_CONE');
    scene.add(borewellGroup);

    // 8. Community Talab Pond
    const talabGroup = new THREE.Group();
    const talabRim = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.8, 0.4, 16),
      new THREE.MeshStandardMaterial({ color: '#a16207' })
    );
    talabRim.position.set(0.2, 0.15, 0.2);
    talabGroup.add(talabRim);
    const talabWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.15, 0.35, 16),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.85 })
    );
    talabWater.position.set(0.2, 0.24, 0.2);
    talabGroup.add(talabWater);
    registerInteractive(talabGroup, 'VILLAGE_TALAB');
    scene.add(talabGroup);

    // 9. Panchayat Hall & Overhead Water Tank
    const panchayatGroup = new THREE.Group();
    const hall = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.6, 2.2),
      new THREE.MeshStandardMaterial({ color: '#fcd34d', roughness: 0.7 })
    );
    hall.position.set(8.6, 0.8, -1.6);
    panchayatGroup.add(hall);
    const tankBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 2.8, 8),
      new THREE.MeshStandardMaterial({ color: '#94a3b8' })
    );
    tankBase.position.set(10.5, 1.4, -1.6);
    panchayatGroup.add(tankBase);
    const overheadTank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 1.25, 16),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9' })
    );
    overheadTank.position.set(10.5, 3.0, -1.6);
    panchayatGroup.add(overheadTank);
    registerInteractive(panchayatGroup, 'PANCHAYAT_OHT');
    scene.add(panchayatGroup);

    // 10. Animated Percolation Particle Stream
    const particleCount = 160;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const cluster = i % 3;
      const cx = cluster === 0 ? -7.5 : cluster === 1 ? -1.5 : 7.0;
      const cz = cluster === 0 ? -2.0 : cluster === 1 ? -5.2 : -4.4;
      positions[i * 3] = cx + (Math.random() - 0.5) * 2.2;
      positions[i * 3 + 1] = -Math.random() * 5.2;
      positions[i * 3 + 2] = cz + (Math.random() - 0.5) * 2.2;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({ color: '#38bdf8', size: 0.18, transparent: true, opacity: 0.85 });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    sceneRefs.current = {
      scene,
      camera,
      controls,
      surfaceMat,
      vadoseMat,
      windowMat,
      ambientLight,
      sunLight,
      waterBlock,
      impoundedPool,
      percWater,
      floodSheet,
      coneMesh,
      talabWater,
      particles,
      particleGeo
    };

    cameraMoveRef.current = (preset) => {
      if (preset === 'OVERVIEW') {
        camera.position.set(18, 12, 20);
        controls.target.set(0, -1, 0);
      } else if (preset === 'AQUIFER') {
        camera.position.set(14, -2.5, 19);
        controls.target.set(0, -3.8, 0);
      } else if (preset === 'DAM') {
        camera.position.set(-14, 6, 8);
        controls.target.set(-7.0, 0, -2.0);
      } else if (preset === 'FARM') {
        camera.position.set(12, 7, 13);
        controls.target.set(1.5, 0, 4.5);
      }
      controls.update();
    };

    // Raycasting on click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const lid = hits[0].object.userData.landmarkId;
        if (lid && LANDMARK_CATALOG[lid]) {
          setSelectedLandmark(LANDMARK_CATALOG[lid]);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 60FPS Render Loop driven by live React refs
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const p = liveParamsRef.current;

      // Day / Night & X-Ray transitions
      scene.background.set(p.isNight ? '#04091a' : '#0f294a');
      scene.fog.color.set(p.isNight ? '#04091a' : '#0f294a');
      ambientLight.intensity = p.isNight ? 0.38 : 0.78;
      sunLight.intensity = p.isNight ? 0.4 : 1.45;
      sunLight.color.set(p.isNight ? '#93c5fd' : '#fffbeb');
      windowMat.emissiveIntensity = p.isNight ? 1.8 : 0.15;

      surfaceMat.opacity = p.xrayMode ? 0.24 : 0.92;
      vadoseMat.opacity = p.xrayMode ? 0.22 : 0.88;

      // Water Table Level (maps storagePct 10..95 -> scaleY & y)
      const normStor = Math.max(0.12, Math.min(0.98, p.storagePct / 100));
      waterBlock.scale.y = normStor;
      waterBlock.position.y = -6.6 + normStor * 1.9;
      talabWater.visible = p.storagePct > 18;
      talabWater.position.y = 0.08 + normStor * 0.2;

      // Structure visual state
      impoundedPool.visible = p.checkDamActive;
      percWater.visible = p.percTankActive;
      floodSheet.visible = !p.dripActive;

      // Cone of Depression scale responds to Stage of Extraction
      const stressScale = Math.max(0.35, Math.min(1.65, p.stageOfExtraction / 95));
      coneMesh.scale.set(stressScale, stressScale, stressScale);
      coneMesh.material.opacity = p.stageOfExtraction > 95 ? 0.55 : 0.28;

      // Percolation particle drop loop
      const posAttr = particleGeo.attributes.position;
      const dropSpeed = 0.02 + (p.rainfallMm / 1500) * 0.035;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i) - dropSpeed;
        if (y < -6.2) y = 0.15;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const applyPreset = (preset) => {
    setRainfallMm(preset.rainfallMm);
    setCheckDamActive(preset.checkDam);
    setDripActive(preset.drip);
    setPercTankActive(preset.percTank);
    setRwhActive(preset.rwh);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" /> Interactive WebGL Three.js Watershed Twin
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
            3D Village &amp; Subsurface Aquifer X-Ray Explorer
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setXrayMode((v) => !v)}
            className={`px-3 py-2 rounded-xl font-bold border flex items-center gap-1.5 ${
              xrayMode ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 text-slate-300 border-slate-800'
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> {xrayMode ? 'X-Ray Aquifer ON' : 'Surface Terrain Mode'}
          </button>
          <button
            type="button"
            onClick={() => setIsNight((v) => !v)}
            className="px-3 py-2 rounded-xl font-bold bg-slate-900 text-amber-300 border border-slate-800 flex items-center gap-1.5"
          >
            {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {isNight ? 'Night View' : 'Daylight View'}
          </button>
          <Link
            to="/hydro-lab"
            className="px-3 py-2 rounded-xl font-bold bg-slate-900 hover:bg-slate-800 text-teal-300 border border-slate-800 flex items-center gap-1.5"
          >
            Open 2D Hydro-Lab <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Regional Presets & Camera Views */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 font-semibold mr-1">Village Presets:</span>
          {REGIONAL_PRESETS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => applyPreset(pr)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 font-semibold"
            >
              {pr.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 font-semibold flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> Camera:</span>
          {[
            ['OVERVIEW', 'Full Village'],
            ['AQUIFER', 'Subsurface Water Table'],
            ['DAM', 'Check Dam Weir'],
            ['FARM', 'Drip vs Flood Plots']
          ].map(([key, lbl]) => (
            <button
              key={key}
              type="button"
              onClick={() => cameraMoveRef.current?.(key)}
              className="px-2.5 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 font-semibold"
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 3D Canvas Viewport */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
            {webglError ? (
              <div className="h-[520px] flex flex-col items-center justify-center p-8 text-center space-y-3">
                <AlertTriangle className="w-10 h-10 text-amber-400" />
                <h3 className="text-lg font-bold text-white">WebGL Context Unavailable</h3>
                <p className="text-xs text-slate-400 max-w-md">
                  Your current browser environment has hardware acceleration disabled. You can still adjust scenario parameters on the right or open the 2D Aquifer Cutaway in Hydro-Lab.
                </p>
              </div>
            ) : (
              <div ref={mountRef} className="w-full h-[520px] cursor-grab active:cursor-grabbing" />
            )}

            <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-slate-950/85 border border-slate-800 text-[11px] text-slate-300 pointer-events-none">
              Drag to Orbit • Scroll to Zoom • Click any 3D House, Check Dam, Pond, or Red Borewell to inspect
            </div>
          </div>

          {/* Live Backend Mass Balance Readout Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Aquifer Saturation</span>
              <div className="text-xl font-mono font-bold text-cyan-400 mt-0.5">{storagePct}%</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Stage of Extraction</span>
              <div className={`text-xl font-mono font-bold mt-0.5 ${stageOfExtraction > 100 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stageOfExtraction}%
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-slate-400">Total Recharge</span>
              <div className="text-xl font-mono font-bold text-teal-400 mt-0.5">
                {balanceData ? `${Math.round(balanceData.recharge.totalRechargeM3).toLocaleString()} m³` : '...'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-slate-400">CGWB Classification</span>
              <div className="text-sm font-mono font-bold text-amber-300 mt-1">{cgwbCategory}</div>
            </div>
          </div>
        </div>

        {/* Right Column: Intervention Toggles + Clicked Structure Inspector */}
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-400" /> Live Village Hydrological Controls
            </h3>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-300">Monsoon Rainfall</span>
                <span className="font-mono text-sky-400">{rainfallMm} mm</span>
              </div>
              <input
                type="range"
                min="250"
                max="1500"
                step="25"
                value={rainfallMm}
                onChange={(e) => setRainfallMm(Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </div>

            <div className="space-y-2 pt-1">
              {[
                ['Masonry Check Dam & Weir', checkDamActive, setCheckDamActive],
                ['Percolation Tank & Recharge Shaft', percTankActive, setPercTankActive],
                ['Rooftop Rainwater Harvesting (90 Homes)', rwhActive, setRwhActive],
                ['Switch Flood Sugarcane -> Drip Millets', dripActive, setDripActive]
              ].map(([label, val, setter]) => (
                <label key={label} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <span className="text-slate-200 font-medium">{label}</span>
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) => setter(e.target.checked)}
                    className="accent-teal-400 w-4 h-4"
                  />
                </label>
              ))}
            </div>
          </div>

          {selectedLandmark && (
            <div className="p-5 rounded-2xl bg-slate-900 border border-cyan-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-cyan-300">{selectedLandmark.category}</span>
                <CheckCircle2 className="w-4 h-4 text-teal-400" />
              </div>
              <h4 className="text-base font-bold text-white">{selectedLandmark.title}</h4>
              <p className="text-slate-300 leading-relaxed">{selectedLandmark.role}</p>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-teal-300">
                {selectedLandmark.metric}
              </div>
              <Link
                to={selectedLandmark.actionPath}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold flex items-center justify-center gap-1.5"
              >
                {selectedLandmark.actionLabel} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2">
            <Info className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
            <span>
              Interactive controls sync directly with <code>POST /api/v1/simulation/water-balance</code> to update aquifer volume, talab pond elevation, and the borewell cone of depression in real time.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
