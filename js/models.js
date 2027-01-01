// Procedural 3D articulated models for Shrimps, Allies, Hazards, Bosses, and Collectibles
import * as THREE from 'three';

const SHARED_GEO = {
  sphere: new THREE.SphereGeometry(1, 14, 12),
  lowSphere: new THREE.SphereGeometry(1, 8, 8),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 12),
  torus: new THREE.TorusGeometry(1, 0.12, 10, 26),
  coin: new THREE.CylinderGeometry(0.42, 0.42, 0.11, 18),
  ring: new THREE.RingGeometry(0.72, 1.0, 28),
};

const SPECIES_STYLES = {
  white: {
    body: 0xf7cbb4,
    stripe: 0xff8d72,
    belly: 0xffece0,
    tail: 0xff775e,
    claw: 0xff9f82,
    emissive: 0x3b120b,
    eyeGlow: 0x111111,
    hasBigClaws: false,
    hasMantisClubs: false,
    hasCrown: false,
  },
  thai: {
    body: 0x4b77a3,
    stripe: 0x26486e,
    belly: 0x99bcd9,
    tail: 0x1e88e5,
    claw: 0x1266c7,
    emissive: 0x0a1c36,
    eyeGlow: 0x111111,
    hasBigClaws: true,
    hasMantisClubs: false,
    hasCrown: false,
  },
  tiger: {
    body: 0x3d6e52,
    stripe: 0x14261c,
    belly: 0x89b386,
    tail: 0xa4eb5e,
    claw: 0x5d8f44,
    emissive: 0x0b2614,
    eyeGlow: 0xffe066,
    hasBigClaws: false,
    hasMantisClubs: false,
    hasCrown: false,
  },
  mantis: {
    body: 0xff497a,
    stripe: 0x29f2c8,
    belly: 0xffd166,
    tail: 0x3b82f6,
    claw: 0x00f5b8,
    emissive: 0x380c24,
    eyeGlow: 0x36f5c9,
    hasBigClaws: false,
    hasMantisClubs: true,
    hasCrown: false,
  },
  crystal: {
    body: 0xffffff,
    stripe: 0xff2f2f,
    belly: 0xffe3e3,
    tail: 0xff2f2f,
    claw: 0xff4d4d,
    emissive: 0x331111,
    eyeGlow: 0x000000,
    hasBigClaws: false,
    hasMantisClubs: false,
    hasCrown: true,
  },
};

