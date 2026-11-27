import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight, DoorOpen, Eye } from 'lucide-react';
import { storyConfig } from '../../config/storyConfig';
import { audioEngine } from '../../utils/audioEngine';
import { ParticleBurstOptions } from '../ParticleCanvas';
import { TypewriterText } from '../TypewriterText';

interface Chapter2GateProps {
  reducedMotion: boolean;
  onTriggerBurst: (x: number, y: number, opts?: ParticleBurstOptions) => void;
  onRainPetals: (count?: number) => void;
  onNextChapter: () => void;
}

/** Creates a procedural soft radial alpha mask so portal textures never show sharp rectangular edges. */
function createRadialAlphaTexture(innerRadius = 0.35, outerRadius = 0.96): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    (size / 2) * innerRadius,
    size / 2,
    size / 2,
    (size / 2) * outerRadius,
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.65, '#cccccc');
  grad.addColorStop(1, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/** Creates a rich night sky dome texture with aurora bands and stars (zero external 404). */
function createStarryDomeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, '#040614');
  skyGrad.addColorStop(0.45, '#0b0e28');
  skyGrad.addColorStop(0.72, '#1a1238');
  skyGrad.addColorStop(1, '#070918');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft aurora wash
  const aurora = ctx.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.42, w * 0.48);
  aurora.addColorStop(0, 'rgba(244, 114, 182, 0.22)');
  aurora.addColorStop(0.5, 'rgba(139, 92, 246, 0.14)');
  aurora.addColorStop(1, 'rgba(7, 9, 24, 0)');
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h * 0.72;
    const r = Math.random() < 0.12 ? 1.7 : 0.9;
    ctx.fillStyle =
      i % 9 === 0
        ? 'rgba(253, 230, 138, 0.85)'
        : i % 5 === 0
          ? 'rgba(249, 168, 212, 0.8)'
          : 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Creates soft light-ray alpha gradient for volumetric beams pouring through the gate. */
function createLightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(253, 230, 138, 0.85)');
  grad.addColorStop(0.45, 'rgba(244, 114, 182, 0.35)');
  grad.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  const sideMask = ctx.createLinearGradient(0, 0, 128, 0);
  sideMask.addColorStop(0, 'rgba(0,0,0,1)');
  sideMask.addColorStop(0.25, 'rgba(0,0,0,0)');
  sideMask.addColorStop(0.75, 'rgba(0,0,0,0)');
  sideMask.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = sideMask;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Chapter2Gate: React.FC<Chapter2GateProps> = ({
  reducedMotion,
  onTriggerBurst,
  onRainPetals,
  onNextChapter,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [gateOpened, setGateOpened] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [exploreMode, setExploreMode] = useState(false);

  const gateOpenedRef = useRef(false);
  const orbitTargetRef = useRef({ yaw: 0, pitch: 0.05, dist: 9.6 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    gateOpenedRef.current = gateOpened;
    if (gateOpened) {
      orbitTargetRef.current.dist = 6.5;
      orbitTargetRef.current.pitch = 0.06;
    }
  }, [gateOpened]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    // Software WebGL guard
    let isSoftwareGl = false;
    let webglAvailable = true;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        webglAvailable = false;
      } else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      webglAvailable = false;
    }

    if (!webglAvailable) {
      setWebglFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || 520;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a1b);
    scene.fog = new THREE.FogExp2(0x080b1f, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.35, 9.6);

    // 1. Starry Midnight Sky Dome (eliminates hard background edges)
    const skyDomeTex = createStarryDomeTexture();
    const skyDomeGeo = new THREE.SphereGeometry(28, 32, 20);
    const skyDomeMat = new THREE.MeshBasicMaterial({
      map: skyDomeTex,
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    scene.add(skyDome);

    // 2. 3-Point Warm/Cool Cinematic Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xa78bfa, 0x10142c, 0.9);
    scene.add(hemiLight);

    const moonKey = new THREE.DirectionalLight(0xe0e7ff, 1.45);
    moonKey.position.set(-5, 10, 7);
    moonKey.castShadow = !isSoftwareGl;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
    scene.add(moonKey);

    const sakuraRim = new THREE.DirectionalLight(0xf472b6, 1.1);
    sakuraRim.position.set(5, 5, -6);
    scene.add(sakuraRim);

    const sanctuaryWarmLight = new THREE.PointLight(0xfde68a, 0.4, 10, 2);
    sanctuaryWarmLight.position.set(0, 2.4, -1.2);
    scene.add(sanctuaryWarmLight);

    // 3. Reflective Moonlit Courtyard Floor & Stepping Stones
    const groundGeo = new THREE.CircleGeometry(24, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0e1228,
      roughness: 0.34,
      metalness: 0.28,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    const stepMat = new THREE.MeshStandardMaterial({
      color: 0x26294a,
      roughness: 0.72,
      metalness: 0.14,
    });
    const stepTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.85,
    });
    for (let i = 0; i < 6; i++) {
      const z = 5.4 - i * 1.12;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.08, 12), stepMat);
      stone.position.set(0, 0.04, z);
      stone.receiveShadow = true;
      scene.add(stone);

      // Subtle glowing guide pebbles along stone path
      [-0.95, 0.95].forEach((px) => {
        const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), stepTrimMat);
        pebble.position.set(px, 0.04, z);
        scene.add(pebble);
      });
    }

    // 4. Feathered Fantasy Sanctuary Horizon & Backside Portrait Shrine
    const texLoader = new THREE.TextureLoader();
    const radialAlpha = createRadialAlphaTexture(0.32, 0.94);

    // Soft circular sakura sanctuary halo behind the entire gate (never sharp rectangle!)
    const gardenTex = texLoader.load(storyConfig.assets.sanctuaryBeyondGate, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    });
    const gardenHaloMat = new THREE.MeshBasicMaterial({
      map: gardenTex,
      alphaMap: radialAlpha,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const gardenHalo = new THREE.Mesh(new THREE.CircleGeometry(6.2, 48), gardenHaloMat);
    gardenHalo.position.set(0, 2.9, -4.4);
    scene.add(gardenHalo);

    // Her Radiant Portrait (Back side of the gate, framed cleanly inside the doorway arch!)
    const portraitTex = texLoader.load(storyConfig.assets.gatePortrait, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    });
    const portraitMat = new THREE.MeshBasicMaterial({
      map: portraitTex,
      color: 0xffffff,
    });
    const portraitPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 3.82), portraitMat);
    portraitPlane.position.set(0, 2.02, -0.78);
    scene.add(portraitPlane);

    // Ornate glowing gold frame around the backside portrait
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x78350f,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.9,
    });
    const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.92, 0.1), goldMat);
    frameLeft.position.set(-1.56, 2.02, -0.76);
    scene.add(frameLeft);
    const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.92, 0.1), goldMat);
    frameRight.position.set(1.56, 2.02, -0.76);
    scene.add(frameRight);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.12, 0.1), goldMat);
    frameTop.position.set(0, 3.96, -0.76);
    scene.add(frameTop);

    // Volumetric-style Golden Light Rays pouring forward when gate opens
    const beamTex = createLightBeamTexture();
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam1 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.2), beamMat);
    beam1.position.set(0, 1.9, 1.3);
    beam1.rotation.x = -Math.PI / 2.8;
    scene.add(beam1);

    // 5. Composite Multi-Part Sculpted Fantasy Japanese Gate (THREE.Group grounded at Y=0)
    const gateGroup = new THREE.Group();
    scene.add(gateGroup);

    const lacquerMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b1236,
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    });
    const darkSlateMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e38,
      roughness: 0.86,
      metalness: 0.1,
    });
    const runeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: 0xf472b6,
      emissiveIntensity: 1.65,
      roughness: 0.2,
      metalness: 0.1,
    });
    const washiPanelMat = new THREE.MeshStandardMaterial({
      color: 0x261538,
      emissive: 0x581c57,
      emissiveIntensity: 0.42,
      roughness: 0.65,
      metalness: 0.08,
    });

    // Pillars & Stepped Octagonal Stone Plinths
    [-2.05, 2.05].forEach((xPos) => {
      const lowerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.28, 8), darkSlateMat);
      lowerBase.position.set(xPos, 0.14, 0);
      lowerBase.castShadow = true;
      lowerBase.receiveShadow = true;
      gateGroup.add(lowerBase);

      const upperBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.26, 8), darkSlateMat);
      upperBase.position.set(xPos, 0.41, 0);
      gateGroup.add(upperBase);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.3, 24), lacquerMat);
      pillar.position.set(xPos, 2.65, 0);
      pillar.castShadow = true;
      gateGroup.add(pillar);

      // Golden rings & glowing vertical rune strips
      [0.65, 2.1, 3.85, 4.5].forEach((bandY) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.04, 10, 28), goldMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(xPos, bandY, 0);
        gateGroup.add(ring);
      });

      const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.6, 0.04), runeGlowMat);
      runeStrip.position.set(xPos, 2.25, 0.265);
      gateGroup.add(runeStrip);
    });

    // Nuki Tie Beam with Gold End Caps
    const nukiBeam = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.24, 0.34), lacquerMat);
    nukiBeam.position.set(0, 4.02, 0);
    nukiBeam.castShadow = true;
    gateGroup.add(nukiBeam);
    [-2.76, 2.76].forEach((cx) => {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.38), goldMat);
      cap.position.set(cx, 4.02, 0);
      gateGroup.add(cap);
    });

    // Sweeping Curved Kasagi Roof (13 arched segments curving upward at the tips!)
    const segCount = 13;
    for (let i = 0; i < segCount; i++) {
      const t = (i / (segCount - 1)) * 2 - 1; // -1 to 1
      const x = t * 3.35;
      const curveY = 4.82 + t * t * 0.44;
      const tiltZ = t * 0.24;

      const roofSeg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.64), lacquerMat);
      roofSeg.position.set(x, curveY, 0);
      roofSeg.rotation.z = tiltZ;
      roofSeg.castShadow = true;
      gateGroup.add(roofSeg);

      const ridgeSeg = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.68), goldMat);
      ridgeSeg.position.set(x, curveY + 0.18, 0);
      ridgeSeg.rotation.z = tiltZ;
      gateGroup.add(ridgeSeg);
    }

    // Central Gakuzuka Crest Plaque
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.24), lacquerMat);
    plaque.position.set(0, 4.44, 0.06);
    gateGroup.add(plaque);
    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 0.2), goldMat);
    plaqueFrame.position.set(0, 4.44, 0.03);
    gateGroup.add(plaqueFrame);
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 12, 28), runeGlowMat);
    crestRing.position.set(0, 4.44, 0.2);
    gateGroup.add(crestRing);

    // Ornate Shoji-Lattice 3D Hinged Doors
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-1.78, 0.08, 0);
    gateGroup.add(leftDoorPivot);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(1.78, 0.08, 0);
    gateGroup.add(rightDoorPivot);

    const buildDoorLeaf = (side: -1 | 1) => {
      const leaf = new THREE.Group();
      const pw = 1.74;
      const ph = 3.82;
      const ox = side === -1 ? pw / 2 : -pw / 2;

      // Translucent warm backlit panel
      const panel = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.14, ph - 0.14, 0.1), washiPanelMat);
      panel.position.set(ox, ph / 2, 0);
      leaf.add(panel);

      // Outer lacquer frame stiles
      const topStile = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.16, 0.16), lacquerMat);
      topStile.position.set(ox, ph - 0.08, 0);
      leaf.add(topStile);
      const botStile = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.22, 0.16), lacquerMat);
      botStile.position.set(ox, 0.11, 0);
      leaf.add(botStile);
      const outerStile = new THREE.Mesh(new THREE.BoxGeometry(0.14, ph, 0.16), lacquerMat);
      outerStile.position.set(side === -1 ? 0.07 : -0.07, ph / 2, 0);
      leaf.add(outerStile);
      const innerStile = new THREE.Mesh(new THREE.BoxGeometry(0.14, ph, 0.16), lacquerMat);
      innerStile.position.set(side === -1 ? pw - 0.07 : -pw + 0.07, ph / 2, 0);
      leaf.add(innerStile);

      // Gold Shoji lattice grid bars (horizontal + vertical)
      for (let r = 1; r <= 4; r++) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.24, 0.045, 0.14), goldMat);
        hBar.position.set(ox, r * 0.76, 0);
        leaf.add(hBar);
      }
      [-0.42, 0.42].forEach((vx) => {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, ph - 0.3, 0.14), goldMat);
        vBar.position.set(ox + vx, ph / 2, 0);
        leaf.add(vBar);
      });

      // Glowing lotus ring handle near center meeting edge
      const handleX = side === -1 ? pw - 0.3 : -pw + 0.3;
      const medallion = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 10, 24), runeGlowMat);
      medallion.position.set(handleX, 1.88, 0.1);
      leaf.add(medallion);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), goldMat);
      gem.position.set(handleX, 1.88, 0.1);
      leaf.add(gem);

      return leaf;
    };

    leftDoorPivot.add(buildDoorLeaf(-1));
    rightDoorPivot.add(buildDoorLeaf(1));

    // Hanging Paper Lanterns on Outer Eaves
    const lanterns: THREE.Group[] = [];
    const lanternPaperMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      roughness: 0.35,
    });
    [-2.95, 2.95].forEach((lx) => {
      const lGroup = new THREE.Group();
      lGroup.position.set(lx, 5.05, 0.15);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 6), goldMat);
      cord.position.y = -0.26;
      lGroup.add(cord);

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), lanternPaperMat);
      body.scale.set(1, 1.35, 1);
      body.position.y = -0.7;
      lGroup.add(body);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12), goldMat);
      cap.position.y = -0.42;
      lGroup.add(cap);

      const pLight = new THREE.PointLight(0xfbbf24, 2.4, 7.5, 2);
      pLight.position.y = -0.7;
      lGroup.add(pLight);

      gateGroup.add(lGroup);
      lanterns.push(lGroup);
    });

    // 6. Flanking Traditional Stone Lanterns (Toro) on Courtyard
    [-3.6, 3.6].forEach((tx) => {
      const toro = new THREE.Group();
      toro.position.set(tx, 0, 2.2);

      const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.25, 6), darkSlateMat);
      tBase.position.y = 0.125;
      toro.add(tBase);

      const tPost = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.05, 8), darkSlateMat);
      tPost.position.y = 0.75;
      toro.add(tPost);

      const tBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), lanternPaperMat);
      tBox.position.y = 1.44;
      toro.add(tBox);

      const tRoof = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.28, 6), darkSlateMat);
      tRoof.position.y = 1.75;
      toro.add(tRoof);

      const tLight = new THREE.PointLight(0xfbbf24, 1.6, 6, 2);
      tLight.position.y = 1.44;
      toro.add(tLight);

      scene.add(toro);
    });

    // 7. Flanking 3D Blooming Sakura Trees framing the Gate
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x1c1427,
      roughness: 0.9,
      metalness: 0.05,
    });
    const blossomMat = new THREE.MeshStandardMaterial({
      color: 0xfbcfe8,
      emissive: 0xdb2777,
      emissiveIntensity: 0.45,
      roughness: 0.7,
    });
    [-4.8, 4.8].forEach((bx, idx) => {
      const tree = new THREE.Group();
      tree.position.set(bx, 0, -0.8);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 3.8, 10), trunkMat);
      trunk.position.y = 1.9;
      trunk.rotation.z = idx === 0 ? -0.14 : 0.14;
      tree.add(trunk);

      const puffs = [
        [0, 4.0, 0, 1.25],
        [idx === 0 ? 0.9 : -0.9, 3.6, 0.3, 0.95],
        [idx === 0 ? -0.7 : 0.7, 4.3, -0.2, 0.9],
      ];
      puffs.forEach(([px, py, pz, pr]) => {
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), blossomMat);
        canopy.position.set(px, py, pz);
        canopy.scale.set(1.2, 0.78, 1.0);
        tree.add(canopy);
      });

      scene.add(tree);
    });

    // 8. Instanced Floating Fireflies & Drifting 3D Sakura Petals
    const orbCount = 95;
    const orbGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const orbs = new THREE.InstancedMesh(orbGeo, orbMat, orbCount);
    const orbSeeds = Array.from({ length: orbCount }, () => ({
      x: (Math.random() - 0.5) * 12,
      y: 0.4 + Math.random() * 5.2,
      z: (Math.random() - 0.5) * 9,
      speed: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    }));
    const _dummy = new THREE.Object3D();
    for (let i = 0; i < orbCount; i++) {
      _dummy.position.set(orbSeeds[i].x, orbSeeds[i].y, orbSeeds[i].z);
      _dummy.updateMatrix();
      orbs.setMatrixAt(i, _dummy.matrix);
    }
    orbs.instanceMatrix.needsUpdate = true;
    orbs.frustumCulled = false;
    scene.add(orbs);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let currentDoorAngle = 0;
    let currentYaw = 0;
    let currentPitch = 0.05;
    let currentDist = 9.6;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      const targetDoor = gateOpenedRef.current ? 1.48 : 0;
      currentDoorAngle = THREE.MathUtils.damp(currentDoorAngle, targetDoor, 2.3, delta);
      leftDoorPivot.rotation.y = -currentDoorAngle;
      rightDoorPivot.rotation.y = currentDoorAngle;

      // Brighten golden sunbeams & warm interior glow as doors swing open
      const openRatio = Math.min(1, currentDoorAngle / 1.4);
      beamMat.opacity = openRatio * 0.42;
      sanctuaryWarmLight.intensity = 0.4 + openRatio * 2.6;

      // Smooth damped camera orbit
      const target = orbitTargetRef.current;
      currentYaw = THREE.MathUtils.damp(currentYaw, target.yaw, 5, delta);
      currentPitch = THREE.MathUtils.damp(currentPitch, target.pitch, 5, delta);
      currentDist = THREE.MathUtils.damp(currentDist, target.dist, 2.4, delta);

      camera.position.x = Math.sin(currentYaw) * currentDist;
      camera.position.z = Math.cos(currentYaw) * currentDist;
      camera.position.y = 2.18 + currentPitch * 4.2;
      camera.lookAt(0, 2.15, -0.6);

      if (!reducedMotion) {
        lanterns.forEach((l, idx) => {
          l.rotation.z = Math.sin(elapsed * 1.45 + idx) * 0.055;
        });
        for (let i = 0; i < orbCount; i++) {
          const s = orbSeeds[i];
          _dummy.position.set(
            s.x + Math.sin(elapsed * s.speed + s.phase) * 0.25,
            s.y + Math.cos(elapsed * s.speed * 0.8 + s.phase) * 0.28,
            s.z,
          );
          const sc = 0.65 + 0.45 * Math.sin(elapsed * 2 + s.phase);
          _dummy.scale.setScalar(sc);
          _dummy.updateMatrix();
          orbs.setMatrixAt(i, _dummy.matrix);
        }
        orbs.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      skyDomeTex.dispose();
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      radialAlpha.dispose();
      beamTex.dispose();
      beamMat.dispose();
      gardenTex.dispose();
      portraitTex.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const handleOpenGate = () => {
    if (gateOpened) return;
    setGateOpened(true);
    audioEngine.playSfx('gateOpen');

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;
    onTriggerBurst(cx, cy, {
      petals: 120,
      hearts: 34,
      sparkles: 130,
      butterflies: 24,
      speed: 1.25,
    });
    window.setTimeout(() => onRainPetals(38), 400);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    orbitTargetRef.current.yaw = Math.max(-0.55, Math.min(0.55, orbitTargetRef.current.yaw - dx * 0.004));
    orbitTargetRef.current.pitch = Math.max(-0.08, Math.min(0.32, orbitTargetRef.current.pitch + dy * 0.003));
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <section className="relative flex min-h-[calc(100dvh-7.5rem)] w-full flex-col items-center justify-between px-4 py-6 sm:px-8">
      {/* Header */}
      <div className="z-10 max-w-2xl text-center">
        <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#c4b5fd]/85 uppercase">
          Chapter 02 · The Magical Gate
        </p>
        <h1 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-5xl">
          {gateOpened ? storyConfig.chapter2.revealedHeading : storyConfig.chapter2.gateTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#e2ddff]/80">
          {gateOpened
            ? 'Drag gently across the scene to admire the sanctuary behind the doors.'
            : storyConfig.chapter2.gateSubtitle}
        </p>
      </div>

      {/* 3D Gate Viewport with CSS Fallback */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className="relative my-4 h-[46vh] min-h-[320px] w-full max-w-5xl cursor-grab overflow-hidden rounded-2xl border border-[#fde68a]/25 bg-[#070a1b] shadow-[0_0_60px_rgba(244,114,182,0.18)] active:cursor-grabbing sm:h-[54vh]"
        style={{ touchAction: 'none' }}
      >
        {!webglFallback ? (
          <div ref={canvasMountRef} className="h-full w-full" />
        ) : (
          /* CSS 3D Perspective Fallback if WebGL unavailable */
          <div className="perspective-1200 relative flex h-full w-full items-center justify-center overflow-hidden">
            <img
              src={storyConfig.assets.sanctuaryBeyondGate}
              alt="Fantasy anime garden sanctuary"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-50"
            />
            <div className="relative z-10 flex h-4/5 w-64 overflow-hidden rounded-t-3xl border-4 border-[#fbbf24]/75 bg-[#070a1b] shadow-2xl">
              <img
                src={storyConfig.assets.gatePortrait}
                alt="Portrait revealed behind the gate"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
              <div
                className="relative z-10 h-full w-1/2 origin-left border-r border-[#fbbf24]/60 bg-[#2c1238]/95 transition-transform duration-1000"
                style={{ transform: gateOpened ? 'rotateY(-115deg)' : 'rotateY(0deg)' }}
              />
              <div
                className="relative z-10 h-full w-1/2 origin-right border-l border-[#fbbf24]/60 bg-[#2c1238]/95 transition-transform duration-1000"
                style={{ transform: gateOpened ? 'rotateY(115deg)' : 'rotateY(0deg)' }}
              />
            </div>
          </div>
        )}

        {/* Explore toggle when opened */}
        {gateOpened && (
          <button
            type="button"
            onClick={() => setExploreMode((m) => !m)}
            className="absolute right-3 top-3 z-20 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/20 bg-[#070918]/85 px-3 py-1.5 text-xs font-medium text-white hover:bg-[#121530] whitespace-nowrap shrink-0"
          >
            <Eye className="h-3.5 w-3.5 text-[#fde68a]" />
            {exploreMode ? 'Show Message' : 'Explore Scene'}
          </button>
        )}
      </div>

      {/* Bottom Interaction Area */}
      <div className="z-10 w-full max-w-3xl text-center">
        {!gateOpened ? (
          <button
            type="button"
            onClick={handleOpenGate}
            className="inline-flex min-h-[50px] items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#fbbf24] via-[#f472b6] to-[#c084fc] px-8 py-3 text-sm font-semibold text-[#070918] shadow-[0_0_32px_rgba(251,191,36,0.45)] transition-transform hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <DoorOpen className="h-4 w-4" />
            Open the Gate
          </button>
        ) : !exploreMode ? (
          <div className="rounded-2xl border border-white/15 bg-[#121530]/85 px-6 py-5 shadow-xl">
            <p className="font-serif-display text-lg leading-relaxed text-[#f8f5ff] sm:text-xl">
              <TypewriterText
                text={storyConfig.chapter2.revealedMessage}
                speedMs={18}
                reducedMotion={reducedMotion}
              />
            </p>
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={onNextChapter}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
              >
                Continue to Our Destiny
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={onNextChapter}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#f472b6] to-[#a855f7] px-6 py-2.5 text-sm font-semibold text-white shadow-lg whitespace-nowrap shrink-0"
            >
              Continue to Our Destiny
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
