// Expansive Myanmar City Open World (Yangon & Mandalay inspired)
(function (global) {
  const ROAD_COORDS = [-180, -90, 0, 90, 180];
  const ROAD_WIDTH = 16;

  const LANDMARKS = [
    { id: 'sule_hotel', name: 'Sule Heritage Hotel', x: -24, z: -20, badge: 'HOTEL' },
    { id: 'pagoda_gate', name: 'Golden Pagoda Gate', x: 135, z: -102, badge: 'PAGODA' },
    { id: 'tea_shop', name: 'Shwe Tea Shop (လက်ဖက်ရည်ဆိုင်)', x: -135, z: 18, badge: 'TEA SHOP' },
    { id: 'ybs_hub', name: 'YBS Central Terminal', x: 24, z: 105, badge: 'YBS STOP' },
    { id: 'mandalay_plaza', name: 'Mandalay Royal Plaza', x: -135, z: -108, badge: 'PLAZA' },
    { id: 'inya_suites', name: 'Inya Lakeside Suites', x: 135, z: 20, badge: 'HOTEL' },
    { id: 'city_hall', name: 'Colonial City Hall', x: -66, z: 66, badge: 'HERITAGE' },
    { id: 'roundabout_park', name: 'Independence Roundabout', x: 112, z: 90, badge: 'PARK' }
  ];

  const FUEL_STATIONS = [
    { name: 'Yangon Central ဆီဆိုင်', x: -42, z: 16 },
    { name: 'Mandalay East ဆီဆိုင်', x: 135, z: -72 }
  ];

  const ROUNDABOUTS = [
    { x: -90, z: 0, outerR: 22, innerR: 9.5 },
    { x: 90, z: 90, outerR: 22, innerR: 9.5 }
  ];

  const SPEED_BUMPS = [
    { x: -45, z: 0, axis: 'x' },
    { x: 45, z: 90, axis: 'x' },
    { x: 0, z: 45, axis: 'z' },
    { x: -90, z: -45, axis: 'z' }
  ];

  class MyanmarWorld {
    constructor(scene) {
      this.scene = scene;
      this.colliders = []; // { minX, maxX, minZ, maxZ }
      this.trafficLights = [];
      this.aiTraffic = [];
      this.nightEmissives = [];
      this.streetLamps = [];
      this.pagodaGoldMat = null;
      this.skyDome = null;
      this.skyMat = null;
      this.sunLight = null;
      this.hemiLight = null;

      this.mission = {
        state: 'pickup', // 'pickup' | 'dropoff'
        from: null,
        to: null,
        reward: 0,
        smoothScore: 100
      };

      this.pickupMarker = null;
      this.dropoffMarker = null;
      this.npcGroup = null;
      this.npcArmL = null;
      this.npcArmR = null;

      this.buildSkyAndLights();
      this.buildGroundAndRoads();
      this.buildRoundabouts();
      this.buildFlyover();
      this.buildSpeedBumps();
      this.buildGoldenPagoda();
      this.buildCityBuildings();
      this.buildFuelStations();
      this.buildBusStops();
      this.buildTreesInstanced();
      this.buildTrafficLights();
      this.buildAITraffic();
      this.buildMissionMarkers();
      this.assignNewMission();
    }

    buildSkyAndLights() {
      this.skyMat = MDTextures.createSkyDomeMaterial();
      this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 20), this.skyMat);
      this.scene.add(this.skyDome);

      this.hemiLight = new THREE.HemisphereLight('#cfe8ff', '#4b5542', 0.85);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight('#fff5de', 1.35);
      this.sunLight.position.set(110, 180, 90);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 20;
      this.sunLight.shadow.camera.far = 420;
      const d = 140;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      this.scene.fog = new THREE.FogExp2('#b6dcf5', 0.0022);
    }

    buildGroundAndRoads() {
      const groundTex = MDTextures.createGroundTexture();
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(760, 760),
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.scene.add(ground);

      const asphaltTex = MDTextures.createAsphaltTexture();
      const zebraTex = MDTextures.createZebraTexture();
      const zebraMat = new THREE.MeshStandardMaterial({ map: zebraTex, roughness: 0.82 });

      // N-S and E-W Avenues
      ROAD_COORDS.forEach((coord) => {
        // Horizontal E-W
        const texH = asphaltTex.clone();
        texH.needsUpdate = true;
        texH.repeat.set(1, 24);
        const roadH = new THREE.Mesh(
          new THREE.PlaneGeometry(ROAD_WIDTH, 480),
          new THREE.MeshStandardMaterial({ map: texH, roughness: 0.82 })
        );
        roadH.rotation.x = -Math.PI / 2;
        roadH.rotation.z = Math.PI / 2;
        roadH.position.set(0, 0.02, coord);
        roadH.receiveShadow = true;
        this.scene.add(roadH);

        // Vertical N-S
        const texV = asphaltTex.clone();
        texV.needsUpdate = true;
        texV.repeat.set(1, 24);
        const roadV = new THREE.Mesh(
          new THREE.PlaneGeometry(ROAD_WIDTH, 480),
          new THREE.MeshStandardMaterial({ map: texV, roughness: 0.82 })
        );
        roadV.rotation.x = -Math.PI / 2;
        roadV.position.set(coord, 0.03, 0);
        roadV.receiveShadow = true;
        this.scene.add(roadV);
      });

      // Zebra crossings at main intersections
      [-90, 0, 90].forEach((ix) => {
        [-90, 0, 90].forEach((iz) => {
          if ((ix === -90 && iz === 0) || (ix === 90 && iz === 90)) return; // roundabout
          const z1 = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH - 1, 3.4), zebraMat);
          z1.rotation.x = -Math.PI / 2;
          z1.position.set(ix, 0.045, iz - 10.5);
          this.scene.add(z1);

          const z2 = z1.clone();
          z2.position.set(ix, 0.045, iz + 10.5);
          this.scene.add(z2);

          const z3 = z1.clone();
          z3.rotation.z = Math.PI / 2;
          z3.position.set(ix - 10.5, 0.045, iz);
          this.scene.add(z3);

          const z4 = z3.clone();
          z4.position.set(ix + 10.5, 0.045, iz);
          this.scene.add(z4);
        });
      });
    }

    buildRoundabouts() {
      const roadMat = new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.84 });
      const curbMat = new THREE.MeshStandardMaterial({ color: '#c8ccd4', roughness: 0.65 });
      const grassMat = new THREE.MeshStandardMaterial({ color: '#3b6e3c', roughness: 0.9 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#e5b84b', metalness: 0.78, roughness: 0.25 });

      ROUNDABOUTS.forEach((rb) => {
        const ring = new THREE.Mesh(new THREE.RingGeometry(rb.innerR, rb.outerR, 40), roadMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(rb.x, 0.042, rb.z);
        ring.receiveShadow = true;
        this.scene.add(ring);

        const island = new THREE.Mesh(new THREE.CylinderGeometry(rb.innerR, rb.innerR + 0.4, 0.55, 32), curbMat);
        island.position.set(rb.x, 0.27, rb.z);
        this.scene.add(island);

        const turf = new THREE.Mesh(new THREE.CylinderGeometry(rb.innerR - 0.8, rb.innerR - 0.8, 0.58, 32), grassMat);
        turf.position.set(rb.x, 0.28, rb.z);
        this.scene.add(turf);

        // Independence Monument Obelisk
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.4, 8), curbMat);
        base.position.set(rb.x, 1.2, rb.z);
        this.scene.add(base);

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.4, 11, 8), curbMat);
        spire.position.set(rb.x, 7.2, rb.z);
        spire.castShadow = true;
        this.scene.add(spire);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 8), goldMat);
        tip.position.set(rb.x, 13.7, rb.z);
        this.scene.add(tip);

        this.colliders.push({
          minX: rb.x - rb.innerR + 0.5,
          maxX: rb.x + rb.innerR - 0.5,
          minZ: rb.z - rb.innerR + 0.5,
          maxZ: rb.z + rb.innerR - 0.5
        });
      });
    }

    buildFlyover() {
      // Flyover along x = 0 spanning z = -152 to -28 over the z = -90 avenue
      const deckMat = new THREE.MeshStandardMaterial({ color: '#39404d', roughness: 0.78 });
      const railMat = new THREE.MeshStandardMaterial({ color: '#d0d5dd', roughness: 0.55 });
      const pillarMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.7 });

      // Build segmented ramp + flat bridge deck matching getElevationAt
      const segs = 28;
      const zStart = -152;
      const zEnd = -28;
      const dz = (zEnd - zStart) / segs;

      for (let i = 0; i < segs; i++) {
        const z0 = zStart + i * dz;
        const z1 = z0 + dz;
        const y0 = this.computeFlyoverHeight(z0);
        const y1 = this.computeFlyoverHeight(z1);
        const midZ = (z0 + z1) * 0.5;
        const midY = (y0 + y1) * 0.5;
        const len = Math.hypot(dz, y1 - y0);
        const slope = Math.atan2(y1 - y0, dz);

        const seg = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.5, len + 0.2), deckMat);
        seg.position.set(0, midY - 0.25, midZ);
        seg.rotation.x = -slope;
        seg.receiveShadow = true;
        seg.castShadow = true;
        this.scene.add(seg);

        // Guard rails
        [-4.6, 4.6].forEach((rx) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.75, len + 0.15), railMat);
          rail.position.set(rx, midY + 0.35, midZ);
          rail.rotation.x = -slope;
          this.scene.add(rail);
        });
      }

      // Support piers on either side of z = -90 avenue
      [-104, -76].forEach((pz) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.0, 1.8), pillarMat);
        pier.position.set(0, 2.4, pz);
        pier.castShadow = true;
        this.scene.add(pier);
      });
    }

    computeFlyoverHeight(z) {
      // Ramp up -152..-112, flat -112..-68 at y=5.2, ramp down -68..-28
      if (z < -152 || z > -28) return 0;
      if (z >= -112 && z <= -68) return 5.2;
      if (z < -112) {
        const t = (z - (-152)) / 40;
        return 5.2 * 0.5 * (1 - Math.cos(Math.PI * t));
      }
      const t = (z - (-68)) / 40;
      return 5.2 * 0.5 * (1 + Math.cos(Math.PI * t));
    }

    buildSpeedBumps() {
      const bumpMat = new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.6 });
      SPEED_BUMPS.forEach((sb) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 14.5, 10), bumpMat);
        if (sb.axis === 'x') {
          mesh.rotation.x = Math.PI / 2;
        } else {
          mesh.rotation.z = Math.PI / 2;
        }
        mesh.position.set(sb.x, 0.04, sb.z);
        this.scene.add(mesh);
      });
    }

    getElevationAt(x, z, currentY) {
      // Hill under Golden Pagoda (centered at 135, -135)
      const dxP = x - 135;
      const dzP = z - (-135);
      const distP = Math.hypot(dxP, dzP);
      if (distP < 34) {
        const t = 1 - distP / 34;
        return 3.2 * Math.sin(t * Math.PI * 0.5);
      }

      // Flyover check
      if (Math.abs(x) < 4.7 && z >= -152 && z <= -28) {
        if (currentY > 1.1 || z < -138 || z > -42) {
          return this.computeFlyoverHeight(z);
        }
      }

      // Speed bumps
      let bump = 0;
      for (const sb of SPEED_BUMPS) {
        const dist = sb.axis === 'x' ? Math.abs(x - sb.x) + Math.abs(z - sb.z) * 0.02 : Math.abs(z - sb.z) + Math.abs(x - sb.x) * 0.02;
        if (dist < 0.7 && Math.abs(sb.axis === 'x' ? z - sb.z : x - sb.x) < 7.5) {
          bump = Math.max(bump, 0.16 * Math.cos((dist / 0.7) * (Math.PI / 2)));
        }
      }
      return bump;
    }

    buildGoldenPagoda() {
      const cx = 135, cz = -135;
      const hillMat = new THREE.MeshStandardMaterial({ color: '#536b43', roughness: 0.92 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.68 });
      this.pagodaGoldMat = MDTextures.createPagodaGoldMaterial();

      const hill = new THREE.Mesh(new THREE.CylinderGeometry(24, 34, 3.2, 24), hillMat);
      hill.position.set(cx, 1.6, cz);
      hill.receiveShadow = true;
      this.scene.add(hill);

      const terrace = new THREE.Mesh(new THREE.BoxGeometry(30, 1.2, 30), stoneMat);
      terrace.position.set(cx, 3.6, cz);
      this.scene.add(terrace);

      // Multi-tiered Golden Bell Stupa
      const base1 = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 16), this.pagodaGoldMat);
      base1.position.set(cx, 5.2, cz);
      this.scene.add(base1);

      const base2 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 7.6, 4.5, 16), this.pagodaGoldMat);
      base2.position.set(cx, 8.5, cz);
      this.scene.add(base2);

      const bell = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 5.5, 9.5, 24), this.pagodaGoldMat);
      bell.position.set(cx, 15.2, cz);
      bell.castShadow = true;
      this.scene.add(bell);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 13.5, 20), this.pagodaGoldMat);
      spire.position.set(cx, 26.5, cz);
      this.scene.add(spire);

      // 4 smaller corner stupas
      [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(([ox, oz]) => {
        const s = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.2, 12), this.pagodaGoldMat);
        s.position.set(cx + ox, 7.2, cz + oz);
        this.scene.add(s);
      });

      // Warm Pagoda Floodlight
      const pLight = new THREE.PointLight('#ffcf60', 2.4, 75);
      pLight.position.set(cx, 20, cz);
      this.scene.add(pLight);

      this.colliders.push({ minX: cx - 15, maxX: cx + 15, minZ: cz - 15, maxZ: cz + 15 });
    }

    buildCityBuildings() {
      const colTex = MDTextures.createColonialFacadeTexture();
      const colonialMat = new THREE.MeshStandardMaterial({ map: colTex, roughness: 0.72 });
      const sidewalkTex = MDTextures.createSidewalkTexture();
      const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 });

      const modernColors = ['#586b82', '#707885', '#465c6e', '#7e6f63'];
      const modernMats = modernColors.map((hex) => {
        const tex = MDTextures.createModernFacadeTexture(hex, false);
        const emTex = MDTextures.createModernFacadeTexture(hex, true);
        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: emTex,
          emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.0,
          roughness: 0.45,
          metalness: 0.25
        });
        this.nightEmissives.push(mat);
        return mat;
      });

      // City block centers between ROAD_COORDS [-180, -90, 0, 90, 180]
      const blockCenters = [-135, -45, 45, 135];
      blockCenters.forEach((bx, bi) => {
        blockCenters.forEach((bz, bj) => {
          // Leave NE block (135, -135) for Golden Pagoda!
          if (bx === 135 && bz === -135) return;

          // Raised sidewalk pad inside each block
          const pad = new THREE.Mesh(new THREE.BoxGeometry(66, 0.24, 66), sidewalkMat);
          pad.position.set(bx, 0.12, bz);
          pad.receiveShadow = true;
          this.scene.add(pad);

          // Place 2-3 buildings per block with open courtyards
          const seed = (bi * 7 + bj * 11) % 4;
          const spots = [
            [bx - 16, bz - 16, 22, 22],
            [bx + 16, bz - 15, 22, 20],
            [bx - 14, bz + 16, 24, 20]
          ];

          spots.forEach(([sx, sz, w, d], k) => {
            // Skip near fuel station 1 (-42, 16) or 2 (135, -72)
            if (Math.hypot(sx - (-42), sz - 16) < 22) return;
            if (Math.hypot(sx - 135, sz - (-72)) < 22) return;

            const isColonial = (seed + k) % 3 === 0;
            const h = isColonial ? 14 + (k * 3) : 22 + ((bi + bj + k) % 4) * 9;
            const mat = isColonial ? colonialMat : modernMats[(bi + bj + k) % modernMats.length];

            const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            bldg.position.set(sx, h * 0.5 + 0.2, sz);
            bldg.castShadow = true;
            bldg.receiveShadow = true;
            this.scene.add(bldg);

            // Colonial pitched roof or cornice
            if (isColonial) {
              const roof = new THREE.Mesh(
                new THREE.ConeGeometry(w * 0.72, 4.5, 4),
                new THREE.MeshStandardMaterial({ color: '#7a2f24', roughness: 0.78 })
              );
              roof.rotation.y = Math.PI / 4;
              roof.position.set(sx, h + 2.4, sz);
              this.scene.add(roof);
            }

            this.colliders.push({
              minX: sx - w * 0.5 - 0.5,
              maxX: sx + w * 0.5 + 0.5,
              minZ: sz - d * 0.5 - 0.5,
              maxZ: sz + d * 0.5 + 0.5
            });
          });

          // Roadside Tea Shop (လက်ဖက်ရည်ဆိုင်) in selected blocks
          if ((bi + bj) % 2 === 0) {
            this.buildTeaShop(bx + 18, bz + 18);
          }
        });
      });

      // Sule Heritage Hotel Sign & Mandalay Plaza Sign
      const hotelSign = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 3.2),
        new THREE.MeshBasicMaterial({ map: MDTextures.createSignTexture('SULE HOTEL', '#132438', '#f5c249', 'VIP TAXI PICKUP') })
      );
      hotelSign.position.set(-29, 7.5, -18);
      hotelSign.rotation.y = Math.PI;
      this.scene.add(hotelSign);
    }

    buildTeaShop(x, z) {
      const tarpMat = new THREE.MeshStandardMaterial({ color: '#c93b2b', roughness: 0.8, side: THREE.DoubleSide });
      const poleMat = new THREE.MeshStandardMaterial({ color: '#c4c9d0', metalness: 0.6 });
      const signTex = MDTextures.createSignTexture('လက်ဖက်ရည်ဆိုင်', '#1f4d3a', '#ffe38c', 'MYANMAR TEA SHOP');

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 5.2), tarpMat);
      canopy.position.set(x, 3.1, z);
      canopy.rotation.z = 0.06;
      this.scene.add(canopy);

      [[-3.2, -2.2], [3.2, -2.2], [-3.2, 2.2], [3.2, 2.2]].forEach(([ox, oz]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 6), poleMat);
        pole.position.set(x + ox, 1.5, z + oz);
        this.scene.add(pole);
      });

      // Colorful plastic low tables & stools
      const stoolColors = ['#2e86de', '#ee5253', '#10ac84'];
      for (let i = 0; i < 3; i++) {
        const tbl = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.55, 0.85),
          new THREE.MeshStandardMaterial({ color: '#d8cfc0' })
        );
        tbl.position.set(x - 2 + i * 2, 0.45, z);
        this.scene.add(tbl);

        const st = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.24, 0.36, 8),
          new THREE.MeshStandardMaterial({ color: stoolColors[i] })
        );
        st.position.set(x - 2 + i * 2, 0.35, z + 0.8);
        this.scene.add(st);
      }

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.5),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      sign.position.set(x, 3.9, z + 2.5);
      this.scene.add(sign);
    }

    buildFuelStations() {
      const canopyMat = new THREE.MeshStandardMaterial({ color: '#1b3d6e', roughness: 0.4 });
      const trimMat = new THREE.MeshStandardMaterial({ color: '#f5b82e', emissive: '#f5b82e', emissiveIntensity: 0.3 });
      const pumpMat = new THREE.MeshStandardMaterial({ color: '#d63031', roughness: 0.35 });
      const signTex = MDTextures.createSignTexture('ဆီဆိုင် • FUEL', '#122238', '#44e888', 'PULL IN TO REFUEL');

      FUEL_STATIONS.forEach((fs) => {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 9), canopyMat);
        roof.position.set(fs.x, 4.8, fs.z);
        roof.castShadow = true;
        this.scene.add(roof);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.35, 9.2), trimMat);
        stripe.position.set(fs.x, 4.5, fs.z);
        this.scene.add(stripe);

        [[-5.5, -3.2], [5.5, -3.2], [-5.5, 3.2], [5.5, 3.2]].forEach(([ox, oz]) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.6, 10), new THREE.MeshStandardMaterial({ color: '#dfe4ea' }));
          col.position.set(fs.x + ox, 2.3, fs.z + oz);
          this.scene.add(col);
        });

        [-2.2, 2.2].forEach((ox) => {
          const pump = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.6), pumpMat);
          pump.position.set(fs.x + ox, 0.9, fs.z);
          this.scene.add(pump);
        });

        const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.4), new THREE.MeshBasicMaterial({ map: signTex }));
        sign.position.set(fs.x, 5.9, fs.z - 4.6);
        sign.rotation.y = Math.PI;
        this.scene.add(sign);
        const sign2 = sign.clone();
        sign2.position.set(fs.x, 5.9, fs.z + 4.6);
        sign2.rotation.y = 0;
        this.scene.add(sign2);

        // Glowing green refuel bay ring
        const pad = new THREE.Mesh(
          new THREE.RingGeometry(4.2, 4.8, 32),
          new THREE.MeshBasicMaterial({ color: '#2ed573', side: THREE.DoubleSide })
        );
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(fs.x, 0.08, fs.z);
        this.scene.add(pad);
      });
    }

    buildBusStops() {
      const signTex = MDTextures.createSignTexture('YBS မှတ်တိုင်', '#f5a623', '#11161f', 'BUS STOP');
      const shelterSpots = [
        { x: -12, z: 36, rotY: Math.PI / 2 },
        { x: 32, z: 12, rotY: 0 },
        { x: 12, z: 105, rotY: -Math.PI / 2 }
      ];
      const metalMat = new THREE.MeshStandardMaterial({ color: '#374151', metalness: 0.6 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#f5a623', roughness: 0.4 });

      shelterSpots.forEach((bs) => {
        const g = new THREE.Group();
        g.position.set(bs.x, 0, bs.z);
        g.rotation.y = bs.rotY;

        const r = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.16, 2.2), roofMat);
        r.position.set(0, 2.6, 0);
        g.add(r);

        const back = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 0.12), metalMat);
        back.position.set(0, 1.3, -0.95);
        g.add(back);

        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshBasicMaterial({ map: signTex }));
        sign.position.set(0, 3.15, 0.2);
        g.add(sign);

        this.scene.add(g);
      });
    }

    buildTreesInstanced() {
      // Palm trees along boulevards + Banyan trees in parks/blocks (InstancedMesh for 60 FPS!)
      const palmPositions = [];
      const banyanPositions = [];

      ROAD_COORDS.forEach((rc) => {
        for (let p = -165; p <= 165; p += 32) {
          if (ROAD_COORDS.some((o) => Math.abs(p - o) < 18)) continue;
          palmPositions.push([rc - 10.5, p]);
          palmPositions.push([rc + 10.5, p]);
        }
      });

      [-135, -45, 45, 135].forEach((bx) => {
        [-135, -45, 45, 135].forEach((bz) => {
          if (bx === 135 && bz === -135) return;
          banyanPositions.push([bx + 20, bz - 20]);
          banyanPositions.push([bx - 22, bz + 22]);
        });
      });

      const dummy = new THREE.Object3D();

      // Palms
      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 6.5, 7);
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#7a5c43', roughness: 0.9 });
      const crownGeo = new THREE.ConeGeometry(2.6, 2.0, 7);
      const palmLeafMat = new THREE.MeshStandardMaterial({ color: '#2e7d32', roughness: 0.78 });

      const palmTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
      const palmCrowns = new THREE.InstancedMesh(crownGeo, palmLeafMat, palmPositions.length);

      palmPositions.forEach(([x, z], i) => {
        dummy.position.set(x, 3.25, z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        palmTrunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 6.8, z);
        dummy.updateMatrix();
        palmCrowns.setMatrixAt(i, dummy.matrix);
      });
      this.scene.add(palmTrunks, palmCrowns);

      // Banyan Trees (thick trunk + wide spreading canopy)
      const bTrunkGeo = new THREE.CylinderGeometry(0.55, 0.95, 4.5, 8);
      const bCanopyGeo = new THREE.DodecahedronGeometry(4.2, 1);
      const bCanopyMat = new THREE.MeshStandardMaterial({ color: '#245e28', roughness: 0.85 });

      const bTrunks = new THREE.InstancedMesh(bTrunkGeo, trunkMat, banyanPositions.length);
      const bCanopies = new THREE.InstancedMesh(bCanopyGeo, bCanopyMat, banyanPositions.length);

      banyanPositions.forEach(([x, z], i) => {
        dummy.position.set(x, 2.25, z);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bTrunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 6.0, z);
        dummy.scale.set(1.2, 0.78, 1.2);
        dummy.updateMatrix();
        bCanopies.setMatrixAt(i, dummy.matrix);
      });
      this.scene.add(bTrunks, bCanopies);
    }

    buildTrafficLights() {
      const poleMat = new THREE.MeshStandardMaterial({ color: '#222831', metalness: 0.6 });
      const spots = [
        [10, 10, 0], [-10, -10, 0],
        [-80, -80, 1], [100, 10, 1], [10, 100, 0]
      ];
      spots.forEach(([x, z, phaseOffset]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.4, 8), poleMat);
        pole.position.set(x, 2.7, z);
        this.scene.add(pole);

        const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.7, 0.65), poleMat);
        box.position.set(x, 5.2, z);
        this.scene.add(box);

        const redMat = new THREE.MeshBasicMaterial({ color: '#330000' });
        const ambMat = new THREE.MeshBasicMaterial({ color: '#332200' });
        const grnMat = new THREE.MeshBasicMaterial({ color: '#003311' });

        [
          [5.65, redMat],
          [5.20, ambMat],
          [4.75, grnMat]
        ].forEach(([ly, mat]) => {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat);
          bulb.position.set(x, ly, z + 0.34);
          this.scene.add(bulb);
          const bulb2 = bulb.clone();
          bulb2.position.set(x + 0.34, ly, z);
          this.scene.add(bulb2);
        });

        this.trafficLights.push({ x, z, phaseOffset, redMat, ambMat, grnMat, state: 'green' });
      });
    }

    buildAITraffic() {
      const colors = ['#d63031', '#0984e3', '#f5f6fa', '#fdcb6e', '#00b894', '#636e72'];
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#17191f', roughness: 0.8 });

      const lanes = [
        { axis: 'x', fixed: 4.0, dir: 1 },
        { axis: 'x', fixed: -4.0, dir: -1 },
        { axis: 'x', fixed: 94.0, dir: 1 },
        { axis: 'x', fixed: -94.0, dir: -1 },
        { axis: 'z', fixed: 4.0, dir: 1 },
        { axis: 'z', fixed: -4.0, dir: -1 },
        { axis: 'z', fixed: 94.0, dir: 1 },
        { axis: 'z', fixed: -94.0, dir: -1 }
      ];

      for (let i = 0; i < 14; i++) {
        const lane = lanes[i % lanes.length];
        const isBus = i % 5 === 0;
        const grp = new THREE.Group();
        const col = isBus ? '#f5a623' : colors[i % colors.length];
        const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.3 });

        const body = new THREE.Mesh(
          new THREE.BoxGeometry(isBus ? 2.2 : 1.75, isBus ? 2.2 : 0.75, isBus ? 6.8 : 4.2),
          mat
        );
        body.position.y = isBus ? 1.45 : 0.65;
        body.castShadow = true;
        grp.add(body);

        if (!isBus) {
          const cab = new THREE.Mesh(
            new THREE.BoxGeometry(1.45, 0.52, 2.0),
            new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: 0.2 })
          );
          cab.position.set(0, 1.25, 0.1);
          grp.add(cab);
        }

        [[-0.85, -1.2], [0.85, -1.2], [-0.85, 1.2], [0.85, 1.2]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), wheelMat);
          w.rotation.z = Math.PI / 2;
          w.position.set(wx, 0.32, wz);
          grp.add(w);
        });

        const startCoord = -190 + (i * 31) % 380;
        if (lane.axis === 'x') {
          grp.position.set(startCoord, 0, lane.fixed);
          grp.rotation.y = lane.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        } else {
          grp.position.set(lane.fixed, 0, startCoord);
          grp.rotation.y = lane.dir > 0 ? Math.PI : 0;
        }

        this.scene.add(grp);
        this.aiTraffic.push({
          mesh: grp,
          axis: lane.axis,
          dir: lane.dir,
          speed: isBus ? 11 : 14 + (i % 4) * 2
        });
      }
    }

    buildMissionMarkers() {
      const ringGeo = new THREE.RingGeometry(2.6, 3.2, 28);
      this.pickupMarker = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: '#44d9e8', side: THREE.DoubleSide })
      );
      this.pickupMarker.rotation.x = -Math.PI / 2;
      this.scene.add(this.pickupMarker);

      this.dropoffMarker = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: '#f5c249', side: THREE.DoubleSide })
      );
      this.dropoffMarker.rotation.x = -Math.PI / 2;
      this.dropoffMarker.visible = false;
      this.scene.add(this.dropoffMarker);

      // 3D Waiting VIP NPC Passenger
      this.npcGroup = new THREE.Group();
      const longyiMat = new THREE.MeshStandardMaterial({ color: '#1b4f72', roughness: 0.7 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: '#f4f6f9', roughness: 0.6 });
      const skinMat = new THREE.MeshStandardMaterial({ color: '#d49e72', roughness: 0.65 });

      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.85, 10), longyiMat);
      legs.position.y = 0.42;
      this.npcGroup.add(legs);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.26), shirtMat);
      torso.position.y = 1.12;
      this.npcGroup.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), skinMat);
      head.position.y = 1.58;
      this.npcGroup.add(head);

      this.npcArmR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), shirtMat);
      this.npcArmR.position.set(0.32, 1.32, 0);
      this.npcGroup.add(this.npcArmR);

      const suitcase = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.36, 0.20),
        new THREE.MeshStandardMaterial({ color: '#8e44ad', roughness: 0.5 })
      );
      suitcase.position.set(-0.42, 0.20, 0);
      this.npcGroup.add(suitcase);

      this.scene.add(this.npcGroup);
    }

    assignNewMission() {
      const fromIdx = Math.floor(Math.random() * LANDMARKS.length);
      let toIdx = Math.floor(Math.random() * LANDMARKS.length);
      if (toIdx === fromIdx) toIdx = (fromIdx + 3) % LANDMARKS.length;

      const from = LANDMARKS[fromIdx];
      const to = LANDMARKS[toIdx];
      const dist = Math.hypot(to.x - from.x, to.z - from.z);
      const reward = Math.round((8000 + dist * 95) / 500) * 500;

      this.mission = {
        state: 'pickup',
        from,
        to,
        reward,
        smoothScore: 100
      };

      const fy = this.getElevationAt(from.x, from.z, 0) + 0.12;
      const ty = this.getElevationAt(to.x, to.z, 0) + 0.12;
      this.pickupMarker.position.set(from.x, fy, from.z);
      this.pickupMarker.visible = true;
      this.dropoffMarker.position.set(to.x, ty, to.z);
      this.dropoffMarker.visible = false;

      this.npcGroup.position.set(from.x, fy - 0.1, from.z);
      this.npcGroup.visible = true;
    }

    update(dt, elapsed, timeMode, playerPos, playerSpeedKmh) {
      // Dynamic Day / Sunset / Night Cycle
      let nightFactor = 0;
      let topCol = '#2d74c4';
      let horCol = '#b6dcf5';
      let sunCol = '#fff6db';
      let sunPos = new THREE.Vector3(110, 180, 90);
      let sunInt = 1.35;
      let hemiInt = 0.85;
      let fogCol = '#b6dcf5';

      if (timeMode === 'sunset') {
        nightFactor = 0.22;
        topCol = '#3d2c68';
        horCol = '#f28444';
        sunCol = '#ffaa44';
        sunPos.set(-180, 34, -80);
        sunInt = 1.05;
        hemiInt = 0.62;
        fogCol = '#d88c66';
      } else if (timeMode === 'night') {
        nightFactor = 1.0;
        topCol = '#060a16';
        horCol = '#162136';
        sunCol = '#9cb8ff';
        sunPos.set(-80, 140, 100);
        sunInt = 0.35;
        hemiInt = 0.28;
        fogCol = '#0f1726';
      }

      if (this.skyMat) {
        this.skyMat.uniforms.uTopColor.value.set(topCol);
        this.skyMat.uniforms.uHorizonColor.value.set(horCol);
        this.skyMat.uniforms.uSunColor.value.set(sunCol);
        this.skyMat.uniforms.uSunDir.value.copy(sunPos).normalize();
        this.skyMat.uniforms.uNightFactor.value = nightFactor;
        this.skyMat.uniforms.uTime.value = elapsed;
        this.skyDome.position.copy(playerPos);
      }

      if (this.pagodaGoldMat) {
        this.pagodaGoldMat.uniforms.uTime.value = elapsed;
        this.pagodaGoldMat.uniforms.uSunDir.value.copy(sunPos).normalize();
        this.pagodaGoldMat.uniforms.uNightFactor.value = nightFactor;
      }

      this.sunLight.position.copy(playerPos).add(sunPos);
      this.sunLight.target.position.copy(playerPos);
      this.sunLight.color.set(sunCol);
      this.sunLight.intensity = sunInt;
      this.hemiLight.intensity = hemiInt;
      this.scene.fog.color.set(fogCol);

      const emissiveStrength = nightFactor > 0.5 ? 0.95 : nightFactor * 0.45;
      this.nightEmissives.forEach((m) => { m.emissiveIntensity = emissiveStrength; });

      // Traffic lights cycle (10s green, 2s amber, 10s red)
      const cycle = elapsed % 22;
      this.trafficLights.forEach((tl) => {
        const c = (cycle + tl.phaseOffset * 11) % 22;
        if (c < 10) {
          tl.state = 'green';
          tl.redMat.color.set('#330000');
          tl.ambMat.color.set('#332200');
          tl.grnMat.color.set('#2ed573');
        } else if (c < 12) {
          tl.state = 'amber';
          tl.redMat.color.set('#330000');
          tl.ambMat.color.set('#ffa502');
          tl.grnMat.color.set('#003311');
        } else {
          tl.state = 'red';
          tl.redMat.color.set('#ff4757');
          tl.ambMat.color.set('#332200');
          tl.grnMat.color.set('#003311');
        }
      });

      // Animate AI city traffic
      this.aiTraffic.forEach((car) => {
        // Simple stop if near player or red light
        const distPlayer = car.mesh.position.distanceTo(playerPos);
        let blocked = distPlayer < 7.5;

        if (!blocked) {
          for (const tl of this.trafficLights) {
            if (tl.state === 'red') {
              const d = car.mesh.position.distanceTo(new THREE.Vector3(tl.x, 0, tl.z));
              if (d < 16 && d > 8) { blocked = true; break; }
            }
          }
        }

        if (!blocked) {
          const step = car.speed * car.dir * dt;
          if (car.axis === 'x') {
            car.mesh.position.x += step;
            if (car.mesh.position.x > 230) car.mesh.position.x = -230;
            if (car.mesh.position.x < -230) car.mesh.position.x = 230;
          } else {
            car.mesh.position.z += step;
            if (car.mesh.position.z > 230) car.mesh.position.z = -230;
            if (car.mesh.position.z < -230) car.mesh.position.z = 230;
          }
        }
      });

      // Animate waiting VIP NPC waving & pulsing mission rings
      if (this.npcGroup.visible) {
        this.npcArmR.rotation.z = Math.PI * 0.72 + Math.sin(elapsed * 6.5) * 0.45;
        this.npcGroup.lookAt(playerPos.x, this.npcGroup.position.y, playerPos.z);
      }
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.1;
      if (this.pickupMarker.visible) this.pickupMarker.scale.set(pulse, pulse, 1);
      if (this.dropoffMarker.visible) this.dropoffMarker.scale.set(pulse, pulse, 1);

      // Check VIP Mission Pickup / Dropoff
      let missionEvent = null;
      if (this.mission.state === 'pickup') {
        const d = Math.hypot(playerPos.x - this.mission.from.x, playerPos.z - this.mission.from.z);
        if (d < 6.8 && playerSpeedKmh < 8) {
          this.mission.state = 'dropoff';
          this.pickupMarker.visible = false;
          this.npcGroup.visible = false;
          this.dropoffMarker.visible = true;
          missionEvent = { type: 'pickup', to: this.mission.to, reward: this.mission.reward };
        }
      } else if (this.mission.state === 'dropoff') {
        const d = Math.hypot(playerPos.x - this.mission.to.x, playerPos.z - this.mission.to.z);
        if (d < 7.2 && playerSpeedKmh < 8) {
          const earned = this.mission.reward;
          const destName = this.mission.to.name;
          this.assignNewMission();
          missionEvent = { type: 'dropoff', earned, destName };
        }
      }

      // Check Fuel Stations
      let activeFuelStation = null;
      for (const fs of FUEL_STATIONS) {
        if (Math.hypot(playerPos.x - fs.x, playerPos.z - fs.z) < 6.8) {
          activeFuelStation = fs;
          break;
        }
      }

      return { missionEvent, activeFuelStation, nightFactor };
    }
  }

  MyanmarWorld.LANDMARKS = LANDMARKS;
  MyanmarWorld.FUEL_STATIONS = FUEL_STATIONS;
  MyanmarWorld.ROAD_COORDS = ROAD_COORDS;
  MyanmarWorld.ROUNDABOUTS = ROUNDABOUTS;

  global.MDWorld = MyanmarWorld;
})(window);