export function createShrimpMesh(speciesId = 'white', scale = 1.0, accessoryId = 'none') {
  const style = SPECIES_STYLES[speciesId] || SPECIES_STYLES.white;
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: style.body,
    roughness: 0.28,
    metalness: 0.08,
    emissive: style.emissive,
    emissiveIntensity: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: style.stripe,
    roughness: 0.35,
    metalness: 0.1,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: style.tail,
    roughness: 0.3,
    metalness: 0.06,
    emissive: style.tail,
    emissiveIntensity: 0.18,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: style.claw,
    roughness: 0.26,
    metalness: 0.18,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    emissive: style.eyeGlow,
    emissiveIntensity: 0.45,
    roughness: 0.1,
  });
  const antennaMat = new THREE.MeshStandardMaterial({
    color: style.accent || style.tail,
    roughness: 0.4,
  });

  // Head / carapace faces -Z (into the tank, swimming forward)
  const head = new THREE.Mesh(SHARED_GEO.sphere, bodyMat);
  head.scale.set(0.56, 0.48, 0.85);
  head.position.set(0, 0.06, -0.58);
  head.castShadow = true;
  root.add(head);

  // Cute rostrum horn
  const rostrum = new THREE.Mesh(SHARED_GEO.cone, stripeMat);
  rostrum.scale.set(0.16, 0.55, 0.2);
  rostrum.rotation.x = -Math.PI * 0.44;
  rostrum.position.set(0, 0.24, -1.42);
  root.add(rostrum);

  // Eyes on stalks
  [-1, 1].forEach((side) => {
    const stalk = new THREE.Mesh(SHARED_GEO.cyl, bodyMat);
    stalk.scale.set(0.06, 0.22, 0.06);
    stalk.rotation.z = side * -0.45;
    stalk.rotation.x = -0.35;
    stalk.position.set(side * 0.34, 0.32, -1.08);
    root.add(stalk);

    const eye = new THREE.Mesh(SHARED_GEO.lowSphere, eyeMat);
    eye.scale.setScalar(0.14);
    eye.position.set(side * 0.42, 0.41, -1.16);
    root.add(eye);

    const glint = new THREE.Mesh(
      SHARED_GEO.lowSphere,
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint.scale.setScalar(0.045);
    glint.position.set(side * 0.45, 0.45, -1.26);
    root.add(glint);
  });

  // Curved Antennae
  const antennae = [];
  [-1, 1].forEach((side) => {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.24, 0.16, -1.25),
      new THREE.Vector3(side * 0.72, 0.34, -1.78),
      new THREE.Vector3(side * 1.12, 0.22, -0.65),
      new THREE.Vector3(side * 1.0, 0.04, 0.85),
    ]);
    const antGeo = new THREE.TubeGeometry(antCurve, 12, 0.028, 6, false);
    const ant = new THREE.Mesh(antGeo, antennaMat);
    root.add(ant);
    antennae.push(ant);
  });

  // 5 Articulated curved abdomen segments trailing toward +Z
  const segments = [];
  let segParent = root;
  const segConfigs = [
    { rx: 0.48, ry: 0.44, rz: 0.45, z: 0.14, y: 0.06, stripe: true },
    { rx: 0.42, ry: 0.39, rz: 0.42, z: 0.44, y: -0.02, stripe: false },
    { rx: 0.36, ry: 0.34, rz: 0.39, z: 0.42, y: -0.06, stripe: true },
    { rx: 0.29, ry: 0.27, rz: 0.36, z: 0.39, y: -0.07, stripe: false },
    { rx: 0.22, ry: 0.21, rz: 0.32, z: 0.34, y: -0.05, stripe: true },
  ];

  segConfigs.forEach((cfg, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, cfg.y, cfg.z);
    const segMesh = new THREE.Mesh(SHARED_GEO.sphere, cfg.stripe ? stripeMat : bodyMat);
    segMesh.scale.set(cfg.rx, cfg.ry, cfg.rz);
    segMesh.position.set(0, 0, idx === 0 ? 0.02 : 0.14);
    segMesh.castShadow = true;
    pivot.add(segMesh);

    // Side stripe band for visual contrast
    if (speciesId === 'tiger' || speciesId === 'crystal' || speciesId === 'mantis') {
      const band = new THREE.Mesh(SHARED_GEO.torus, stripeMat);
      band.scale.set(cfg.rx * 0.94, cfg.ry * 0.94, 0.7);
      band.position.set(0, 0, idx === 0 ? 0.02 : 0.14);
      pivot.add(band);
    }

    segParent.add(pivot);
    segments.push(pivot);
    segParent = pivot;
  });

  // Tail Fan attached to final segment
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.02, 0.38);
  [-0.52, -0.18, 0.18, 0.52].forEach((ang) => {
    const fin = new THREE.Mesh(SHARED_GEO.sphere, tailMat);
    fin.scale.set(0.18, 0.05, 0.42);
    fin.position.set(Math.sin(ang) * 0.3, 0, Math.cos(ang) * 0.2);
    fin.rotation.y = ang;
    tailPivot.add(fin);
  });
  segParent.add(tailPivot);

  // Kicking legs under carapace
  const legs = [];
  for (let i = 0; i < 3; i++) {
    [-1, 1].forEach((side) => {
      const leg = new THREE.Mesh(SHARED_GEO.cyl, clawMat);
      leg.scale.set(0.045, 0.38, 0.045);
      leg.position.set(side * 0.36, -0.32, -0.7 + i * 0.36);
      leg.rotation.z = side * 0.45;
      leg.rotation.x = 0.25;
      root.add(leg);
      legs.push(leg);
    });
  }

  // Species-specific arms / accessories
  if (style.hasBigClaws) {
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(SHARED_GEO.cyl, clawMat);
      arm.scale.set(0.09, 0.9, 0.09);
      arm.rotation.x = Math.PI * 0.45;
      arm.rotation.z = side * 0.22;
      arm.position.set(side * 0.55, -0.08, -1.25);
      root.add(arm);

      const pincer = new THREE.Mesh(SHARED_GEO.sphere, clawMat);
      pincer.scale.set(0.24, 0.19, 0.42);
      pincer.position.set(side * 0.68, -0.08, -1.78);
      root.add(pincer);
    });
  } else if (style.hasMantisClubs) {
    [-1, 1].forEach((side) => {
      const club = new THREE.Mesh(SHARED_GEO.sphere, clawMat);
      club.scale.set(0.28, 0.28, 0.34);
      club.position.set(side * 0.56, -0.14, -1.28);
      root.add(club);
      const wrap = new THREE.Mesh(SHARED_GEO.torus, new THREE.MeshStandardMaterial({ color: 0xffd447 }));
      wrap.scale.set(0.28, 0.28, 0.8);
      wrap.position.copy(club.position);
      root.add(wrap);
    });
  } else if (style.hasCrown) {
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xffd447,
      metalness: 0.78,
      roughness: 0.2,
      emissive: 0x553b00,
    });
    const base = new THREE.Mesh(SHARED_GEO.cyl, crownMat);
    base.scale.set(0.28, 0.14, 0.28);
    base.position.set(0, 0.58, -0.58);
    root.add(base);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tip = new THREE.Mesh(SHARED_GEO.cone, crownMat);
      tip.scale.set(0.09, 0.22, 0.09);
      tip.position.set(Math.cos(a) * 0.2, 0.72, -0.58 + Math.sin(a) * 0.2);
      root.add(tip);
    }
  }

  // Equipped hilarious 3D cosmetic accessory
  let capeMesh = null;
  if (accessoryId === 'sunglasses') {
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x11151c, metalness: 0.72, roughness: 0.15 });
    [-0.36, 0.36].forEach((lx) => {
      const lens = new THREE.Mesh(SHARED_GEO.box, shadeMat);
      lens.scale.set(0.32, 0.2, 0.08);
      lens.position.set(lx, 0.41, -1.27);
      root.add(lens);
      const glint = new THREE.Mesh(SHARED_GEO.box, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.scale.set(0.11, 0.04, 0.09);
      glint.position.set(lx - 0.07, 0.46, -1.28);
      root.add(glint);
    });
    const bridge = new THREE.Mesh(SHARED_GEO.box, shadeMat);
    bridge.scale.set(0.28, 0.05, 0.07);
    bridge.position.set(0, 0.43, -1.27);
    root.add(bridge);
  } else if (accessoryId === 'straw_hat') {
    const strawMat = new THREE.MeshStandardMaterial({ color: 0xf4cf6b, roughness: 0.85 });
    const brim = new THREE.Mesh(SHARED_GEO.cyl, strawMat);
    brim.scale.set(0.86, 0.06, 0.86);
    brim.position.set(0, 0.54, -0.58);
    root.add(brim);
    const dome = new THREE.Mesh(SHARED_GEO.sphere, strawMat);
    dome.scale.set(0.46, 0.32, 0.46);
    dome.position.set(0, 0.65, -0.58);
    root.add(dome);
    const ribbon = new THREE.Mesh(SHARED_GEO.torus, new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.5 }));
    ribbon.scale.set(0.46, 0.46, 0.6);
    ribbon.rotation.x = Math.PI * 0.5;
    ribbon.position.set(0, 0.59, -0.58);
    root.add(ribbon);
  } else if (accessoryId === 'headband') {
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xff2e43, emissive: 0x550812, roughness: 0.45 });
    const band = new THREE.Mesh(SHARED_GEO.torus, bandMat);
    band.scale.set(0.56, 0.48, 0.9);
    band.position.set(0, 0.16, -0.78);
    band.rotation.x = Math.PI * 0.12;
    root.add(band);
    [-0.22, 0.22].forEach((tx, ti) => {
      const tail = new THREE.Mesh(SHARED_GEO.box, bandMat);
      tail.scale.set(0.11, 0.04, 0.65);
      tail.position.set(tx, 0.5 + ti * 0.06, -0.2);
      tail.rotation.y = tx * 1.1;
      root.add(tail);
    });
  } else if (accessoryId === 'chef_hat') {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const band = new THREE.Mesh(SHARED_GEO.cyl, hatMat);
    band.scale.set(0.44, 0.32, 0.44);
    band.position.set(0, 0.62, -0.58);
    root.add(band);
    const puff = new THREE.Mesh(SHARED_GEO.sphere, hatMat);
    puff.scale.set(0.56, 0.46, 0.56);
    puff.position.set(0, 0.96, -0.58);
    root.add(puff);
  } else if (accessoryId === 'floatie') {
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xffd447, roughness: 0.32, emissive: 0x443300, emissiveIntensity: 0.2 });
    const floatie = new THREE.Mesh(SHARED_GEO.torus, ringMat);
    floatie.scale.set(0.76, 0.64, 1.55);
    floatie.position.set(0, 0.02, 0.16);
    root.add(floatie);
    const duckHead = new THREE.Mesh(SHARED_GEO.lowSphere, ringMat);
    duckHead.scale.setScalar(0.22);
    duckHead.position.set(0, 0.16, -0.58);
    root.add(duckHead);
    const beak = new THREE.Mesh(SHARED_GEO.cone, new THREE.MeshStandardMaterial({ color: 0xff7b00 }));
    beak.scale.set(0.1, 0.22, 0.1);
    beak.rotation.x = -Math.PI * 0.5;
    beak.position.set(0, 0.14, -0.82);
    root.add(beak);
  } else if (accessoryId === 'cape') {
    const capeMat = new THREE.MeshStandardMaterial({
      color: 0xe62e3d,
      emissive: 0x4d060e,
      emissiveIntensity: 0.3,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 0.46, -0.22);
    const cloth = new THREE.Mesh(SHARED_GEO.box, capeMat);
    cloth.scale.set(0.92, 0.06, 1.75);
    cloth.position.set(0, 0.04, 0.85);
    capePivot.add(cloth);
    const clasp = new THREE.Mesh(SHARED_GEO.lowSphere, new THREE.MeshStandardMaterial({ color: 0xffd447, metalness: 0.8 }));
    clasp.scale.setScalar(0.14);
    capePivot.add(clasp);
    root.add(capePivot);
    capeMesh = capePivot;
  }

  root.userData = {
    speciesId,
    accessoryId,
    segments,
    tailPivot,
    legs,
    antennae,
    bodyMat,
    stripeMat,
    capeMesh,
  };
  return root;
}

