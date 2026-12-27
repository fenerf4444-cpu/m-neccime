import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { FortuneDossier, PlanetId, PlanetPosition } from '../../types';
import { getHouseForLongitude, getPlanetLongitude, normalizeDegrees } from '../../services/astronomyEngine';
import { contactsAt } from '../../services/analysis/monthCycles';
import { DAY_MS, jdOf, signedArc } from '../../services/analysis/skyContacts';
import { SKY_NAMES, type SkyPlanet } from '../../services/personalSignalEngine';
import type { SynastryNarrativeReport } from '../../services/fortuneNarrativeEngine';
import { PLATE, paintPlate, plateAngle } from './chartPlate';
import cloudsMap from '../../assets/planets/planet-clouds.webp';
import earthMap from '../../assets/planets/planet-earth.webp';
import jupiterMap from '../../assets/planets/planet-jupiter.webp';
import marsMap from '../../assets/planets/planet-mars.webp';
import mercuryMap from '../../assets/planets/planet-mercury.webp';
import moonMap from '../../assets/planets/planet-moon.webp';
import neptuneMap from '../../assets/planets/planet-neptune.webp';
import plutoMap from '../../assets/planets/planet-pluto.webp';
import saturnMap from '../../assets/planets/planet-saturn.webp';
import saturnRingMap from '../../assets/planets/planet-saturn-ring.webp';
import starsMap from '../../assets/planets/planet-stars.webp';
import sunMap from '../../assets/planets/planet-sun.webp';
import uranusMap from '../../assets/planets/planet-uranus.webp';
import venusMap from '../../assets/planets/planet-venus.webp';

/**
 * The birth chart as a brass astrolabe: the Earth in the middle, the houses and birth planets
 * engraved around it, and outside the zodiac the planets of the chosen day. Every angle is the
 * calculated ecliptic longitude; only sizes and distances are drawn for the eye.
 */

const SKY_IDS: SkyPlanet[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

/** `shade` darkens the brightest surfaces, so that their bands stay visible in the light. */
const LOOK: Record<SkyPlanet, { map: string; size: number; glow: number; tilt: number; shade: number }> = {
  sun: { map: sunMap, size: 0.31, glow: 0xffc46b, tilt: 0.12, shade: 0xffffff },
  moon: { map: moonMap, size: 0.22, glow: 0xcfd8ea, tilt: 0.03, shade: 0xb4b4b4 },
  mercury: { map: mercuryMap, size: 0.18, glow: 0xb9b2a6, tilt: 0, shade: 0xc8c8c8 },
  venus: { map: venusMap, size: 0.21, glow: 0xf2dcae, tilt: 0.05, shade: 0xa89c86 },
  mars: { map: marsMap, size: 0.2, glow: 0xe08a5c, tilt: 0.44, shade: 0xe0e0e0 },
  jupiter: { map: jupiterMap, size: 0.29, glow: 0xe6c7a2, tilt: 0.05, shade: 0x94887c },
  saturn: { map: saturnMap, size: 0.23, glow: 0xe8d3a0, tilt: 0.47, shade: 0xa09478 },
  uranus: { map: uranusMap, size: 0.21, glow: 0x9fdbe2, tilt: 1.7, shade: 0x8fa6aa },
  neptune: { map: neptuneMap, size: 0.21, glow: 0x6f9df0, tilt: 0.49, shade: 0xe8e8e8 },
  pluto: { map: plutoMap, size: 0.165, glow: 0xd8bfa4, tilt: 0.3, shade: 0xc8c8c8 },
};

const NATURE_COLOR: Record<string, number> = { Uyumlu: 0x2aa39a, Zorlayıcı: 0xdb7f45, Nötr: 0xd4af37 };
const KIND_COLOR = { soft: 0x2aa39a, hard: 0xdb7f45, conj: 0xf2d680 };
const SKY_LANES = [4.12, 4.34, 4.56, 4.78, 5];
const REACH = 5.1;
const MOVE_SECONDS = 1.1;

export interface SceneHandlers {
  onPlanet: (planet: PlanetPosition) => void;
  onHouse: (house: number) => void;
  onSkyPlanet: (id: PlanetId) => void;
  onContext: (lost: boolean) => void;
}

interface Label {
  el: HTMLSpanElement;
  target: THREE.Object3D;
  lift: number;
  rank: number;
  width: number;
}

const at = (angle: number, radius: number, y = 0) => new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);

