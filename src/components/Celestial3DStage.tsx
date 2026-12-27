import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  FortuneDossier,
  OracleActiveFocus,
  OracleTimeHorizon,
  PlanetId,
  PlanetPosition,
} from '../types';
import { SynastryNarrativeReport } from '../services/fortuneNarrativeEngine';

interface Celestial3DStageProps {
  dossier: FortuneDossier;
  horizon: OracleTimeHorizon;
  activeFocus?: OracleActiveFocus;
  activeSynastry?: SynastryNarrativeReport | null;
  selectedPlanetId?: PlanetId | null;
  selectedHouseNum?: number | null;
  isThinking: boolean;
  onSelectPlanet: (planet: PlanetPosition | null) => void;
  onSelectHouse: (houseNum: number | null) => void;
  onWebGLUnsupported?: () => void;
}

const PLANET_VISUALS: Record<
  string,
  { color: number; emissive: number; radius: number; label: string }
> = {
  sun: { color: 0xfcd34d, emissive: 0xd97706, radius: 0.21, label: 'Güneş' },
  moon: { color: 0xe2e8f0, emissive: 0x64748b, radius: 0.16, label: 'Ay' },
  mercury: { color: 0x94a3b8, emissive: 0x475569, radius: 0.11, label: 'Merkür' },
  venus: { color: 0xf9a8d4, emissive: 0xbe185d, radius: 0.145, label: 'Venüs' },
  mars: { color: 0xef4444, emissive: 0x991b1b, radius: 0.14, label: 'Mars' },
  jupiter: { color: 0xfdba74, emissive: 0x9a3412, radius: 0.185, label: 'Jüpiter' },
  saturn: { color: 0xe5b869, emissive: 0x854d0e, radius: 0.165, label: 'Satürn' },
  uranus: { color: 0x67e8f9, emissive: 0x0e7490, radius: 0.135, label: 'Uranüs' },
  neptune: { color: 0x60a5fa, emissive: 0x1d4ed8, radius: 0.135, label: 'Neptün' },
  pluto: { color: 0xc084fc, emissive: 0x581c87, radius: 0.12, label: 'Plüton' },
  rahu: { color: 0x34d399, emissive: 0x065f46, radius: 0.13, label: 'K.Ay Düğümü' },
  ketu: { color: 0xfb7185, emissive: 0x881337, radius: 0.135, label: 'G.Ay Düğümü' },
};

const ZODIAC_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

function lonToAngleRad(lon: number, ascLon: number): number {
  // Pin Ascendant on left (-X axis = Math.PI), counter-clockwise celestial progression
  const deg = 180 - (lon - ascLon);
  return (deg * Math.PI) / 180;
}

function createZodiacDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle metallic obsidian band
  const grad = ctx.createRadialGradient(cx, cy, 340, cx, cy, 505);
  grad.addColorStop(0, 'rgba(13, 17, 26, 0.92)');
  grad.addColorStop(0.75, 'rgba(20, 27, 42, 0.95)');
  grad.addColorStop(1, 'rgba(212, 163, 89, 0.25)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 505, 0, Math.PI * 2);
  ctx.arc(cx, cy, 345, 0, Math.PI * 2, true);
  ctx.fill();

  // Concentric brass hairlines
  ctx.strokeStyle = 'rgba(212, 163, 89, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 498, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(212, 163, 89, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 354, 0, Math.PI * 2);
  ctx.stroke();

  // 72 Fine ticks + 12 zodiac divisions
  for (let i = 0; i < 72; i++) {
    const angle = (i * 5 * Math.PI) / 180;
    const isMajor = i % 6 === 0;
    const r1 = isMajor ? 354 : 476;
    const r2 = 498;
    ctx.strokeStyle = isMajor ? 'rgba(246, 227, 188, 0.72)' : 'rgba(212, 163, 89, 0.28)';
    ctx.lineWidth = isMajor ? 2.6 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
    ctx.stroke();
  }

  // Zodiac glyphs around ring (Aries 0° starts at angle 0 before group rotation)
  ctx.font = 'bold 42px "Segoe UI Symbol", "Apple Color Emoji", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const midAngle = -((i * 30 + 15) * Math.PI) / 180;
    const tx = cx + Math.cos(midAngle) * 425;
    const ty = cy + Math.sin(midAngle) * 425;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(midAngle + Math.PI / 2);
    ctx.fillStyle = 'rgba(246, 227, 188, 0.9)';
    ctx.fillText(ZODIAC_GLYPHS[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
  grad.addColorStop(0.3, 'rgba(229, 184, 105, 0.45)');
  grad.addColorStop(1, 'rgba(212, 163, 89, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabelSprite(text: string, colorHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '600 22px "Plus Jakarta Sans", Georgia, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(22, 25, 44, 0.88)';
  const metrics = ctx.measureText(text);
  const w = Math.min(242, metrics.width + 24);
  const x = (256 - w) / 2;
  ctx.beginPath();
  ctx.roundRect(x, 12, w, 40, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(223, 160, 36, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = colorHex;
  ctx.fillText(text, 128, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.22, 0.305, 1);
  return sprite;
}

export const Celestial3DStage: React.FC<Celestial3DStageProps> = ({
  dossier,
  horizon,
  activeFocus,
  activeSynastry,
  selectedPlanetId,
  selectedHouseNum,
  isThinking,
  onSelectPlanet,
  onSelectHouse,
  onWebGLUnsupported,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest callbacks in refs so scene doesn't rebuild on callback identity changes
  const onSelectPlanetRef = useRef(onSelectPlanet);
  const onSelectHouseRef = useRef(onSelectHouse);
  const onFallbackRef = useRef(onWebGLUnsupported);
  onSelectPlanetRef.current = onSelectPlanet;
  onSelectHouseRef.current = onSelectHouse;
  onFallbackRef.current = onWebGLUnsupported;

  const isThinkingRef = useRef(isThinking);
  isThinkingRef.current = isThinking;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallbackRef.current?.();
      return;
    }

    const gl = renderer.getContext();
    let isSoftwareGL = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGL = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(unmasked);
    } catch {
      isSoftwareGL = false;
    }

    renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x16192c, 1);

    container.innerHTML = '';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    const isNarrowViewport = width < 380;
    camera.position.set(0, isNarrowViewport ? 8.3 : 7.6, isNarrowViewport ? 9.6 : 8.6);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 6.0;
    controls.maxDistance = 18.0;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.15;

    // Resource tracker for full unmount cleanup
    const disposables: { dispose: () => void }[] = [envTarget, pmrem];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Lighting
    const ambient = new THREE.AmbientLight(0x2a354d, 1.3);
    scene.add(ambient);

    const centerSunLight = new THREE.PointLight(0xf6e3bc, 3.2, 18, 1.6);
    centerSunLight.position.set(0, 1.4, 0);
    scene.add(centerSunLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 1.5);
    rimLight.position.set(-5, 6, -4);
    scene.add(rimLight);

    const keyLight = new THREE.DirectionalLight(0xfde68a, 1.8);
    keyLight.position.set(6, 8, 5);
    scene.add(keyLight);

    // Subtle deep background stars
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 14 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = track(
      new THREE.PointsMaterial({ color: 0xe5b869, size: 0.09, transparent: true, opacity: 0.55 })
    );
    scene.add(new THREE.Points(starGeo, starMat));

    // Main Astrolabe Root
    const astrolabe = new THREE.Group();
    scene.add(astrolabe);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const glowTex = track(createGlowTexture());
    const dialTex = track(createZodiacDialTexture(maxAniso));

    // Brass Outer Bezel Ring
    const outerRingGeo = track(new THREE.TorusGeometry(4.32, 0.065, 16, 128));
    const brassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd4a359,
        metalness: 0.88,
        roughness: 0.24,
      })
    );
    const outerRing = new THREE.Mesh(outerRingGeo, brassMat);
    outerRing.rotation.x = Math.PI / 2;
    astrolabe.add(outerRing);

    const midRingGeo = track(new THREE.TorusGeometry(3.22, 0.032, 12, 108));
    const midRing = new THREE.Mesh(midRingGeo, brassMat);
    midRing.rotation.x = Math.PI / 2;
    astrolabe.add(midRing);

    const innerRingGeo = track(new THREE.TorusGeometry(1.75, 0.028, 12, 96));
    const innerRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.78,
        roughness: 0.32,
      })
    );
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI / 2;
    astrolabe.add(innerRing);

    // Zodiac Dial Disc aligned to Ascendant
    const ascLon = dossier.westernChart.ascendant.tropicalLongitude;
    const dialGeo = track(new THREE.RingGeometry(3.25, 4.3, 96));
    const dialMat = track(
      new THREE.MeshStandardMaterial({
        map: dialTex,
        transparent: true,
        roughness: 0.45,
        metalness: 0.35,
        side: THREE.DoubleSide,
      })
    );
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.rotation.x = -Math.PI / 2;
    // Rotate dial so tropical 0° Aries aligns with lonToAngleRad(0, ascLon)
    dialMesh.rotation.z = lonToAngleRad(0, ascLon);
    astrolabe.add(dialMesh);

    // Center Levitating Mystic Crystal Sphere & Counter-Rotating Armillary Rings
    const coreGroup = new THREE.Group();
    coreGroup.position.y = 0.36;
    astrolabe.add(coreGroup);

    const innerNebulaGeo = track(new THREE.IcosahedronGeometry(0.24, 2));
    const innerNebulaMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf6e3bc,
        emissive: 0xd4a359,
        emissiveIntensity: 0.95,
        metalness: 0.4,
        roughness: 0.2,
        wireframe: true,
      })
    );
    const coreMesh = new THREE.Mesh(innerNebulaGeo, innerNebulaMat);
    coreGroup.add(coreMesh);

    const crystalGeo = track(new THREE.SphereGeometry(0.46, 32, 32));
    const crystalMat = track(
      isSoftwareGL
        ? new THREE.MeshStandardMaterial({
            color: 0xe5b869,
            emissive: 0x3b2764,
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.48,
            metalness: 0.3,
            roughness: 0.15,
          })
        : new THREE.MeshPhysicalMaterial({
            color: 0xfef3c7,
            emissive: 0x4c1d95,
            emissiveIntensity: 0.25,
            transmission: 0.72,
            transparent: true,
            opacity: 0.88,
            roughness: 0.08,
            metalness: 0.05,
            ior: 1.45,
            thickness: 0.85,
          })
    );
    const crystalOrb = new THREE.Mesh(crystalGeo, crystalMat);
    coreGroup.add(crystalOrb);

    const armillaryGeo1 = track(new THREE.TorusGeometry(0.68, 0.016, 12, 72));
    const armillaryMat1 = track(
      new THREE.MeshStandardMaterial({
        color: 0xe5b869,
        emissive: 0x78350f,
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.22,
      })
    );
    const armillaryRing1 = new THREE.Mesh(armillaryGeo1, armillaryMat1);
    armillaryRing1.rotation.x = Math.PI * 0.32;
    coreGroup.add(armillaryRing1);

    const armillaryGeo2 = track(new THREE.TorusGeometry(0.84, 0.012, 12, 72));
    const armillaryMat2 = track(
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x581c87,
        emissiveIntensity: 0.4,
        metalness: 0.85,
        roughness: 0.25,
      })
    );
    const armillaryRing2 = new THREE.Mesh(armillaryGeo2, armillaryMat2);
    armillaryRing2.rotation.y = Math.PI * 0.42;
    armillaryRing2.rotation.x = -Math.PI * 0.25;
    coreGroup.add(armillaryRing2);

    const coreHalo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xf6e3bc,
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    coreHalo.scale.set(2.8, 2.8, 1);
    coreGroup.add(coreHalo);

    // Subtle Ascending Mystical Ember Motes
    const moteCount = 64;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 0.6 + Math.random() * 3.8;
      motePos[i * 3] = Math.cos(a) * rad;
      motePos[i * 3 + 1] = 0.1 + Math.random() * 2.1;
      motePos[i * 3 + 2] = Math.sin(a) * rad;
    }
    const moteGeo = track(new THREE.BufferGeometry());
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = track(
      new THREE.PointsMaterial({
        color: 0xf6e3bc,
        size: 0.065,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const mysticMotes = new THREE.Points(moteGeo, moteMat);
    astrolabe.add(mysticMotes);

    // Determine highlighted houses & planets
    const highlightedHouses = selectedHouseNum
      ? [selectedHouseNum]
      : activeFocus?.houseNumbers && activeFocus.houseNumbers.length > 0
      ? activeFocus.houseNumbers
      : horizon === 'karma'
      ? [dossier.karmicProfile.southNodeHouse, dossier.karmicProfile.saturnHouse]
      : horizon === 'love'
      ? [5, 7, 8]
      : horizon === 'career'
      ? [2, 6, 10]
      : [1, 10];

    const highlightedPlanets = selectedPlanetId
      ? [selectedPlanetId]
      : activeFocus?.planetIds && activeFocus.planetIds.length > 0
      ? activeFocus.planetIds
      : horizon === 'karma'
      ? ['ketu', 'saturn', 'rahu']
      : horizon === 'love'
      ? ['venus', 'moon', 'mars']
      : horizon === 'career'
      ? ['sun', 'saturn', 'jupiter']
      : ['sun', 'moon', 'saturn'];

    const interactiveObjects: THREE.Object3D[] = [];

    // Build 12 3D House Sectors
    const houses = dossier.westernChart.houses;
    houses.forEach((cusp, idx) => {
      const nextCusp = houses[(idx + 1) % 12];
      const aStart = lonToAngleRad(cusp.tropicalLongitude, ascLon);
      const aEnd = lonToAngleRad(nextCusp.tropicalLongitude, ascLon);

      // Because lonToAngleRad decreases with increasing longitude, sweep from aEnd to aStart
      let sweep = (aStart - aEnd + Math.PI * 2) % (Math.PI * 2);
      if (sweep < 0.05) sweep = Math.PI / 6;

      const shape = new THREE.Shape();
      const rIn = 1.77;
      const rOut = 3.2;
      shape.absarc(0, 0, rOut, aEnd, aEnd + sweep, false);
      shape.absarc(0, 0, rIn, aEnd + sweep, aEnd, true);
      shape.closePath();

      const strength = dossier.houseStrengths.find((h) => h.house === cusp.house);
      const isHighlighted = highlightedHouses.includes(cusp.house);
      const isFragile = strength?.band === 'Kırılgan';

      const sectorColor = isHighlighted
        ? isFragile
          ? 0xe06d53
          : 0xd4a359
        : isFragile
        ? 0x7f1d1d
        : 0x161f32;

      const sectorGeo = track(new THREE.ShapeGeometry(shape, 24));
      const sectorMat = track(
        new THREE.MeshStandardMaterial({
          color: sectorColor,
          emissive: isHighlighted ? sectorColor : 0x000000,
          emissiveIntensity: isHighlighted ? 0.32 : 0.05,
          transparent: true,
          opacity: isHighlighted ? 0.42 : 0.24,
          roughness: 0.65,
          metalness: 0.2,
          side: THREE.DoubleSide,
        })
      );

      const sectorMesh = new THREE.Mesh(sectorGeo, sectorMat);
      sectorMesh.rotation.x = -Math.PI / 2;
      sectorMesh.position.y = isHighlighted ? 0.025 : 0.005;
      sectorMesh.userData = { kind: 'house', houseNum: cusp.house };
      astrolabe.add(sectorMesh);
      interactiveObjects.push(sectorMesh);

      // Spoke line
      const spokePts = [
        new THREE.Vector3(Math.cos(aStart) * rIn, 0.03, -Math.sin(aStart) * rIn),
        new THREE.Vector3(Math.cos(aStart) * rOut, 0.03, -Math.sin(aStart) * rOut),
      ];
      const spokeGeo = track(new THREE.BufferGeometry().setFromPoints(spokePts));
      const isCardinal = [1, 4, 7, 10].includes(cusp.house);
      const spokeMat = track(
        new THREE.LineBasicMaterial({
          color: isCardinal ? 0xe5b869 : 0x334155,
          transparent: true,
          opacity: isCardinal ? 0.85 : 0.45,
        })
      );
      astrolabe.add(new THREE.Line(spokeGeo, spokeMat));
    });

    // Natal Planets on Inner Track (with smart angular separation)
    const natalPlanets = dossier.westernChart.planets.filter((p) => p.id !== 'chiron');
    const natalWorldPos = new Map<string, THREE.Vector3>();
    const animatedPlanets: { mesh: THREE.Object3D; baseY: number; phase: number; speed: number }[] = [];

    natalPlanets.forEach((planet, idx) => {
      const angle = lonToAngleRad(planet.tropicalLongitude, ascLon);
      // Stagger radius gently when multiple planets cluster within 12 deg
      const clusterOffset = ((idx % 3) - 1) * 0.22;
      const orbitR = 2.48 + clusterOffset;
      const px = Math.cos(angle) * orbitR;
      const pz = -Math.sin(angle) * orbitR;
      const py = 0.24 + (idx % 2) * 0.08;

      const pos = new THREE.Vector3(px, py, pz);
      natalWorldPos.set(planet.id, pos);

      const spec = PLANET_VISUALS[planet.id] || {
        color: 0xe5b869,
        emissive: 0x78350f,
        radius: 0.13,
        label: planet.nameTr,
      };
      const isHighlighted = highlightedPlanets.includes(planet.id);
      const isKarmicNode = planet.id === 'ketu' || planet.id === 'rahu';

      const planetGroup = new THREE.Group();
      planetGroup.position.copy(pos);

      const geom = isKarmicNode
        ? track(new THREE.OctahedronGeometry(spec.radius * (isHighlighted ? 1.25 : 1.05), 0))
        : track(new THREE.SphereGeometry(spec.radius * (isHighlighted ? 1.22 : 1), 24, 24));

      const mat = track(
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.emissive,
          emissiveIntensity: isHighlighted ? 0.85 : 0.38,
          metalness: isKarmicNode ? 0.65 : 0.35,
          roughness: 0.28,
        })
      );
      const sphereMesh = new THREE.Mesh(geom, mat);
      sphereMesh.userData = { kind: 'planet', planet };
      planetGroup.add(sphereMesh);
      interactiveObjects.push(sphereMesh);

      // Saturn's iconic 3D rings!
      if (planet.id === 'saturn') {
        const satRingGeo = track(new THREE.RingGeometry(0.24, 0.38, 36));
        const satRingMat = track(
          new THREE.MeshStandardMaterial({
            color: 0xf6e3bc,
            emissive: 0x92400e,
            emissiveIntensity: 0.3,
            metalness: 0.7,
            roughness: 0.35,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.88,
          })
        );
        const satRing = new THREE.Mesh(satRingGeo, satRingMat);
        satRing.rotation.x = Math.PI * 0.36;
        satRing.rotation.y = 0.35;
        planetGroup.add(satRing);
      }

      if (isHighlighted || planet.id === 'sun' || planet.id === 'ketu' || planet.id === 'saturn') {
        const halo = new THREE.Sprite(
          track(
            new THREE.SpriteMaterial({
              map: glowTex,
              color: spec.color,
              transparent: true,
              opacity: isHighlighted ? 0.72 : 0.36,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        );
        const s = isHighlighted ? 0.95 : 0.65;
        halo.scale.set(s, s, 1);
        planetGroup.add(halo);
      }

      // Label for highlighted planets, luminaries, Saturn, and Nodes
      if (
        isHighlighted ||
        ['sun', 'moon', 'saturn', 'ketu', 'venus', 'mars'].includes(planet.id)
      ) {
        const sprite = createLabelSprite(
          `${planet.glyph} ${spec.label}`,
          isHighlighted ? '#F6E3BC' : '#CBD5E1'
        );
        track(sprite.material as THREE.SpriteMaterial);
        if ((sprite.material as THREE.SpriteMaterial).map) {
          track((sprite.material as THREE.SpriteMaterial).map!);
        }
        sprite.position.set(0, spec.radius + 0.24, 0);
        planetGroup.add(sprite);
      }

      astrolabe.add(planetGroup);
      animatedPlanets.push({
        mesh: planetGroup,
        baseY: py,
        phase: idx * 0.85,
        speed: isKarmicNode ? 1.4 : 0.7,
      });
    });

    // Arched 3D Aspect Energy Bridges (Natal Aspects OR Cross-Synastry Aspects)
    if (activeSynastry) {
      // Render Person B's Planets on Outer Orbit Ring (R = 3.75) + Cross Aspect 3D Arcs
      const partnerPlanets = activeSynastry.rawResult.personBChart.planets.filter(
        (p) => p.id !== 'chiron'
      );
      const partnerWorldPos = new Map<string, THREE.Vector3>();

      partnerPlanets.forEach((pB, idx) => {
        const angle = lonToAngleRad(pB.tropicalLongitude, ascLon);
        const r = 3.72 + ((idx % 2) * 0.16 - 0.08);
        const posB = new THREE.Vector3(Math.cos(angle) * r, 0.32, -Math.sin(angle) * r);
        partnerWorldPos.set(pB.id, posB);

        const pBGeo = track(new THREE.SphereGeometry(0.115, 18, 18));
        const pBMat = track(
          new THREE.MeshStandardMaterial({
            color: 0xf472b6,
            emissive: 0x9d174d,
            emissiveIntensity: 0.6,
            metalness: 0.4,
            roughness: 0.25,
          })
        );
        const meshB = new THREE.Mesh(pBGeo, pBMat);
        meshB.position.copy(posB);
        astrolabe.add(meshB);

        if (['sun', 'moon', 'venus', 'mars', 'saturn'].includes(pB.id)) {
          const sprite = createLabelSprite(
            `${pB.glyph} ${activeSynastry.personBName.split(' ')[0]}`,
            '#FBCFE8'
          );
          track(sprite.material as THREE.SpriteMaterial);
          if ((sprite.material as THREE.SpriteMaterial).map) {
            track((sprite.material as THREE.SpriteMaterial).map!);
          }
          sprite.position.set(posB.x, posB.y + 0.26, posB.z);
          astrolabe.add(sprite);
        }
      });

      // Cross-aspects glowing 3D arches between A & B
      activeSynastry.rawResult.crossAspects.slice(0, 12).forEach((asp) => {
        const pA = natalWorldPos.get(asp.personAPlanet.id);
        const pB = partnerWorldPos.get(asp.personBPlanet.id);
        if (!pA || !pB) return;

        const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
        mid.y += asp.isKarmic ? 1.45 : asp.nature === 'Zorlayıcı' ? 1.1 : 0.78;

        const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
        const tubeGeo = track(
          new THREE.TubeGeometry(curve, 28, asp.isKarmic ? 0.022 : 0.015, 8, false)
        );
        const arcColor = asp.isKarmic
          ? 0xc084fc
          : asp.nature === 'Zorlayıcı'
          ? 0xf43f5e
          : 0x34d399;

        const tubeMat = track(
          new THREE.MeshBasicMaterial({
            color: arcColor,
            transparent: true,
            opacity: asp.isKarmic ? 0.92 : 0.68,
          })
        );
        astrolabe.add(new THREE.Mesh(tubeGeo, tubeMat));
      });
    } else {
      // Standard Mode: Natal Aspect Arches + Today's Outer Sky Transits
      dossier.westernChart.aspects.slice(0, 10).forEach((asp) => {
        const p1 = natalWorldPos.get(asp.planet1.id);
        const p2 = natalWorldPos.get(asp.planet2.id);
        if (!p1 || !p2) return;

        const isActive =
          highlightedPlanets.includes(asp.planet1.id) ||
          highlightedPlanets.includes(asp.planet2.id);

        const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        mid.y += isActive ? 0.92 : 0.5;

        const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
        const tubeGeo = track(
          new THREE.TubeGeometry(curve, 24, isActive ? 0.019 : 0.01, 6, false)
        );
        const arcColor =
          asp.nature === 'Zorlayıcı'
            ? 0xe06d53
            : asp.nature === 'Uyumlu'
            ? 0x4ea885
            : 0xf6e3bc;

        const tubeMat = track(
          new THREE.MeshBasicMaterial({
            color: arcColor,
            transparent: true,
            opacity: isActive ? 0.88 : 0.34,
          })
        );
        astrolabe.add(new THREE.Mesh(tubeGeo, tubeMat));
      });

      // Today's Real Sky Transits on Outer Track (R = 3.78)
      dossier.todayTransits.slice(0, 7).forEach((tr, idx) => {
        const angle = lonToAngleRad(tr.tropicalLongitude, ascLon);
        const tx = Math.cos(angle) * 3.78;
        const tz = -Math.sin(angle) * 3.78;
        const trGeo = track(new THREE.SphereGeometry(0.085, 14, 14));
        const trMat = track(
          new THREE.MeshStandardMaterial({
            color: 0xcbd5e1,
            emissive: 0x334155,
            emissiveIntensity: 0.45,
            metalness: 0.6,
            roughness: 0.3,
          })
        );
        const trMesh = new THREE.Mesh(trGeo, trMat);
        trMesh.position.set(tx, 0.16, tz);
        astrolabe.add(trMesh);
        animatedPlanets.push({
          mesh: trMesh,
          baseY: 0.16,
          phase: idx * 1.1,
          speed: 0.5,
        });
      });
    }

    // Raycaster for crisp Planet & House selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getHit = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(interactiveObjects, false)[0] || null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = getHit(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // Ignore orbit drags
      const hit = getHit(e.clientX, e.clientY);
      if (!hit) return;
      const data = hit.object.userData;
      if (data.kind === 'planet' && data.planet) {
        onSelectHouseRef.current(null);
        onSelectPlanetRef.current(data.planet as PlanetPosition);
      } else if (data.kind === 'house' && typeof data.houseNum === 'number') {
        onSelectPlanetRef.current(null);
        onSelectHouseRef.current(data.houseNum as number);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(240, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop respecting prefers-reduced-motion & software WebGL throttling
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;
    const clock = new THREE.Clock();

    const stepScene = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      const thinkingBoost = isThinkingRef.current ? 1.85 : 1;

      if (!prefersReduced) {
        astrolabe.rotation.y += 0.0014 * thinkingBoost;
        coreGroup.position.y = 0.36 + Math.sin(elapsed * 1.4) * 0.06;
        coreMesh.rotation.y += 0.015 * thinkingBoost;
        coreMesh.rotation.x = Math.sin(elapsed * 0.8) * 0.24;
        armillaryRing1.rotation.z += 0.007 * thinkingBoost;
        armillaryRing1.rotation.y += 0.004 * thinkingBoost;
        armillaryRing2.rotation.x -= 0.006 * thinkingBoost;
        armillaryRing2.rotation.z -= 0.005 * thinkingBoost;
        mysticMotes.rotation.y -= 0.0018 * thinkingBoost;

        for (let i = 0; i < animatedPlanets.length; i++) {
          const item = animatedPlanets[i];
          item.mesh.position.y =
            item.baseY + Math.sin(elapsed * 1.3 * item.speed + item.phase) * 0.035;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGL) {
        timeoutId = setTimeout(() => {
          stepScene();
          scheduleNext();
        }, 80);
      } else {
        rafId = requestAnimationFrame(() => {
          stepScene();
          scheduleNext();
        });
      }
    };

    stepScene();
    if (!prefersReduced) {
      scheduleNext();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [dossier, horizon, activeFocus, activeSynastry, selectedPlanetId, selectedHouseNum]);

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#16192C] text-[13px] text-[#FAF4E6] p-6 text-center">
        3D gökyüzü sahnesi yeniden başlatılıyor...
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full relative select-none" />;
};