export function animateShrimp(mesh, time, speedFactor = 1.0, wiggleAmt = 0) {
  const { segments, tailPivot, legs, antennae, capeMesh } = mesh.userData;
  if (!segments) return;
  const freq = (wiggleAmt > 0 ? 28 : 9) * Math.max(0.7, speedFactor);
  const amp = wiggleAmt > 0 ? 0.36 : 0.08 + 0.04 * speedFactor;

  if (capeMesh) {
    capeMesh.rotation.x = 0.14 + Math.sin(time * (freq * 1.15)) * 0.18;
    capeMesh.rotation.z = Math.cos(time * (freq * 0.7)) * 0.08;
  }

  segments.forEach((seg, idx) => {
    if (wiggleAmt > 0) {
      seg.rotation.y = Math.sin(time * freq - idx * 0.6) * amp;
      seg.rotation.x = -0.06 + Math.cos(time * freq * 0.5) * 0.06;
    } else {
      seg.rotation.x = -0.08 + Math.sin(time * freq - idx * 0.65) * amp;
      seg.rotation.y = Math.sin(time * freq * 0.6 - idx * 0.5) * (amp * 0.45);
    }
  });
  if (tailPivot) {
    tailPivot.rotation.x = Math.sin(time * freq - 2.6) * (amp * 1.45);
    tailPivot.rotation.y = wiggleAmt > 0 ? Math.cos(time * freq) * 0.42 : 0;
  }
  legs.forEach((leg, i) => {
    leg.rotation.x = 0.25 + Math.sin(time * (freq * 1.35) + i * 0.9) * 0.48;
  });
  antennae.forEach((ant, i) => {
    ant.rotation.y = Math.sin(time * 5.2 + i * 1.6) * 0.14;
    ant.rotation.x = Math.cos(time * 4.4 + i) * 0.08;
  });
}

export function createAllyShrimpMesh() {
  const ally = createShrimpMesh('white', 0.48);
  const band = new THREE.Mesh(
    SHARED_GEO.torus,
    new THREE.MeshBasicMaterial({ color: 0x38e8ff })
  );
  band.scale.set(0.55, 0.55, 0.9);
  band.position.set(0, 0.48, -0.56);
  band.rotation.x = Math.PI * 0.45;
  ally.add(band);
  return ally;
}