const BEAM_VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** Light that runs from the planet in the sky to the birth planet it touches. */
const BEAM_FRAGMENT = `
  uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
  void main(){
    float run = fract(vUv.x * 1.5 - uTime * 0.45);
    float pulse = smoothstep(0.0, 0.5, run) * (1.0 - smoothstep(0.5, 0.62, run));
    float ends = smoothstep(0.0, 0.06, vUv.x) * smoothstep(0.0, 0.06, 1.0 - vUv.x);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), pulse * 0.55), (0.42 + pulse * 0.58) * ends);
  }`;
const RIM_VERTEX = `varying vec3 vN; varying vec3 vV;
  void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`;
/** A thin haze on the outline of a planet, as an atmosphere looks from space. */
const RIM_FRAGMENT = `uniform vec3 uColor; uniform float uPower; varying vec3 vN; varying vec3 vV;
  void main(){ float f = pow(1.0 - abs(dot(vN, vV)), uPower); gl_FragColor = vec4(uColor, f * 0.85); }`;

function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,255,255,0.9)');
  fade.addColorStop(0.25, 'rgba(255,255,255,0.32)');
  fade.addColorStop(0.6, 'rgba(255,255,255,0.07)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** Frees what a group owns. Shared shapes, maps and materials are marked and stay. */
function clear(group: THREE.Object3D) {
  group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry && !mesh.geometry.userData.shared) mesh.geometry.dispose();
    for (const m of [mesh.material ?? []].flat()) if (!m.userData.shared) m.dispose();
  });
  group.clear();
}

