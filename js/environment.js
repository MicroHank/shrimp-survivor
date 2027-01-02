// 3D underwater seafood tank environment with scrolling depth cues & overhead humans
import * as THREE from 'three';
import { animateHuman, createHumanMesh } from './models.js';

function makeFloorTexture(colorA, colorB) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tile checkerboard + caustics specks
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);

  ctx.strokeStyle = 'rgba(180, 245, 255, 0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 2, 124, 124);
  ctx.strokeRect(2, 130, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);

  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = `rgba(210, 250, 255, ${0.04 + Math.random() * 0.07})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 12);
  return tex;
}

export class TankEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.floorMat = new THREE.MeshStandardMaterial({
      roughness: 0.52,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 106), this.floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(0, 0, -24);
    floor.receiveShadow = true;
    this.group.add(floor);
    this.floorMesh = floor;

    // Overhead shimmering water surface (kept translucent so humans above are clearly visible)
    this.surfaceMat = new THREE.MeshBasicMaterial({
      color: 0x1aa8c4,
      transparent: true,
      opacity: 0.19,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(24, 106, 16, 20), this.surfaceMat);
    surface.rotation.x = Math.PI * 0.5;
    surface.position.set(0, 6.2, -24);
    this.group.add(surface);
    this.surface = surface;

    // Tank top rim bars & hanging restaurant/pond lamps
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x2f4352, roughness: 0.45, metalness: 0.55 });
    [-7.1, 7.1].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 106), rimMat);
      rail.position.set(rx, 6.24, -24);
      this.group.add(rail);
    });
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.28, 0.65), rimMat);
    backRail.position.set(0, 6.24, -18.5);
    this.group.add(backRail);

    const lampCordMat = new THREE.MeshBasicMaterial({ color: 0x1d2630 });
    const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0x2c3645, metalness: 0.6, roughness: 0.35 });
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe9a6 });
    [-8, -16, -24].forEach((lz) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), lampCordMat);
      cord.position.set(0, 12.2, lz);
      this.group.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.62, 12, 1, true), lampShadeMat);
      shade.position.set(0, 10.6, lz);
      this.group.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lampBulbMat);
      bulb.position.set(0, 10.32, lz);
      this.group.add(bulb);
    });

    // Overhead human crowd container & water surface ripples
    this.humanGroup = new THREE.Group();
    this.group.add(this.humanGroup);
    this.humans = [];
    this.ripples = [];
    this.rippleGeo = new THREE.RingGeometry(0.35, 0.6, 24);
    this.rippleGeo.rotateX(-Math.PI * 0.5);

    // Light rays piercing through water
    this.rays = [];
    const rayGeo = new THREE.PlaneGeometry(3.2, 9.5);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xaef6ff,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ray = new THREE.Mesh(rayGeo, mat);
      ray.position.set(-6 + i * 2.4, 3.3, -10 - i * 6);
      ray.rotation.z = -0.22;
      ray.rotation.y = 0.2;
      this.group.add(ray);
      this.rays.push(ray);
    }

    // Translucent aquarium side walls
    const wallMat = new THREE.MeshBasicMaterial({
      color: 0x8be9ff,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    [-7.2, 7.2].forEach((x) => {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(106, 6.4), wallMat);
      wall.rotation.y = Math.PI * 0.5;
      wall.position.set(x, 3.1, -24);
      this.group.add(wall);
    });

    // Scrolling pillars, rocks, and seaweed clusters along edges
    this.props = [];
    this.pillarMat = new THREE.MeshStandardMaterial({ color: 0x1b6d85, roughness: 0.45, metalness: 0.25 });
    const weedMat = new THREE.MeshStandardMaterial({ color: 0x1fb37e, roughness: 0.7 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b4d5c, roughness: 0.9 });

    const pillarGeo = new THREE.BoxGeometry(0.45, 6.4, 0.45);
    const weedGeo = new THREE.ConeGeometry(0.28, 1.9, 6);
    const rockGeo = new THREE.DodecahedronGeometry(0.62, 0);

    for (let i = 0; i < 10; i++) {
      const z = 8 - i * 7.2;
      const chunk = new THREE.Group();
      chunk.position.set(0, 0, z);

      [-7.05, 7.05].forEach((sideX, sIdx) => {
        const pillar = new THREE.Mesh(pillarGeo, this.pillarMat);
        pillar.position.set(sideX, 3.1, 0);
        chunk.add(pillar);

        // Floor border rock
        const rock = new THREE.Mesh(rockGeo, rockMat);
        rock.scale.set(1.2, 0.65, 1.1);
        rock.position.set(sideX * 0.87 + (Math.random() - 0.5) * 0.6, 0.28, -2 + sIdx * 1.4);
        chunk.add(rock);

        // Swaying seaweed
        const weed = new THREE.Mesh(weedGeo, weedMat);
        weed.position.set(sideX * 0.88, 0.95, 1.5 - sIdx * 0.8);
        weed.userData = { basePhase: Math.random() * Math.PI * 2 };
        chunk.add(weed);
        if (!chunk.userData.weeds) chunk.userData.weeds = [];
        chunk.userData.weeds.push(weed);
      });

      this.group.add(chunk);
      this.props.push(chunk);
    }

    // Ambient bubbles & speed streaks
    this.bubbles = [];
    const bubbleGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: 0xd9fbff,
      transparent: true,
      opacity: 0.45,
    });
    for (let i = 0; i < 48; i++) {
      const b = new THREE.Mesh(bubbleGeo, bubbleMat);
      b.scale.setScalar(0.5 + Math.random() * 1.2);
      b.position.set(
        (Math.random() - 0.5) * 13,
        Math.random() * 6,
        -45 + Math.random() * 55
      );
      b.userData = { rise: 0.8 + Math.random() * 1.8 };
      this.group.add(b);
      this.bubbles.push(b);
    }

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xaef2ff, 0x0b2a3c, 1.05);
    scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff3db, 1.25);
    this.dirLight.position.set(5, 14, 7);
    scene.add(this.dirLight);

    this.accentLight = new THREE.PointLight(0xffd166, 18, 28);
    this.accentLight.position.set(0, 5.2, -4);
    scene.add(this.accentLight);

    // Warm overhead light illuminating the humans above the water
    this.overheadLight = new THREE.PointLight(0xffe7b8, 26, 36);
    this.overheadLight.position.set(0, 10.2, -10);
    scene.add(this.overheadLight);

    // Tracking spotlight used during the 'blackout' tank event
    this.playerSpotLight = new THREE.PointLight(0xfff1c4, 0, 16);
    this.playerSpotLight.position.set(0, 2.5, 1.5);
    scene.add(this.playerSpotLight);

    this.bossMode = false;
    this.activeEventId = null;
    this.savedPalette = null;
    this.baseAccentColor = new THREE.Color(0xffd166);
    this.rebuildHumans(0);
  }

  rebuildHumans(stageIdx = 0) {
    while (this.humanGroup.children.length > 0) {
      this.humanGroup.remove(this.humanGroup.children[0]);
    }
    this.humans = [];

    const rolePools = [
      ['chef', 'customer', 'kid', 'customer', 'chef', 'kid'],           // 1 夜市魚缸
      ['chef', 'customer', 'chef', 'customer', 'kid', 'chef'],          // 2 百元熱炒
      ['angler', 'customer', 'angler', 'angler', 'customer', 'angler'], // 3 釣蝦場
      ['angler', 'chef', 'customer', 'angler', 'chef', 'customer'],     // 4 漁港拍賣
      ['customer', 'kid', 'customer', 'chef', 'kid', 'customer'],       // 5 火鍋冰槽
      ['chef', 'customer', 'chef', 'customer', 'chef', 'customer'],     // 6 炭火燒烤
      ['chef', 'customer', 'chef', 'chef', 'customer', 'chef'],         // 7 高級日料
      ['chef', 'customer', 'chef', 'chef', 'customer', 'chef'],         // 8 鐵板燒
      ['chef', 'chef', 'customer', 'angler', 'chef', 'kid'],            // 9 辦桌巨桶
      ['chef', 'chef', 'chef', 'chef', 'chef', 'chef'],                 // 10 地獄廚房
    ];
    const roles = rolePools[stageIdx % rolePools.length] || rolePools[0];

    const slots = [
      // Left rim (facing +X into the pool)
      { x: -6.2, z: -5.5, axis: 'z', min: -12, max: -2, baseRotY: Math.PI * 0.5 },
      { x: -6.2, z: -13.5, axis: 'z', min: -17, max: -8.5, baseRotY: Math.PI * 0.5 },
      // Right rim (facing -X into the pool)
      { x: 6.2, z: -6.5, axis: 'z', min: -12, max: -2, baseRotY: -Math.PI * 0.5 },
      { x: 6.2, z: -14.0, axis: 'z', min: -17, max: -8.5, baseRotY: -Math.PI * 0.5 },
      // Far counter/edge (facing +Z toward camera so faces & gestures are super clear!)
      { x: -2.4, z: -11.2, axis: 'x', min: -4.8, max: 0.4, baseRotY: 0 },
      { x: 2.4, z: -16.2, axis: 'x', min: -0.4, max: 4.8, baseRotY: 0 },
    ];

    slots.forEach((slot, i) => {
      const mesh = createHumanMesh(roles[i % roles.length]);
      mesh.position.set(slot.x, 6.26, slot.z);
      mesh.rotation.y = slot.baseRotY;
      this.humanGroup.add(mesh);

      this.humans.push({
        mesh,
        slot,
        patrolDir: Math.random() < 0.5 ? 1 : -1,
        patrolSpeed: 0.8 + Math.random() * 0.9,
        action: 'idle',
        actionTimer: 1.5 + Math.random() * 2.5,
        actionDuration: 2.0,
        targetRotY: slot.baseRotY,
        phase: Math.random() * Math.PI * 2,
      });
    });
  }

  triggerHumanAction(targetX, targetZ, action = 'scoop', duration = 1.6) {
    if (!this.humans.length) return;
    // Pick nearest overhead human
    let best = this.humans[0];
    let bestDist = Infinity;
    for (const h of this.humans) {
      const d = Math.hypot(h.mesh.position.x - targetX, h.mesh.position.z - targetZ);
      if (d < bestDist) {
        bestDist = d;
        best = h;
      }
    }
    best.action = action;
    best.actionDuration = duration;
    best.actionTimer = duration;
    const dx = targetX - best.mesh.position.x;
    const dz = targetZ - best.mesh.position.z;
    best.targetRotY = Math.atan2(dx, dz);
  }

  spawnSurfaceRipple(x, z, colorHex = 0xdffaff) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.rippleGeo, mat);
    mesh.position.set(x, 6.18, z);
    this.group.add(mesh);
    this.ripples.push({ mesh, age: 0, dur: 0.95 });
  }

  setPortraitFog(isPortrait) {
    this.isPortraitFog = Boolean(isPortrait);
    if (this.scene && this.scene.fog && !this.eventBlackout) {
      this.scene.fog.density = this.isPortraitFog ? 0.015 : 0.022;
    }
  }

  applyStagePalette(palette, stageIdx = 0) {
    this.savedPalette = palette;
    this.scene.background = new THREE.Color(palette.bg);
    this.scene.fog = new THREE.FogExp2(palette.fog, this.isPortraitFog ? 0.015 : 0.022);
    this.surfaceMat.color.setHex(palette.waterTop);
    this.hemiLight.color.setHex(palette.ambient);
    this.hemiLight.intensity = 1.05;
    this.dirLight.intensity = 1.25;
    this.overheadLight.intensity = 26;
    this.playerSpotLight.intensity = 0;
    this.pillarMat.color.setHex(palette.pillar);
    this.baseAccentColor.setHex(palette.accent);
    this.accentLight.color.copy(this.baseAccentColor);

    if (this.floorMat.map) this.floorMat.map.dispose();
    this.floorMat.map = makeFloorTexture(palette.floorTileA, palette.floorTileB);
    this.floorMat.needsUpdate = true;
    this.bossMode = false;
    this.activeEventId = null;
    this.rebuildHumans(stageIdx);
  }

  setEventMood(eventId) {
    this.activeEventId = eventId || null;
    const p = this.savedPalette;
    const fogD = this.isPortraitFog ? 0.015 : 0.022;
    if (this.activeEventId === 'blackout') {
      this.scene.background = new THREE.Color(0x02060c);
      this.scene.fog = new THREE.FogExp2(0x02060c, 0.048);
      this.hemiLight.intensity = 0.18;
      this.dirLight.intensity = 0.22;
      this.overheadLight.intensity = 4;
      this.playerSpotLight.intensity = 34;
    } else if (this.activeEventId === 'beer_spill') {
      this.scene.background = new THREE.Color(0x472d08);
      this.scene.fog = new THREE.FogExp2(0x472d08, fogD);
      this.hemiLight.color.setHex(0xffe69c);
      this.hemiLight.intensity = 1.25;
      this.dirLight.intensity = 1.4;
      this.overheadLight.intensity = 32;
      this.playerSpotLight.intensity = 0;
    } else {
      if (p) {
        this.scene.background = new THREE.Color(p.bg);
        this.scene.fog = new THREE.FogExp2(p.fog, fogD);
        this.hemiLight.color.setHex(p.ambient);
      }
      this.hemiLight.intensity = 1.05;
      this.dirLight.intensity = 1.25;
      this.overheadLight.intensity = 26;
      this.playerSpotLight.intensity = 0;
    }
  }

  setPlayerLightPos(pos) {
    if (this.playerSpotLight && pos) {
      this.playerSpotLight.position.set(pos.x, pos.y + 0.6, pos.z + 1.8);
    }
  }

  setBossMood(active) {
    this.bossMode = active;
  }

  update(dt, time, forwardSpeed) {
    if (this.floorMat.map) {
      this.floorMat.map.offset.y += (forwardSpeed * dt) / 7.5;
    }

    for (const chunk of this.props) {
      chunk.position.z += forwardSpeed * dt;
      if (chunk.position.z > 12) {
        chunk.position.z -= 72;
      }
      if (chunk.userData.weeds) {
        for (const w of chunk.userData.weeds) {
          w.rotation.z = Math.sin(time * 2.8 + w.userData.basePhase) * 0.22;
        }
      }
    }

    const bubbleMult = this.activeEventId === 'aerator_surge' ? 3.2 : this.activeEventId === 'beer_spill' ? 2.5 : 1.0;
    for (const b of this.bubbles) {
      b.position.y += b.userData.rise * bubbleMult * dt;
      b.position.z += forwardSpeed * 0.65 * dt;
      b.position.x += Math.sin(time * 2.5 + b.position.y) * 0.15 * dt;
      if (b.position.y > 6.2) b.position.y = 0.2;
      if (b.position.z > 10) b.position.z = -46 - Math.random() * 6;
    }

    for (let i = 0; i < this.rays.length; i++) {
      this.rays[i].material.opacity = this.activeEventId === 'blackout' ? 0.01 : 0.055 + Math.sin(time * 1.4 + i) * 0.028;
    }

    // Animate overhead humans walking, pointing, scooping, and cheering
    const humanRate = this.activeEventId === 'tour_group' ? 2.2 : 1.0;
    for (const h of this.humans) {
      h.actionTimer -= dt * humanRate;
      if (h.actionTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.48) {
          h.action = 'idle';
          h.actionDuration = 2.4 + Math.random() * 2.2;
          h.targetRotY = h.slot.baseRotY;
        } else if (roll < 0.82) {
          h.action = 'point';
          h.actionDuration = 1.6 + Math.random() * 1.4;
          h.targetRotY = h.slot.baseRotY + (Math.random() - 0.5) * 0.6;
        } else {
          h.action = 'scoop';
          h.actionDuration = 1.6;
          h.targetRotY = h.slot.baseRotY;
          this.spawnSurfaceRipple(
            h.mesh.position.x * 0.55,
            h.mesh.position.z + (h.slot.axis === 'x' ? 2.2 : 0),
            0xc8f7ff
          );
        }
        h.actionTimer = h.actionDuration;
      }

      if (h.action === 'idle') {
        if (h.slot.axis === 'z') {
          h.mesh.position.z += h.patrolDir * h.patrolSpeed * dt;
          if (h.mesh.position.z > h.slot.max) h.patrolDir = -1;
          if (h.mesh.position.z < h.slot.min) h.patrolDir = 1;
        } else {
          h.mesh.position.x += h.patrolDir * h.patrolSpeed * dt;
          if (h.mesh.position.x > h.slot.max) h.patrolDir = -1;
          if (h.mesh.position.x < h.slot.min) h.patrolDir = 1;
        }
        h.mesh.position.y = 6.26 + Math.abs(Math.sin(time * 5.2 + h.phase)) * 0.08;
      } else {
        h.mesh.position.y = 6.26;
      }

      // Smooth yaw turn
      let diff = h.targetRotY - h.mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      h.mesh.rotation.y += diff * Math.min(1, dt * 6.5);

      const prog = Math.max(0, Math.min(1, 1 - h.actionTimer / Math.max(0.1, h.actionDuration)));
      animateHuman(h.mesh, time + h.phase, h.action, prog);
    }

    // Update water surface ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      const pct = r.age / r.dur;
      r.mesh.scale.setScalar(0.6 + pct * 4.2);
      r.mesh.material.opacity = Math.max(0, 0.85 * (1 - pct));
      if (pct >= 1) {
        this.group.remove(r.mesh);
        r.mesh.material.dispose();
        this.ripples.splice(i, 1);
      }
    }

    if (this.bossMode) {
      const pulse = (Math.sin(time * 5.2) + 1) * 0.5;
      this.accentLight.color.setHex(pulse > 0.45 ? 0xff4757 : 0xffaa33);
      this.accentLight.intensity = 22 + pulse * 10;
    } else {
      this.accentLight.color.copy(this.baseAccentColor);
      this.accentLight.intensity = 16;
    }
  }
}