export function createHazardMesh(type) {
  const group = new THREE.Group();

  if (type === 'scoop_net' || type === 'sweeping_net') {
    const isSweep = type === 'sweeping_net';
    const rimMat = new THREE.MeshStandardMaterial({
      color: isSweep ? 0xffaa33 : 0xd6e4ee,
      metalness: 0.72,
      roughness: 0.26,
    });
    const rim = new THREE.Mesh(SHARED_GEO.torus, rimMat);
    rim.scale.set(1.28, 1.28, 0.9);
    group.add(rim);

    const netMat = new THREE.MeshStandardMaterial({
      color: isSweep ? 0xffe4b8 : 0xe9fbff,
      transparent: true,
      opacity: 0.46,
      wireframe: true,
      side: THREE.DoubleSide,
    });
    const bag = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.2, 12, 4, true), netMat);
    bag.rotation.x = isSweep ? Math.PI * 0.5 : -Math.PI * 0.5;
    bag.position.set(0, 0, isSweep ? 1.1 : -1.1);
    if (!isSweep) {
      bag.rotation.x = 0;
      bag.position.set(0, 1.1, 0);
      rim.rotation.x = Math.PI * 0.5;
    }
    group.add(bag);

    const handle = new THREE.Mesh(SHARED_GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x7c4f28, roughness: 0.6 }));
    handle.scale.set(0.11, 5.2, 0.11);
    if (isSweep) {
      handle.position.set(0, 3.6, 0);
    } else {
      handle.position.set(0, 3.3, 1.15);
      handle.rotation.x = -0.2;
    }
    group.add(handle);
    group.userData = { kind: type, radius: 1.25 };
  } else if (type === 'hand') {
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xffc6a3,
      roughness: 0.55,
      metalness: 0.05,
    });
    const palm = new THREE.Mesh(SHARED_GEO.box, skinMat);
    palm.scale.set(1.5, 1.15, 0.55);
    palm.position.set(0, 0.85, 0);
    group.add(palm);

    const arm = new THREE.Mesh(SHARED_GEO.cyl, skinMat);
    arm.scale.set(0.56, 5.2, 0.45);
    arm.position.set(0, 3.85, 0);
    group.add(arm);

    const cuff = new THREE.Mesh(SHARED_GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x2b3d52, roughness: 0.8 }));
    cuff.scale.set(0.68, 1.4, 0.56);
    cuff.position.set(0, 4.9, 0);
    group.add(cuff);

    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(SHARED_GEO.cyl, skinMat);
      f.scale.set(0.16, 1.05, 0.16);
      f.position.set(-0.55 + i * 0.37, -0.05, 0.2);
      f.rotation.x = -0.35;
      group.add(f);
      fingers.push(f);
    }
    const thumb = new THREE.Mesh(SHARED_GEO.cyl, skinMat);
    thumb.scale.set(0.18, 0.85, 0.18);
    thumb.position.set(-0.88, 0.2, -0.2);
    thumb.rotation.z = -0.5;
    thumb.rotation.x = 0.35;
    group.add(thumb);
    fingers.push(thumb);

    group.userData = { kind: 'hand', fingers, radius: 1.15 };
  } else if (type === 'hook' || type === 'twin_hooks') {
    const count = type === 'twin_hooks' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const offX = count === 2 ? (i === 0 ? -0.75 : 0.75) : 0;
      const line = new THREE.Mesh(
        SHARED_GEO.cyl,
        new THREE.MeshBasicMaterial({ color: 0xdcf7ff, transparent: true, opacity: 0.75 })
      );
      line.scale.set(0.025, 7.2, 0.025);
      line.position.set(offX, 3.6, 0);
      group.add(line);

      const hookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(offX, 0.72, 0),
        new THREE.Vector3(offX, -0.1, 0),
        new THREE.Vector3(offX + 0.35, -0.45, 0),
        new THREE.Vector3(offX + 0.52, -0.05, 0),
      ]);
      const hookGeo = new THREE.TubeGeometry(hookCurve, 12, 0.075, 8, false);
      const hookMesh = new THREE.Mesh(
        hookGeo,
        new THREE.MeshStandardMaterial({ color: 0xe6f2ff, metalness: 0.9, roughness: 0.15 })
      );
      group.add(hookMesh);

      const bait = new THREE.Mesh(
        SHARED_GEO.sphere,
        new THREE.MeshStandardMaterial({ color: 0xff70a6, emissive: 0x551228, roughness: 0.35 })
      );
      bait.scale.set(0.24, 0.16, 0.18);
      bait.position.set(offX + 0.44, -0.18, 0);
      group.add(bait);

      const bobber = new THREE.Mesh(
        SHARED_GEO.sphere,
        new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.25 })
      );
      bobber.scale.set(0.24, 0.34, 0.24);
      bobber.position.set(offX, 2.5, 0);
      group.add(bobber);
    }
    group.userData = { kind: type, radius: count === 2 ? 1.25 : 0.85 };
  } else if (type === 'tongs') {
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xd0d9e0,
      metalness: 0.88,
      roughness: 0.2,
    });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xff6b4a, roughness: 0.4 });
    const leftArm = new THREE.Group();
    const rightArm = new THREE.Group();
    leftArm.position.set(0, 3.2, 0);
    rightArm.position.set(0, 3.2, 0);

    [
      [leftArm, -1],
      [rightArm, 1],
    ].forEach(([arm, side]) => {
      const blade = new THREE.Mesh(SHARED_GEO.box, steelMat);
      blade.scale.set(0.16, 3.6, 0.34);
      blade.position.set(side * 0.12, -1.75, 0);
      arm.add(blade);
      const tip = new THREE.Mesh(SHARED_GEO.box, tipMat);
      tip.scale.set(0.28, 0.55, 0.42);
      tip.position.set(side * 0.14, -3.55, 0);
      arm.add(tip);
      arm.rotation.z = side * 0.28;
      group.add(arm);
    });
    group.userData = { kind: 'tongs', leftArm, rightArm, radius: 1.08 };
  } else if (type === 'chopsticks') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2217, roughness: 0.4, metalness: 0.15 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd447, metalness: 0.8, roughness: 0.25 });
    const leftStick = new THREE.Group();
    const rightStick = new THREE.Group();
    leftStick.position.set(0, 4.4, 0);
    rightStick.position.set(0, 4.4, 0);

    [
      [leftStick, -1],
      [rightStick, 1],
    ].forEach(([stick, side]) => {
      const body = new THREE.Mesh(SHARED_GEO.cone, woodMat);
      body.scale.set(0.15, 5.2, 0.15);
      body.rotation.z = Math.PI;
      body.position.set(side * 0.14, -2.55, 0);
      stick.add(body);
      const band = new THREE.Mesh(SHARED_GEO.cyl, goldMat);
      band.scale.set(0.15, 0.45, 0.15);
      band.position.set(side * 0.14, -0.5, 0);
      stick.add(band);
      stick.rotation.z = side * 0.22;
      group.add(stick);
    });
    group.userData = { kind: 'chopsticks', leftStick, rightStick, radius: 0.96 };
  } else if (type === 'ice_cube') {
    const cube = new THREE.Mesh(
      SHARED_GEO.box,
      new THREE.MeshStandardMaterial({
        color: 0xaef2ff,
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
        metalness: 0.1,
        emissive: 0x1e6c88,
        emissiveIntensity: 0.35,
      })
    );
    cube.scale.set(1.75, 1.75, 1.75);
    group.add(cube);

    const inner = new THREE.Mesh(
      SHARED_GEO.box,
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.45 })
    );
    inner.scale.set(1.8, 1.8, 1.8);
    group.add(inner);
    group.userData = { kind: 'ice_cube', radius: 1.08 };
  } else if (type === 'vortex') {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x70e5ff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const rings = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(SHARED_GEO.torus, ringMat);
      const sc = 0.7 + i * 0.32;
      r.scale.set(sc, sc, 0.6);
      r.position.z = i * 0.45;
      group.add(r);
      rings.push(r);
    }
    group.userData = { kind: 'vortex', rings, radius: 1.45 };
  } else if (type === 'salt_bomb') {
    const saltMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe0b2,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(SHARED_GEO.box, saltMat);
      const s = 0.36 + (i % 3) * 0.14;
      c.scale.set(s, s, s);
      const a = (i / 6) * Math.PI * 2;
      c.position.set(Math.cos(a) * 0.55, (i % 2 - 0.5) * 0.4, Math.sin(a) * 0.45);
      c.rotation.set(i * 0.6, i * 0.9, i * 0.4);
      group.add(c);
    }
    const core = new THREE.Mesh(SHARED_GEO.box, saltMat);
    core.scale.setScalar(0.68);
    core.rotation.set(0.5, 0.7, 0.3);
    group.add(core);
    const aura = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.7 })
    );
    aura.scale.set(1.25, 1.25, 0.6);
    aura.rotation.x = Math.PI * 0.5;
    group.add(aura);
    group.userData = { kind: 'salt_bomb', radius: 1.35 };
  } else if (type === 'chili_oil') {
    const oilMat = new THREE.MeshStandardMaterial({
      color: 0xff381c,
      emissive: 0xb81a00,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.9,
    });
    const glob = new THREE.Mesh(SHARED_GEO.sphere, oilMat);
    glob.scale.set(0.88, 0.72, 0.88);
    group.add(glob);
    const seedMat = new THREE.MeshBasicMaterial({ color: 0xffe566 });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(SHARED_GEO.lowSphere, seedMat);
      s.scale.setScalar(0.11);
      const a = (i / 6) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.98, Math.sin(a * 2) * 0.28, Math.sin(a) * 0.72);
      group.add(s);
    }
    const ring = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.75 })
    );
    ring.scale.set(1.22, 1.22, 0.5);
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);
    group.userData = { kind: 'chili_oil', radius: 1.25 };
  } else if (type === 'heater_rod') {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xdff8ff,
      transparent: true,
      opacity: 0.55,
      roughness: 0.12,
      metalness: 0.1,
    });
    const tube = new THREE.Mesh(SHARED_GEO.cyl, glassMat);
    tube.scale.set(0.28, 4.1, 0.28);
    tube.rotation.z = Math.PI * 0.5;
    group.add(tube);

    const coilMat = new THREE.MeshStandardMaterial({
      color: 0xff471a,
      emissive: 0xff2200,
      emissiveIntensity: 1.15,
    });
    const coil = new THREE.Mesh(SHARED_GEO.cyl, coilMat);
    coil.scale.set(0.11, 3.2, 0.11);
    coil.rotation.z = Math.PI * 0.5;
    group.add(coil);

    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e252e, roughness: 0.7 });
    [-2.05, 2.05].forEach((cx) => {
      const cap = new THREE.Mesh(SHARED_GEO.cyl, capMat);
      cap.scale.set(0.32, 0.42, 0.32);
      cap.rotation.z = Math.PI * 0.5;
      cap.position.set(cx, 0, 0);
      group.add(cap);
    });

    const zapMat = new THREE.MeshBasicMaterial({ color: 0xfff04d, transparent: true, opacity: 0.85 });
    [-1.2, 0, 1.2].forEach((zx) => {
      const zRing = new THREE.Mesh(SHARED_GEO.torus, zapMat);
      zRing.scale.set(0.55, 0.55, 0.55);
      zRing.rotation.y = Math.PI * 0.5;
      zRing.position.set(zx, 0, 0);
      group.add(zRing);
    });
    group.userData = { kind: 'heater_rod', halfW: 2.1, halfH: 0.65, radius: 1.5 };
  } else if (type === 'soy_cloud') {
    const soyMat = new THREE.MeshStandardMaterial({
      color: 0x3b1f0e,
      emissive: 0x1c0d04,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.76,
      roughness: 0.85,
    });
    const puffs = [
      [0, 0, 0, 1.05],
      [-0.78, 0.28, 0.18, 0.76],
      [0.82, -0.22, -0.15, 0.82],
      [-0.3, -0.58, 0.2, 0.72],
      [0.42, 0.55, -0.12, 0.68],
    ];
    puffs.forEach(([px, py, pz, ps]) => {
      const p = new THREE.Mesh(SHARED_GEO.lowSphere, soyMat);
      p.scale.setScalar(ps);
      p.position.set(px, py, pz);
      group.add(p);
    });
    group.userData = { kind: 'soy_cloud', radius: 1.65 };
  } else if (type === 'crab_ambush') {
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xe6392e,
      emissive: 0x4d0d08,
      emissiveIntensity: 0.35,
      roughness: 0.38,
    });
    const body = new THREE.Mesh(SHARED_GEO.sphere, shellMat);
    body.scale.set(0.95, 0.52, 0.72);
    group.add(body);

    [-0.35, 0.35].forEach((ex) => {
      const stalk = new THREE.Mesh(SHARED_GEO.cyl, shellMat);
      stalk.scale.set(0.06, 0.32, 0.06);
      stalk.position.set(ex, 0.48, 0.38);
      group.add(stalk);
      const eye = new THREE.Mesh(SHARED_GEO.lowSphere, new THREE.MeshBasicMaterial({ color: 0x111111 }));
      eye.scale.setScalar(0.11);
      eye.position.set(ex, 0.64, 0.42);
      group.add(eye);
    });

    const pincers = [];
    [-1, 1].forEach((side) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.92, 0.12, 0.38);
      const claw = new THREE.Mesh(SHARED_GEO.sphere, shellMat);
      claw.scale.set(0.36, 0.28, 0.46);
      claw.position.set(side * 0.28, 0.14, 0.35);
      armPivot.add(claw);
      const tip = new THREE.Mesh(SHARED_GEO.cone, new THREE.MeshStandardMaterial({ color: 0xffd447, roughness: 0.4 }));
      tip.scale.set(0.12, 0.38, 0.14);
      tip.rotation.x = Math.PI * 0.45;
      tip.position.set(side * 0.28, 0.18, 0.8);
      armPivot.add(tip);
      group.add(armPivot);
      pincers.push(armPivot);
    });

    for (let i = 0; i < 3; i++) {
      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(SHARED_GEO.cyl, shellMat);
        leg.scale.set(0.07, 0.72, 0.07);
        leg.position.set(side * 1.02, -0.18, -0.35 + i * 0.32);
        leg.rotation.z = side * 1.05;
        group.add(leg);
      });
    }
    group.userData = { kind: 'crab_ambush', pincers, radius: 1.15 };
  }

  return group;
}