export class ChartScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  private controls: OrbitControls;
  private root = new THREE.Group();
  private houseGroup = new THREE.Group();
  private natalGroup = new THREE.Group();
  private aspectGroup = new THREE.Group();
  private skyGroup = new THREE.Group();
  private trailGroup = new THREE.Group();
  private beamGroup = new THREE.Group();
  private plate: THREE.Mesh<THREE.CircleGeometry, THREE.MeshStandardMaterial>;
  private sunLight = new THREE.DirectionalLight(0xfff1d6, 1.5);
  private earth = new THREE.Group();
  private clouds!: THREE.Mesh;

  private sphere = new THREE.SphereGeometry(1, 48, 32);
  private touchSphere = new THREE.SphereGeometry(0.36, 8, 6);
  private touchMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  private glow = glowTexture();
  private loader = new THREE.TextureLoader();
  private surfaces = new Map<string, THREE.Material>();
  private spinning: THREE.Object3D[] = [];
  private targets: THREE.Object3D[] = [];
  private natalAt = new Map<string, THREE.Vector3>();
  private skyAt = new Map<string, { node: THREE.Group; radius: number; y: number; longitude: number; from: number; to: number }>();
  private labels: Label[] = [];
  private beamTime = { value: 0 };

  private dossier: FortuneDossier | null = null;
  private partner: SynastryNarrativeReport | null = null;
  private lit = { planets: [] as string[], houses: [] as number[] };
  private skyMs = Date.now();
  private month: { start: Date; end: Date } | null = null;
  private turn = 0;
  private moveStart = -1;
  private cameraMove: { from: THREE.Vector3; to: THREE.Vector3; start: number; seconds: number } | null = null;

  private drawnAt = performance.now();
  private time = 0;
  private frame = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private onScreen = true;
  private disposed = false;
  private slowFrames = 0;
  private software = false;
  private observers: { disconnect: () => void }[] = [];
  private pressed = { x: 0, y: 0 };

  /** Throws when the device cannot draw WebGL. */
  constructor(
    private container: HTMLElement,
    private labelLayer: HTMLElement,
    private handlers: SceneHandlers,
    private still: boolean
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = this.renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    this.software = /SwiftShader|llvmpipe|Software|Basic Render/i.test(info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '');
    this.renderer.setPixelRatio(this.software ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setClearColor(0x050912, 1);
    for (const shape of [this.sphere, this.touchSphere]) shape.userData.shared = true;
    this.touchMaterial.userData.shared = true;
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.7;
    this.controls.minPolarAngle = 0.02;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    // A vertical swipe scrolls the page; a sideways one turns the chart.
    canvas.style.touchAction = 'pan-y';

    this.plate = new THREE.Mesh(
      new THREE.CircleGeometry(PLATE.edge, 128),
      new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.25, emissive: 0xffffff, emissiveIntensity: 0.42 })
    );
    this.plate.rotation.x = -Math.PI / 2;
    this.buildFrame();
    this.scene.add(this.root);
    this.root.add(this.plate, this.houseGroup, this.aspectGroup, this.natalGroup, this.trailGroup, this.skyGroup, this.beamGroup);

    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointermove', this.onHover);
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    document.addEventListener('visibilitychange', this.wake);
    this.controls.addEventListener('change', this.wake);
    this.controls.addEventListener('start', () => (this.cameraMove = null));

    const resize = new ResizeObserver(() => this.resize());
    resize.observe(container);
    const seen = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.wake();
    });
    seen.observe(container);
    this.observers.push(resize, seen);
    this.resize();
    this.view('tilt', true);
  }

  // ---------------------------------------------------------------- fixed parts

  private texture(url: string, color = true): THREE.Texture {
    const map = this.loader.load(url, this.wake);
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }

  private buildFrame() {
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9ad55, metalness: 1, roughness: 0.24 });
    const ring = (radius: number, width: number, height: number, y: number) => {
      const profile = [
        [-width, 0], [-width * 0.72, height], [width * 0.72, height], [width, 0], [width * 0.9, -height * 0.6], [-width * 0.9, -height * 0.6], [-width, 0],
      ].map(([x, h]) => new THREE.Vector2(radius + x, h));
      const mesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 160), gold);
      mesh.position.y = y;
      this.root.add(mesh);
    };
    ring(PLATE.edge, 0.085, 0.1, 0);
    ring(PLATE.houseOuter + 0.035, 0.035, 0.045, 0);
    ring(PLATE.core, 0.03, 0.045, 0);

    // The space around the plate where the planets of the day move
    const field = new THREE.Mesh(
      new THREE.RingGeometry(PLATE.edge, REACH, 128),
      new THREE.MeshBasicMaterial({ color: 0x14213f, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
    );
    field.rotation.x = -Math.PI / 2;
    field.position.y = -0.05;
    this.root.add(field);
    const lane = new THREE.LineBasicMaterial({ color: 0x8fa6d8, transparent: true, opacity: 0.2 });
    for (const radius of SKY_LANES) {
      const points = Array.from({ length: 161 }, (_, i) => at((i / 160) * Math.PI * 2, radius, -0.03));
      this.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lane));
    }

    const stars = new THREE.Mesh(
      new THREE.SphereGeometry(60, 48, 32),
      new THREE.MeshBasicMaterial({ map: this.texture(starsMap), side: THREE.BackSide, color: new THREE.Color(0.9, 1, 1.4), depthWrite: false })
    );
    stars.rotation.set(0.5, 1.2, 0.35);
    this.scene.add(stars);
    // Pin-sharp stars in front of the soft photograph
    const points = Array.from({ length: 700 }, () => new THREE.Vector3().randomDirection().multiplyScalar(50));
    this.scene.add(
      new THREE.Points(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6 * this.renderer.getPixelRatio(), map: this.glow, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false })
      )
    );

    this.scene.add(new THREE.HemisphereLight(0xb8c8ee, 0x1a1f35, 0.35));
    const front = new THREE.DirectionalLight(0xffffff, 0.75);
    front.position.set(1.5, 7, 8);
    this.scene.add(front);
    this.root.add(this.sunLight, this.sunLight.target);

    const globe = new THREE.Mesh(this.sphere, new THREE.MeshStandardMaterial({ map: this.texture(earthMap), roughness: 0.72, metalness: 0.02 }));
    this.clouds = new THREE.Mesh(
      this.sphere,
      new THREE.MeshStandardMaterial({ alphaMap: this.texture(cloudsMap, false), transparent: true, depthWrite: false, roughness: 1 })
    );
    this.clouds.scale.setScalar(1.015);
    this.earth.add(globe, this.clouds, this.rim(0x6fb2ff, 1.09, 2.6));
    this.earth.scale.setScalar(0.52);
    this.earth.position.y = 0.56;
    this.earth.rotation.z = -0.41;
    this.root.add(this.earth);
  }

  private rim(color: number, scale: number, power: number): THREE.Mesh {
    const mesh = new THREE.Mesh(
      this.sphere,
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: power } },
        vertexShader: RIM_VERTEX, fragmentShader: RIM_FRAGMENT,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    mesh.scale.setScalar(scale);
    return mesh;
  }

  private halo(color: number, size: number, opacity: number): THREE.Sprite {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, opacity, depthTest: false, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    sprite.scale.setScalar(size);
    return sprite;
  }

  private surface(id: SkyPlanet): THREE.Material {
    let material = this.surfaces.get(id);
    if (!material) {
      const look = LOOK[id];
      const map = this.texture(look.map);
      material = id === 'sun'
        ? new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.5, 1.2, 0.95) })
        : new THREE.MeshStandardMaterial({ map, color: look.shade, roughness: 0.9, metalness: 0, envMapIntensity: 0.25, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1 });
      material.userData.shared = true;
      this.surfaces.set(id, material);
    }
    return material;
  }

  /** One planet with its real surface, its axis tilt and, for Saturn, its rings. */
  private planet(id: SkyPlanet, scale: number, bright: boolean): THREE.Group {
    const look = LOOK[id];
    const size = look.size * scale;
    const group = new THREE.Group();
    const tilted = new THREE.Group();
    tilted.rotation.z = look.tilt;
    const ball = new THREE.Mesh(this.sphere, this.surface(id));
    ball.scale.setScalar(size);
    tilted.add(ball);
    group.add(tilted);
    this.spinning.push(ball);
    if (id === 'sun') {
      group.add(this.halo(0xffb35c, size * 6.4, 0.38), this.halo(0xffe6b8, size * 3.2, 0.16));
    } else {
      if (id !== 'moon' && id !== 'mercury') tilted.add(this.rim(look.glow, size * 1.06, 3));
      if (bright) group.add(this.halo(look.glow, size * 5.4, 0.42));
    }
    if (id === 'saturn') {
      const inner = size * 1.25;
      const outer = size * 2.25;
      const shape = new THREE.RingGeometry(inner, outer, 72);
      const position = shape.attributes.position;
      const uv = shape.attributes.uv;
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, (Math.hypot(position.getX(i), position.getY(i)) - inner) / (outer - inner), 0.5);
      }
      let material = this.surfaces.get('saturn-ring');
      if (!material) {
        const map = this.texture(saturnRingMap);
        material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true, depthWrite: false });
        material.userData.shared = true;
        this.surfaces.set('saturn-ring', material);
      }
      const rings = new THREE.Mesh(shape, material);
      rings.rotation.x = Math.PI / 2;
      tilted.add(rings);
    }
    return group;
  }

  // ---------------------------------------------------------------- the chart

  setChart(dossier: FortuneDossier, partner: SynastryNarrativeReport | null, houseTitles: Record<number, string>) {
    this.dossier = dossier;
    this.partner = partner;
    const chart = dossier.westernChart;
    const timed = !dossier.isTimeApproximate;
    // Without a birth time there is no rising degree, so Aries starts on the left.
    this.turn = timed ? chart.ascendant.tropicalLongitude : 0;

    const { material } = this.plate;
    material.map?.dispose();
    material.map = paintPlate(
      this.turn,
      timed ? { cusps: chart.houses.map((h) => h.tropicalLongitude), titles: houseTitles } : null,
      Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    );
    material.emissiveMap = material.map;
    material.needsUpdate = true;
    this.rebuild();
  }

  setHighlight(planets: string[], houses: number[]) {
    this.lit = { planets, houses };
    if (this.dossier) this.rebuild();
  }

  private rebuild() {
    const dossier = this.dossier!;
    const chart = dossier.westernChart;
    const timed = !dossier.isTimeApproximate;
    for (const group of [this.houseGroup, this.natalGroup, this.aspectGroup, this.skyGroup]) clear(group);
    this.spinning = [];
    this.targets = [];
    this.natalAt.clear();
    this.labelLayer.replaceChildren();
    this.labels = [];

    if (timed) {
      for (const house of this.lit.houses) this.addHouseLight(house);
      for (const [name, longitude] of [
        ['Yükselen', chart.ascendant.tropicalLongitude],
        ['Tepe', chart.midheaven.tropicalLongitude],
      ] as const) {
        const angle = plateAngle(longitude, this.turn);
        const mark = new THREE.Mesh(
          new THREE.ConeGeometry(0.085, 0.24, 4),
          new THREE.MeshStandardMaterial({ color: 0xf2d680, metalness: 1, roughness: 0.2, emissive: 0x6b4a10 })
        );
        mark.position.copy(at(angle, PLATE.edge + 0.02, 0.2));
        mark.rotation.z = Math.PI;
        this.natalGroup.add(mark);
        this.addLabel(name, mark, 0.2, 'angle', 5);
      }
    }

    // Neighbours stand on different rings so that they do not cover each other.
    const natal = chart.planets
      .filter((p) => p.id !== 'chiron' && (timed || p.id !== 'moon'))
      .sort((a, b) => a.tropicalLongitude - b.tropicalLongitude);
    let ring = 0;
    natal.forEach((planet, i) => {
      const gap = i === 0 ? 360 : planet.tropicalLongitude - natal[i - 1].tropicalLongitude;
      ring = gap < 13 ? (ring + 1) % 3 : 0;
      const place = at(plateAngle(planet.tropicalLongitude, this.turn), [2.32, 1.88, 2.62][ring], 0.3);
      this.natalAt.set(planet.id, place);
      this.addNatal(planet, place);
    });
    this.addAspects();
    this.addSky();
    this.setMonth(this.month);
    this.placeSky();
    this.wake();
  }

  private addHouseLight(house: number) {
    const cusps = this.dossier!.westernChart.houses;
    const from = plateAngle(cusps[house % 12].tropicalLongitude, this.turn);
    const sweep = ((cusps[house % 12].tropicalLongitude - cusps[house - 1].tropicalLongitude + 360) % 360) * (Math.PI / 180);
    const shape = new THREE.RingGeometry(PLATE.core + 0.03, PLATE.houseOuter, 40, 1, 0, sweep);
    // Laid flat, so its angles match those of the plate.
    shape.rotateX(Math.PI / 2);
    shape.rotateY(-from);
    const mesh = new THREE.Mesh(
      shape,
      new THREE.MeshBasicMaterial({ color: 0xd9ad55, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    mesh.position.y = 0.012;
    this.houseGroup.add(mesh);
  }

  private addNatal(planet: PlanetPosition, place: THREE.Vector3) {
    const bright = this.lit.planets.includes(planet.id);
    const node = planet.id === 'rahu' || planet.id === 'ketu';
    const group = node ? new THREE.Group() : this.planet(planet.id as SkyPlanet, bright ? 1.18 : 1, bright);
    if (node) {
      const north = planet.id === 'rahu';
      const horseshoe = new THREE.Mesh(
        new THREE.TorusGeometry(0.1, 0.028, 10, 28, Math.PI * 1.45),
        new THREE.MeshStandardMaterial({ color: north ? 0xf2d680 : 0x9aa6c4, metalness: 0.9, roughness: 0.25, emissive: north ? 0x5a3d0a : 0x20283c })
      );
      horseshoe.rotation.z = north ? -Math.PI * 0.225 : Math.PI * 0.775;
      group.add(horseshoe);
      if (bright) group.add(this.halo(0xf2d680, 0.8, 0.4));
    }
    group.position.copy(place);

    // A small brass seat under each birth planet marks its exact degree on the plate.
    const seat = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.014, 8, 40),
      new THREE.MeshStandardMaterial({ color: 0xf2d680, metalness: 1, roughness: 0.25, emissive: 0x5a3d0a, emissiveIntensity: bright ? 1 : 0.4 })
    );
    seat.rotation.x = Math.PI / 2;
    seat.position.y = 0.02 - place.y;
    const touch = new THREE.Mesh(this.touchSphere, this.touchMaterial);
    touch.userData = { planet };
    group.add(seat, touch);
    this.targets.push(touch);
    this.natalGroup.add(group);
    const name = planet.id === 'rahu' ? 'K. Düğüm' : planet.id === 'ketu' ? 'G. Düğüm' : planet.nameTr;
    this.addLabel(name, group, 0.3, bright ? 'lit' : 'natal', bright ? 0 : node ? 7 : ['sun', 'moon'].includes(planet.id) ? 2 : 4);
  }

  private addAspects() {
    if (this.partner) return;
    const timed = !this.dossier!.isTimeApproximate;
    for (const aspect of [...this.dossier!.westernChart.aspects].sort((a, b) => a.orb - b.orb).slice(0, 14)) {
      const from = this.natalAt.get(aspect.planet1.id);
      const to = this.natalAt.get(aspect.planet2.id);
      if (!from || !to || aspect.type === 'conjunction' || (!timed && [aspect.planet1.id, aspect.planet2.id].includes('moon'))) continue;
      const bright = this.lit.planets.includes(aspect.planet1.id) || this.lit.planets.includes(aspect.planet2.id);
      const mesh = new THREE.Mesh(
        this.arc(from, to, 0.3 + from.distanceTo(to) * 0.09, bright ? 0.014 : 0.009),
        new THREE.MeshBasicMaterial({
          color: NATURE_COLOR[aspect.nature], transparent: true, depthWrite: false,
          opacity: (bright ? 0.72 : 0.28) * (1 - Math.min(0.6, aspect.orb / 12)),
        })
      );
      this.aspectGroup.add(mesh);
    }
  }

  private arc(from: THREE.Vector3, to: THREE.Vector3, rise: number, width: number): THREE.TubeGeometry {
    const middle = from.clone().add(to).multiplyScalar(0.5);
    middle.y += rise * 2;
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, middle, to), 40, width, 6, false);
  }

  // ---------------------------------------------------------------- the moving sky

  private addSky() {
    this.skyAt.clear();
    const partnerPlanets = this.partner?.rawResult.personBChart.planets;
    SKY_IDS.forEach((id, i) => {
      const longitude = partnerPlanets
        ? partnerPlanets.find((p) => p.id === id)!.tropicalLongitude
        : getPlanetLongitude(id, jdOf(this.skyMs));
      const node = this.planet(id, 0.92, false);
      const touch = new THREE.Mesh(this.touchSphere, this.touchMaterial);
      touch.userData = partnerPlanets ? {} : { skyId: id };
      node.add(touch);
      if (!partnerPlanets) this.targets.push(touch);
      this.skyGroup.add(node);
      this.skyAt.set(id, { node, radius: SKY_LANES[i % 5], y: i < 5 ? 0.2 : 0.42, longitude, from: longitude, to: longitude });
      this.addLabel(SKY_NAMES[id], node, 0.28, partnerPlanets ? 'partner' : 'sky', ['sun', 'moon'].includes(id) ? 3 : 6);
    });
  }

  private placeSky() {
    for (const s of this.skyAt.values()) s.node.position.copy(at(plateAngle(s.longitude, this.turn), s.radius, s.y));
    const sun = this.skyAt.get('sun');
    // The Earth and the planets are lit from where the Sun of that day really stands.
    if (sun) this.sunLight.position.copy(at(plateAngle(sun.longitude, this.turn), 8, 4));
    this.drawBeams();
  }

  private drawBeams() {
    clear(this.beamGroup);
    const add = (from: THREE.Vector3 | undefined, to: THREE.Vector3 | undefined, color: number, rise: number) => {
      if (!from || !to) return;
      const mesh = new THREE.Mesh(
        this.arc(from, to, rise, 0.022),
        new THREE.ShaderMaterial({
          uniforms: { uColor: { value: new THREE.Color(color) }, uTime: this.beamTime },
          vertexShader: BEAM_VERTEX, fragmentShader: BEAM_FRAGMENT,
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        })
      );
      this.beamGroup.add(mesh);
    };
    if (this.partner) {
      for (const x of this.partner.rawResult.crossAspects.slice(0, 8)) {
        add(this.skyAt.get(x.personBPlanet.id)?.node.position, this.natalAt.get(x.personAPlanet.id), NATURE_COLOR[x.nature] ?? KIND_COLOR.conj, 0.8);
      }
      return;
    }
    const sky = [...this.skyAt].map(([id, s]) => ({ id, longitude: s.longitude }));
    const axis: Record<string, number> = {
      asc: this.dossier!.westernChart.ascendant.tropicalLongitude,
      mc: this.dossier!.westernChart.midheaven.tropicalLongitude,
    };
    for (const c of contactsAt(sky, this.dossier!).slice(0, 5)) {
      const target = c.natalId in axis ? at(plateAngle(axis[c.natalId], this.turn), PLATE.edge, 0.2) : this.natalAt.get(c.natalId);
      add(this.skyAt.get(c.skyId)?.node.position, target, KIND_COLOR[c.kind], 0.75);
    }
  }

  /** Moves the sky to another moment. The planets travel there instead of jumping. */
  setSky(ms: number) {
    this.skyMs = ms;
    if (this.partner || !this.dossier) return;
    for (const [id, s] of this.skyAt) {
      s.from = s.longitude;
      s.to = s.from + signedArc(getPlanetLongitude(id as SkyPlanet, jdOf(ms)) - s.from);
    }
    this.moveStart = this.still ? this.time - MOVE_SECONDS : this.time;
    this.wake();
  }

  /** Draws the path each planet covers in the month; the stretch it walks backwards is orange. */
  setMonth(month: { start: Date; end: Date } | null) {
    this.month = month;
    clear(this.trailGroup);
    if (!month || this.partner || !this.dossier) return;
    const start = month.start.getTime();
    const days = Math.round((month.end.getTime() - start) / DAY_MS);
    SKY_IDS.forEach((id, i) => {
      if (id === 'moon') return;
      const radius = SKY_LANES[i % 5];
      const path = Array.from({ length: days + 1 }, (_, d) => getPlanetLongitude(id, jdOf(start + d * DAY_MS)));
      const positions: number[] = [];
      const colors: number[] = [];
      const index: number[] = [];
      for (let d = 0; d < path.length; d++) {
        const step = signedArc(path[Math.min(d + 1, days)] - path[Math.max(d - 1, 0)]);
        const color = new THREE.Color(step < 0 ? 0xdb7f45 : 0x7fd6cb);
        const lane = radius + (step < 0 ? 0.045 : 0);
        for (const edge of [-0.03, 0.03]) {
          const p = at(plateAngle(path[d], this.turn), lane + edge, -0.01);
          positions.push(p.x, p.y, p.z);
          colors.push(color.r, color.g, color.b, 0.15 + (0.7 * d) / days);
        }
        if (d > 0) index.push(2 * d - 2, 2 * d - 1, 2 * d, 2 * d - 1, 2 * d + 1, 2 * d);
      }
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
      shape.setIndex(index);
      this.trailGroup.add(
        new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }))
      );
    });
    this.wake();
  }

  // ---------------------------------------------------------------- labels

  private addLabel(text: string, target: THREE.Object3D, lift: number, kind: string, rank: number) {
    const el = document.createElement('span');
    el.className = `chart3d-label chart3d-label-${kind}`;
    el.textContent = text;
    this.labelLayer.appendChild(el);
    this.labels.push({ el, target, lift, rank, width: 0 });
    this.labels.sort((a, b) => a.rank - b.rank);
  }

  /** Puts the names over the scene; where two would overlap, only the more important one stays. */
  private placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.container;
    const taken: { x: number; y: number; w: number }[] = [];
    const v = new THREE.Vector3();
    for (const label of this.labels) {
      label.width ||= label.el.offsetWidth;
      label.target.getWorldPosition(v);
      v.y += label.lift;
      v.project(this.camera);
      const half = label.width / 2;
      const x = Math.min(w - half - 4, Math.max(half + 4, ((v.x + 1) / 2) * w));
      const y = ((1 - v.y) / 2) * h - 8;
      const free = y > 8 && y < h - 4 && !taken.some((t) => Math.abs(t.x - x) < (t.w + label.width) / 2 + 3 && Math.abs(t.y - y) < 17);
      if (free) taken.push({ x, y, w: label.width });
      label.el.style.opacity = free ? '1' : '0';
      label.el.style.transform = `translate(${x - half}px, ${y - 8}px)`;
    }
  }

  // ---------------------------------------------------------------- camera and input

  view(kind: 'tilt' | 'top', entrance = false) {
    // Far enough that the whole outer ring fits, whatever the shape of the stage.
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const distance = (REACH + 0.25) / (halfHeight * Math.min(1, this.camera.aspect));
    this.controls.minDistance = distance * 0.4;
    this.controls.maxDistance = distance * 1.25;
    const polar = kind === 'top' ? 0.03 : 0.6;
    const reach = distance * (kind === 'top' ? 1.02 : 0.97);
    const to = new THREE.Vector3(0, Math.cos(polar) * reach, Math.sin(polar) * reach);
    if (this.still) {
      this.camera.position.copy(to);
      this.cameraMove = null;
    } else {
      if (entrance) this.camera.position.set(-distance * 0.55, distance * 1.05, distance * 0.35);
      this.cameraMove = { from: this.camera.position.clone(), to, start: this.time, seconds: entrance ? 2.2 : 0.9 };
    }
    this.wake();
  }

  private resize() {
    const w = Math.max(200, this.container.clientWidth);
    const h = Math.max(200, this.container.clientHeight);
    const before = this.camera.aspect;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (Math.abs(before - this.camera.aspect) > 0.05) this.view('tilt');
    this.wake();
  }

  private pick(e: PointerEvent): THREE.Object3D | number | null {
    const box = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), this.camera);
    const hit = ray.intersectObjects(this.targets, false)[0];
    if (hit) return hit.object;
    if (!this.dossier || this.dossier.isTimeApproximate) return null;
    const point = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!point) return null;
    this.root.worldToLocal(point);
    const radius = Math.hypot(point.x, point.z);
    if (radius < PLATE.core || radius > PLATE.houseOuter) return null;
    const angle = THREE.MathUtils.radToDeg(Math.atan2(point.z, point.x));
    return getHouseForLongitude(normalizeDegrees(180 - angle + this.turn), this.dossier.westernChart.houses);
  }

  private onDown = (e: PointerEvent) => {
    this.pressed = { x: e.clientX, y: e.clientY };
  };

  private onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - this.pressed.x, e.clientY - this.pressed.y) > 7) return;
    const hit = this.pick(e);
    if (typeof hit === 'number') this.handlers.onHouse(hit);
    else if (hit?.userData.planet) this.handlers.onPlanet(hit.userData.planet as PlanetPosition);
    else if (hit?.userData.skyId) this.handlers.onSkyPlanet(hit.userData.skyId as PlanetId);
  };

  private onHover = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) this.renderer.domElement.style.cursor = this.pick(e) ? 'pointer' : 'grab';
  };

  private onLost = (e: Event) => {
    e.preventDefault();
    this.handlers.onContext(true);
  };

  private onRestored = () => {
    this.handlers.onContext(false);
    this.wake();
  };

  // ---------------------------------------------------------------- frames

  /** Draws the next frame. With reduced motion, frames are drawn only when something changed. */
  private wake = () => {
    if (this.disposed || this.frame || this.timer || !this.onScreen || document.hidden) return;
    if (this.software) this.timer = setTimeout(this.step, 80);
    else this.frame = requestAnimationFrame(this.step);
  };

  private step = () => {
    this.frame = 0;
    this.timer = null;
    if (this.disposed) return;
    const now = performance.now();
    const real = (now - this.drawnAt) / 1000;
    this.drawnAt = now;
    // After a pause the clock goes on from where it stood.
    const delta = Math.min(real, 0.1);
    this.time += delta;
    this.keepFast(real);

    if (this.moveStart >= 0) {
      const t = Math.min(1, (this.time - this.moveStart) / MOVE_SECONDS);
      const eased = 1 - (1 - t) ** 3;
      for (const s of this.skyAt.values()) s.longitude = s.from + (s.to - s.from) * eased;
      if (t === 1) this.moveStart = -1;
      this.placeSky();
    }
    if (this.cameraMove) {
      const { from, to, start, seconds } = this.cameraMove;
      const t = Math.min(1, (this.time - start) / seconds);
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      // Along a sphere, so the camera swings round instead of cutting through the plate.
      const a = new THREE.Spherical().setFromVector3(from);
      const b = new THREE.Spherical().setFromVector3(to);
      const turn = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
      this.camera.position.setFromSphericalCoords(a.radius + (b.radius - a.radius) * eased, a.phi + (b.phi - a.phi) * eased, a.theta + turn * eased);
      if (t === 1) this.cameraMove = null;
    }
    if (!this.still) {
      this.beamTime.value = this.time;
      for (const ball of this.spinning) ball.rotation.y += delta * 0.12;
      this.earth.children[0].rotation.y += delta * 0.09;
      this.clouds.rotation.y += delta * 0.12;
      this.root.rotation.y = Math.sin(this.time * 0.16) * 0.05;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.placeLabels();
    if (!this.still || this.moveStart >= 0) this.wake();
  };

  /** Drops the resolution once when the phone cannot keep up. */
  private keepFast(real: number) {
    if (this.software || this.slowFrames < 0 || real > 0.5) return;
    this.slowFrames = real > 0.034 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 40) {
      this.renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1));
      this.slowFrames = -1;
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    if (this.timer) clearTimeout(this.timer);
    for (const o of this.observers) o.disconnect();
    document.removeEventListener('visibilitychange', this.wake);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.onLost);
    this.controls.dispose();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      for (const m of [mesh.material ?? []].flat() as THREE.MeshStandardMaterial[]) {
        m.map?.dispose();
        m.alphaMap?.dispose();
        m.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.glow.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
    this.labelLayer.replaceChildren();
  }
}