export function createWarningRing(radius = 1.25, colorHex = 0xff3b47) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    SHARED_GEO.ring,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    })
  );
  outer.scale.setScalar(radius);
  g.add(outer);

  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 24),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  g.add(inner);

  const beam = new THREE.Mesh(
    SHARED_GEO.cyl,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.15,
    })
  );
  beam.scale.set(radius * 0.65, 6.2, radius * 0.65);
  beam.position.set(0, 3.1, 0);
  g.add(beam);

  g.userData = { outer, inner, beam };
  return g;
}

export function createBossMesh(stageIdx = 0, bossCfg = null) {
  const group = new THREE.Group();
  const styles = ['net', 'rods', 'tongs', 'chopsticks'];
  const style = (bossCfg && bossCfg.style) || styles[stageIdx % styles.length];
  const primaryColor = (bossCfg && bossCfg.color) || (stageIdx >= 6 ? 0xff4757 : stageIdx >= 2 ? 0xffa502 : 0xffd447);
  const emissiveColor = (bossCfg && bossCfg.emissive) || (stageIdx >= 6 ? 0x660b16 : 0x553000);

  const glowMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    emissive: emissiveColor,
    emissiveIntensity: 0.6 + Math.min(0.45, stageIdx * 0.045),
    metalness: 0.78,
    roughness: 0.2,
  });

  if (style === 'net') {
    // Giant Scoop Net Boss
    const rim = new THREE.Mesh(SHARED_GEO.torus, glowMat);
    rim.scale.set(2.5, 2.5, 1.3);
    group.add(rim);

    const net = new THREE.Mesh(
      new THREE.ConeGeometry(2.45, 3.6, 16, 5, true),
      new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        transparent: true,
        opacity: 0.5,
        wireframe: true,
        side: THREE.DoubleSide,
      })
    );
    net.position.set(0, 1.8, 0);
    group.add(net);

    const handle = new THREE.Mesh(SHARED_GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x6b3e1b }));
    handle.scale.set(0.24, 6.5, 0.24);
    handle.position.set(0, 4.4, 2.0);
    handle.rotation.x = -0.3;
    group.add(handle);
  } else if (style === 'rods') {
    // Multi-rod Fishing Boss Rig
    const bar = new THREE.Mesh(SHARED_GEO.box, glowMat);
    bar.scale.set(5.4, 0.65, 0.9);
    bar.position.set(0, 2.0, 0);
    group.add(bar);

    for (let i = -2; i <= 2; i++) {
      const rod = new THREE.Mesh(SHARED_GEO.cyl, new THREE.MeshStandardMaterial({ color: 0x222e3c, metalness: 0.6 }));
      rod.scale.set(0.11, 4.2, 0.11);
      rod.position.set(i * 1.15, 0.4, 0);
      group.add(rod);

      const bobber = new THREE.Mesh(
        SHARED_GEO.sphere,
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xff3b30 : 0xffffff, emissive: 0x441100 })
      );
      bobber.scale.setScalar(0.38);
      bobber.position.set(i * 1.15, -1.65, 0);
      group.add(bobber);
    }
  } else if (style === 'chopsticks') {
    // Giant Chef Chopsticks Boss
    const core = new THREE.Mesh(SHARED_GEO.sphere, glowMat);
    core.scale.set(1.2, 1.05, 1.05);
    core.position.set(0, 2.2, 0);
    group.add(core);

    [-1, 1].forEach((side) => {
      const stick = new THREE.Mesh(
        SHARED_GEO.cone,
        new THREE.MeshStandardMaterial({ color: 0x3b2217, roughness: 0.35, metalness: 0.2 })
      );
      stick.scale.set(0.28, 6.2, 0.28);
      stick.rotation.z = Math.PI + side * 0.24;
      stick.position.set(side * 1.35, -0.35, 0);
      group.add(stick);

      const band = new THREE.Mesh(SHARED_GEO.cyl, glowMat);
      band.scale.set(0.29, 0.85, 0.29);
      band.position.set(side * 1.9, 1.85, 0);
      band.rotation.z = side * 0.24;
      group.add(band);
    });
  } else {
    // Twin Titanium Tongs + Glowing Core
    const core = new THREE.Mesh(SHARED_GEO.sphere, glowMat);
    core.scale.set(1.3, 1.1, 1.1);
    core.position.set(0, 1.8, 0);
    group.add(core);

    [-1, 1].forEach((side) => {
      const tong = new THREE.Mesh(
        SHARED_GEO.box,
        new THREE.MeshStandardMaterial({ color: 0xe6eef5, metalness: 0.92, roughness: 0.14 })
      );
      tong.scale.set(0.38, 4.8, 0.65);
      tong.position.set(side * 1.85, -0.35, 0);
      tong.rotation.z = side * 0.25;
      group.add(tong);

      const tip = new THREE.Mesh(SHARED_GEO.box, glowMat);
      tip.scale.set(0.65, 0.85, 0.8);
      tip.position.set(side * 1.35, -2.5, 0);
      group.add(tip);
    });
  }

  // Menacing aura halo ring(s) for mid-late stage Bosses
  if (stageIdx >= 5) {
    const aura = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: primaryColor, transparent: true, opacity: 0.72 })
    );
    aura.scale.set(3.2, 3.2, 0.6);
    aura.position.set(0, 1.4, -0.5);
    group.add(aura);
  }
  if (stageIdx >= 8) {
    const aura2 = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0xffd447, transparent: true, opacity: 0.75 })
    );
    aura2.scale.set(3.85, 3.85, 0.5);
    aura2.rotation.x = Math.PI * 0.35;
    aura2.position.set(0, 1.4, -0.5);
    group.add(aura2);
  }

  return group;
}

export function createCollectibleMesh(type) {
  const g = new THREE.Group();
  if (type === 'xp') {
    const core = new THREE.Mesh(
      SHARED_GEO.lowSphere,
      new THREE.MeshStandardMaterial({
        color: 0x4df5ff,
        emissive: 0x00a8cc,
        emissiveIntensity: 0.85,
        roughness: 0.15,
      })
    );
    core.scale.setScalar(0.34);
    g.add(core);
  } else if (type === 'coin') {
    const coin = new THREE.Mesh(
      SHARED_GEO.coin,
      new THREE.MeshStandardMaterial({
        color: 0xffd447,
        emissive: 0x805a00,
        emissiveIntensity: 0.55,
        metalness: 0.88,
        roughness: 0.18,
      })
    );
    coin.rotation.x = Math.PI * 0.5;
    g.add(coin);
  } else if (type === 'heal') {
    const kelp = new THREE.Mesh(
      SHARED_GEO.sphere,
      new THREE.MeshStandardMaterial({
        color: 0x4df0a0,
        emissive: 0x107a44,
        emissiveIntensity: 0.8,
      })
    );
    kelp.scale.set(0.32, 0.45, 0.22);
    g.add(kelp);
    const plus = new THREE.Mesh(SHARED_GEO.box, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    plus.scale.set(0.45, 0.14, 0.14);
    plus.position.set(0, 0, 0.2);
    g.add(plus);
    const plusV = plus.clone();
    plusV.rotation.z = Math.PI * 0.5;
    g.add(plusV);
  } else if (type === 'counter') {
    const star = new THREE.Mesh(
      SHARED_GEO.sphere,
      new THREE.MeshStandardMaterial({
        color: 0xffea55,
        emissive: 0xff8800,
        emissiveIntensity: 1.1,
        roughness: 0.1,
      })
    );
    star.scale.setScalar(0.54);
    g.add(star);
    const halo = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0xff5e57 })
    );
    halo.scale.set(0.85, 0.85, 0.85);
    g.add(halo);
    const halo2 = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0xffe566 })
    );
    halo2.scale.set(0.85, 0.85, 0.85);
    halo2.rotation.y = Math.PI * 0.5;
    g.add(halo2);
  } else if (type === 'power_star') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe033,
        emissive: 0xff55cc,
        emissiveIntensity: 0.95,
        metalness: 0.4,
        roughness: 0.15,
      })
    );
    g.add(core);
    const ring = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0xff66dd })
    );
    ring.scale.set(0.82, 0.82, 0.7);
    ring.rotation.x = Math.PI * 0.3;
    g.add(ring);
  } else if (type === 'power_freeze') {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({
        color: 0x9ef6ff,
        emissive: 0x00bfff,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.88,
        roughness: 0.1,
      })
    );
    crystal.scale.set(0.85, 1.15, 0.85);
    g.add(crystal);
    const ring = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0xd9fbff })
    );
    ring.scale.set(0.78, 0.78, 0.6);
    g.add(ring);
  } else if (type === 'power_magnet') {
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xff3b47,
      emissive: 0x660b14,
      emissiveIntensity: 0.6,
      metalness: 0.45,
      roughness: 0.3,
    });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xe6eef5, metalness: 0.85, roughness: 0.2 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 8, 18, Math.PI), redMat);
    arc.rotation.z = Math.PI;
    arc.position.y = 0.08;
    g.add(arc);
    [-0.36, 0.36].forEach((tx) => {
      const tip = new THREE.Mesh(SHARED_GEO.box, tipMat);
      tip.scale.set(0.22, 0.24, 0.22);
      tip.position.set(tx, 0.18, 0);
      g.add(tip);
    });
    const aura = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.78 })
    );
    aura.scale.set(0.82, 0.82, 0.5);
    g.add(aura);
  } else if (type === 'power_garlic') {
    const bulb = new THREE.Mesh(
      SHARED_GEO.sphere,
      new THREE.MeshStandardMaterial({
        color: 0xfff8e7,
        emissive: 0xffe082,
        emissiveIntensity: 0.55,
        roughness: 0.4,
      })
    );
    bulb.scale.set(0.46, 0.42, 0.46);
    g.add(bulb);
    const stem = new THREE.Mesh(
      SHARED_GEO.cone,
      new THREE.MeshStandardMaterial({ color: 0x4df0a0, emissive: 0x108040 })
    );
    stem.scale.set(0.14, 0.48, 0.14);
    stem.position.set(0, 0.46, 0);
    g.add(stem);
    const halo = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshBasicMaterial({ color: 0x4df0a0 })
    );
    halo.scale.set(0.82, 0.82, 0.5);
    halo.rotation.x = Math.PI * 0.5;
    g.add(halo);
  }
  return g;
}

export function createBubbleSphere(radius = 0.2) {
  return new THREE.Mesh(
    SHARED_GEO.lowSphere,
    new THREE.MeshStandardMaterial({
      color: 0xd8faff,
      transparent: true,
      opacity: 0.48,
      roughness: 0.08,
      metalness: 0.1,
      emissive: 0x227799,
      emissiveIntensity: 0.25,
    })
  );
}

const CUSTOMER_SHIRTS = [0xff6b6b, 0x4ecdc4, 0xffbe0b, 0x8338ec, 0x3a86ff, 0xfb5607];
const SKIN_TONES = [0xffd2b5, 0xf4be9c, 0xe8ac84];

export function createHumanMesh(role = 'customer') {
  const root = new THREE.Group();
  const scale = role === 'kid' ? 0.78 : 1.0;
  root.scale.setScalar(scale);

  const skinColor = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x222938, roughness: 0.85 });

  let shirtColor = CUSTOMER_SHIRTS[Math.floor(Math.random() * CUSTOMER_SHIRTS.length)];
  let pantsColor = 0x263242;
  if (role === 'chef') {
    shirtColor = 0xf7f9fb;
    pantsColor = 0x2b2d42;
  } else if (role === 'angler') {
    shirtColor = 0x6b7f52;
    pantsColor = 0x4a4236;
  }

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });

  // Lower legs (visible standing along the rim)
  [-0.22, 0.22].forEach((lx) => {
    const leg = new THREE.Mesh(SHARED_GEO.box, pantsMat);
    leg.scale.set(0.32, 0.9, 0.32);
    leg.position.set(lx, 0.45, 0);
    root.add(leg);
  });

  // Torso pivot so the human can lean over the water tank
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.92, 0);
  root.add(torsoPivot);

  const torso = new THREE.Mesh(SHARED_GEO.box, shirtMat);
  torso.scale.set(0.95, 1.25, 0.56);
  torso.position.set(0, 0.62, 0);
  torsoPivot.add(torso);

  if (role === 'chef') {
    const apron = new THREE.Mesh(
      SHARED_GEO.box,
      new THREE.MeshStandardMaterial({ color: 0xd9383a, roughness: 0.7 })
    );
    apron.scale.set(0.76, 0.95, 0.1);
    apron.position.set(0, 0.45, 0.31);
    torsoPivot.add(apron);

    const scarf = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 })
    );
    scarf.scale.set(0.32, 0.28, 0.7);
    scarf.rotation.x = Math.PI * 0.5;
    scarf.position.set(0, 1.24, 0.02);
    torsoPivot.add(scarf);
  } else if (role === 'angler') {
    const vest = new THREE.Mesh(
      SHARED_GEO.box,
      new THREE.MeshStandardMaterial({ color: 0xb09362, roughness: 0.85 })
    );
    vest.scale.set(1.0, 0.92, 0.6);
    vest.position.set(0, 0.66, 0);
    torsoPivot.add(vest);
  }

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.38, 0);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(SHARED_GEO.sphere, skinMat);
  head.scale.set(0.42, 0.44, 0.42);
  head.position.set(0, 0.34, 0);
  headPivot.add(head);

  // Eyes facing +Z (forward)
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(SHARED_GEO.lowSphere, darkMat);
    eye.scale.setScalar(0.058);
    eye.position.set(ex, 0.38, 0.38);
    headPivot.add(eye);
  });

  // Smile / brows
  const mouth = new THREE.Mesh(
    SHARED_GEO.box,
    new THREE.MeshBasicMaterial({ color: 0x6b2f24 })
  );
  mouth.scale.set(0.18, 0.04, 0.04);
  mouth.position.set(0, 0.22, 0.39);
  headPivot.add(mouth);

  // Role headgear
  if (role === 'chef') {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const band = new THREE.Mesh(SHARED_GEO.cyl, hatMat);
    band.scale.set(0.42, 0.32, 0.42);
    band.position.set(0, 0.72, 0);
    headPivot.add(band);
    const puff = new THREE.Mesh(SHARED_GEO.sphere, hatMat);
    puff.scale.set(0.49, 0.42, 0.49);
    puff.position.set(0, 1.02, 0);
    headPivot.add(puff);
  } else if (role === 'angler') {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xa3926b, roughness: 0.85 });
    const brim = new THREE.Mesh(SHARED_GEO.cyl, hatMat);
    brim.scale.set(0.68, 0.06, 0.68);
    brim.position.set(0, 0.66, 0);
    headPivot.add(brim);
    const crown = new THREE.Mesh(SHARED_GEO.cyl, hatMat);
    crown.scale.set(0.42, 0.3, 0.42);
    crown.position.set(0, 0.82, 0);
    headPivot.add(crown);
  } else {
    const capColor = role === 'kid' ? 0xffd447 : 0x264653;
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.6 });
    const cap = new THREE.Mesh(SHARED_GEO.sphere, capMat);
    cap.scale.set(0.45, 0.26, 0.45);
    cap.position.set(0, 0.56, 0);
    headPivot.add(cap);
    const visor = new THREE.Mesh(SHARED_GEO.box, capMat);
    visor.scale.set(0.48, 0.06, 0.36);
    visor.position.set(0, 0.53, 0.38);
    headPivot.add(visor);
  }

  // Articulated Left & Right Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.62, 1.12, 0);
  torsoPivot.add(leftArmPivot);

  const lArm = new THREE.Mesh(SHARED_GEO.cyl, shirtMat);
  lArm.scale.set(0.14, 0.88, 0.14);
  lArm.position.set(0, -0.42, 0);
  leftArmPivot.add(lArm);
  const lHand = new THREE.Mesh(SHARED_GEO.lowSphere, skinMat);
  lHand.scale.setScalar(0.16);
  lHand.position.set(0, -0.9, 0);
  leftArmPivot.add(lHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.62, 1.12, 0);
  torsoPivot.add(rightArmPivot);

  const rArm = new THREE.Mesh(SHARED_GEO.cyl, shirtMat);
  rArm.scale.set(0.14, 0.88, 0.14);
  rArm.position.set(0, -0.42, 0);
  rightArmPivot.add(rArm);
  const rHand = new THREE.Mesh(SHARED_GEO.lowSphere, skinMat);
  rHand.scale.setScalar(0.16);
  rHand.position.set(0, -0.9, 0);
  rightArmPivot.add(rHand);

  // Role prop attached to right hand
  let prop = null;
  if (role === 'chef') {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      SHARED_GEO.cyl,
      new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.6 })
    );
    pole.scale.set(0.055, 2.2, 0.055);
    pole.rotation.x = Math.PI * 0.4;
    pole.position.set(0, -0.95, 0.92);
    g.add(pole);
    const rim = new THREE.Mesh(
      SHARED_GEO.torus,
      new THREE.MeshStandardMaterial({ color: 0xd9e4ec, metalness: 0.78, roughness: 0.25 })
    );
    rim.scale.set(0.38, 0.38, 0.8);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(0, -1.28, 1.98);
    g.add(rim);
    const net = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.55, 10, 3, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.65 })
    );
    net.position.set(0, -1.52, 1.98);
    g.add(net);
    rightArmPivot.add(g);
    prop = g;
  } else if (role === 'angler') {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(
      SHARED_GEO.cyl,
      new THREE.MeshStandardMaterial({ color: 0x1e2b38, metalness: 0.6, roughness: 0.3 })
    );
    rod.scale.set(0.045, 3.3, 0.045);
    rod.rotation.x = Math.PI * 0.38;
    rod.position.set(0, -0.45, 1.45);
    g.add(rod);
    const line = new THREE.Mesh(
      SHARED_GEO.cyl,
      new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.65 })
    );
    line.scale.set(0.015, 2.2, 0.015);
    line.position.set(0, -1.0, 2.95);
    g.add(line);
    rightArmPivot.add(g);
    prop = g;
  } else if (role === 'customer') {
    const phone = new THREE.Mesh(
      SHARED_GEO.box,
      new THREE.MeshStandardMaterial({ color: 0x181c24, emissive: 0x38bdf8, emissiveIntensity: 0.4 })
    );
    phone.scale.set(0.24, 0.38, 0.05);
    phone.position.set(0, -0.92, 0.14);
    rightArmPivot.add(phone);
    prop = phone;
  }

  root.userData = { role, torsoPivot, headPivot, leftArmPivot, rightArmPivot, prop };
  return root;
}

export function animateHuman(mesh, time, action = 'idle', actionProgress = 0) {
  const { torsoPivot, headPivot, leftArmPivot, rightArmPivot } = mesh.userData || {};
  if (!torsoPivot) return;

  if (action === 'cheer') {
    torsoPivot.rotation.x = 0.08 + Math.sin(time * 9) * 0.08;
    headPivot.rotation.x = -0.1 + Math.abs(Math.sin(time * 10)) * 0.15;
    headPivot.rotation.y = Math.sin(time * 6) * 0.25;
    leftArmPivot.rotation.x = -2.65 + Math.sin(time * 14) * 0.32;
    rightArmPivot.rotation.x = -2.65 + Math.cos(time * 14) * 0.32;
    leftArmPivot.rotation.z = -0.35;
    rightArmPivot.rotation.z = 0.35;
  } else if (action === 'scoop') {
    const dip = Math.sin(Math.min(1, actionProgress) * Math.PI);
    torsoPivot.rotation.x = 0.18 + dip * 0.55;
    headPivot.rotation.x = 0.32 + dip * 0.18;
    headPivot.rotation.y = 0;
    const armAngle = actionProgress < 0.5
      ? -0.25 - actionProgress * 1.15
      : -0.82 - (actionProgress - 0.5) * 1.55;
    rightArmPivot.rotation.x = armAngle;
    leftArmPivot.rotation.x = 0.18 + dip * 0.2;
    leftArmPivot.rotation.z = -0.1;
    rightArmPivot.rotation.z = 0.05;
  } else if (action === 'point') {
    torsoPivot.rotation.x = 0.35 + Math.sin(time * 4.5) * 0.06;
    headPivot.rotation.x = 0.35;
    headPivot.rotation.y = Math.sin(time * 2.5) * 0.18;
    rightArmPivot.rotation.x = -0.95 + Math.sin(time * 8.5) * 0.22;
    leftArmPivot.rotation.x = 0.12 + Math.sin(time * 2.2) * 0.1;
    leftArmPivot.rotation.z = -0.12;
    rightArmPivot.rotation.z = 0.08;
  } else {
    // walk / idle patrol
    torsoPivot.rotation.x = 0.14 + Math.sin(time * 4.2) * 0.05;
    headPivot.rotation.x = 0.28 + Math.sin(time * 2.1) * 0.06;
    headPivot.rotation.y = Math.sin(time * 1.6) * 0.42;
    leftArmPivot.rotation.x = Math.sin(time * 3.8) * 0.28;
    rightArmPivot.rotation.x = -Math.sin(time * 3.8) * 0.25 - 0.18;
    leftArmPivot.rotation.z = -0.06;
    rightArmPivot.rotation.z = 0.06;
  }
}
