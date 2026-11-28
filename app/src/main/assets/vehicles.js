// Detailed 3D Vehicles: Hero Toyota Crown Luxury Sedan + Yangon YBS Bus + Mandalay Thone Bane + Cargo Pickup
(function (global) {
  const Vehicles = {};

  const PAINTS = {
    pearl: { name: 'Pearl White', hex: '#f2f3ed', metalness: 0.35, roughness: 0.18, clearcoat: 1.0 },
    black: { name: 'Obsidian Black', hex: '#131720', metalness: 0.55, roughness: 0.16, clearcoat: 1.0 },
    silver: { name: 'Metallic Silver', hex: '#bcc4ce', metalness: 0.72, roughness: 0.22, clearcoat: 1.0 }
  };

  Vehicles.PAINTS = PAINTS;

  Vehicles.CATALOG = [
    {
      id: 'crown',
      name: 'Toyota Crown',
      badge: 'HERO • ROYAL SALOON',
      desc: 'Luxury V6 sedan, Optitron cluster, mahogany cabin & metallic clearcoat.',
      maxSpeed: 52, // ~187 km/h visual scale
      accel: 22,
      brakePower: 34,
      reverseMax: 16,
      maxSteer: 0.54,
      turnRate: 2.35,
      suspBounce: 1.0,
      hasPaintPicker: true
    },
    {
      id: 'bus',
      name: 'Yangon YBS Bus',
      badge: 'CITY TRANSIT',
      desc: 'Iconic Yangon YBS 21 transit bus with air-brake feel & panoramic view.',
      maxSpeed: 34,
      accel: 11.5,
      brakePower: 22,
      reverseMax: 11,
      maxSteer: 0.48,
      turnRate: 1.65,
      suspBounce: 1.35,
      hasPaintPicker: false
    },
    {
      id: 'tuk',
      name: 'Mandalay Thone Bane',
      badge: 'သုံးဘီး • 3-WHEELER',
      desc: 'Nimble Mandalay three-wheeler with tight turning radius & open canopy.',
      maxSpeed: 29,
      accel: 16.5,
      brakePower: 26,
      reverseMax: 10,
      maxSteer: 0.72,
      turnRate: 3.1,
      suspBounce: 1.25,
      hasPaintPicker: false
    },
    {
      id: 'pickup',
      name: 'Light Cargo Pickup',
      badge: 'UTILITY TRUCK',
      desc: 'Rugged Myanmar cargo pickup with wooden bed rails & workhorse torque.',
      maxSpeed: 39,
      accel: 15.5,
      brakePower: 25,
      reverseMax: 13,
      maxSteer: 0.54,
      turnRate: 2.1,
      suspBounce: 1.15,
      hasPaintPicker: false
    }
  ];

  function makeAlloyWheel(radius, width, caliperColor) {
    const group = new THREE.Group();
    const tireMat = new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.85, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#d4dae3', roughness: 0.22, metalness: 0.88 });
    const discMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.38, metalness: 0.8 });
    const calMat = new THREE.MeshStandardMaterial({ color: caliperColor || '#d62828', roughness: 0.35, metalness: 0.4 });

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    group.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 20), rimMat);
    rim.rotation.z = Math.PI / 2;
    group.add(rim);

    // Multi-spoke detailing
    const spokeGeo = new THREE.BoxGeometry(width + 0.025, radius * 1.15, 0.032);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (i * Math.PI) / 5;
      group.add(sp);
    }

    // Center cap
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.035, 14),
      new THREE.MeshStandardMaterial({ color: '#11151d', metalness: 0.7, roughness: 0.2 })
    );
    cap.rotation.z = Math.PI / 2;
    group.add(cap);

    // Brake disc + caliper
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, width * 0.45, 16), discMat);
    disc.rotation.z = Math.PI / 2;
    group.add(disc);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, radius * 0.28, radius * 0.22), calMat);
    caliper.position.set(0, radius * 0.22, radius * 0.24);
    group.add(caliper);

    return group;
  }

  function makeWheelPivot(wheelMesh) {
    const pivot = new THREE.Group();
    pivot.add(wheelMesh);
    return pivot;
  }

  function buildToyotaCrown(paintKey) {
    const p = PAINTS[paintKey] || PAINTS.pearl;
    const flakeTex = MDTextures.createMetallicFlakeRoughness();
    const woodTex = MDTextures.createWoodGrainTexture();
    const grilleTex = MDTextures.createCrownGrilleTexture();
    const optitron = MDTextures.createOptitronCluster();

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: p.hex,
      metalness: p.metalness,
      roughness: p.roughness,
      roughnessMap: flakeTex,
      clearcoat: p.clearcoat,
      clearcoatRoughness: 0.08
    });

    const chromeMat = new THREE.MeshStandardMaterial({ color: '#eef3fa', metalness: 0.95, roughness: 0.08 });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#161920', roughness: 0.55, metalness: 0.25 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#182433',
      metalness: 0.1,
      roughness: 0.06,
      transparent: true,
      opacity: 0.36
    });
    const leatherMat = new THREE.MeshStandardMaterial({ color: '#1b1d23', roughness: 0.75, metalness: 0.05 });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.25, metalness: 0.12 });

    // Light materials
    const headLensMat = new THREE.MeshStandardMaterial({ color: '#fff8e7', emissive: '#fff4d4', emissiveIntensity: 1.8 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#a80e1a', emissive: '#d61120', emissiveIntensity: 0.9 });
    const brakeMat = new THREE.MeshStandardMaterial({ color: '#cc111c', emissive: '#ff1826', emissiveIntensity: 0.2 });
    const revMat = new THREE.MeshStandardMaterial({ color: '#d8e2ec', emissive: '#ffffff', emissiveIntensity: 0.0 });
    const leftBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });
    const rightBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });

    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    // Lower chassis & sculpted side skirts
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.52, 4.78), bodyMat);
    lowerBody.position.set(0, 0.56, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    chassis.add(lowerBody);

    const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 3.6), darkTrimMat);
    sideSkirt.position.set(0, 0.33, 0);
    chassis.add(sideSkirt);

    // Sculpted sloped hood (front is -Z)
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.55), bodyMat);
    hood.position.set(0, 0.85, -1.52);
    hood.rotation.x = 0.055;
    hood.castShadow = true;
    chassis.add(hood);

    // Hood center power crease
    const crease = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 1.38), bodyMat);
    crease.position.set(0, 0.92, -1.5);
    crease.rotation.x = 0.055;
    chassis.add(crease);

    // Sculpted rear trunk & lip spoiler
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.18, 1.05), bodyMat);
    trunk.position.set(0, 0.86, 1.78);
    trunk.rotation.x = -0.04;
    trunk.castShadow = true;
    chassis.add(trunk);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.05, 0.14), bodyMat);
    spoiler.position.set(0, 0.96, 2.26);
    chassis.add(spoiler);

    // Greenhouse Cabin (open inside for Interior Cam!)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 1.76), bodyMat);
    roof.position.set(0, 1.44, 0.12);
    roof.castShadow = true;
    chassis.add(roof);

    // Pillars (A, B, C)
    const pillarPositions = [
      [-0.73, 1.15, -0.78, 0.55], [0.73, 1.15, -0.78, 0.55], // A-pillars
      [-0.75, 1.16, 0.05, 0.0], [0.75, 1.16, 0.05, 0.0],     // B-pillars
      [-0.73, 1.15, 0.98, -0.58], [0.73, 1.15, 0.98, -0.58]  // C-pillars
    ];
    pillarPositions.forEach(([x, y, z, rx]) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.10), darkTrimMat);
      pil.position.set(x, y, z);
      pil.rotation.x = rx;
      chassis.add(pil);
    });

    // Chrome window trim rails
    [-0.77, 0.77].forEach((x) => {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 2.05), chromeMat);
      trim.position.set(x, 0.88, 0.08);
      chassis.add(trim);
    });

    // Windshields & Side Windows
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.80), glassMat);
    frontGlass.position.set(0, 1.16, -0.79);
    frontGlass.rotation.x = -Math.PI / 2 + 0.58;
    frontGlass.material = glassMat.clone();
    frontGlass.material.side = THREE.DoubleSide;
    chassis.add(frontGlass);

    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.82), glassMat);
    rearGlass.position.set(0, 1.15, 1.02);
    rearGlass.rotation.x = Math.PI / 2 - 0.56;
    rearGlass.material = glassMat.clone();
    rearGlass.material.side = THREE.DoubleSide;
    chassis.add(rearGlass);

    [-0.77, 0.77].forEach((x) => {
      const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.46), glassMat);
      sideWin.position.set(x, 1.15, 0.12);
      sideWin.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
      sideWin.material = glassMat.clone();
      sideWin.material.side = THREE.DoubleSide;
      chassis.add(sideWin);
    });

    // Signature Bold Crown Front Grille + Chrome Surround
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.44, 0.08), chromeMat);
    grilleFrame.position.set(0, 0.55, -2.38);
    chassis.add(grilleFrame);

    const grilleMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.94, 0.36),
      new THREE.MeshStandardMaterial({ map: grilleTex, metalness: 0.65, roughness: 0.3 })
    );
    grilleMesh.position.set(0, 0.55, -2.425);
    grilleMesh.rotation.y = Math.PI;
    chassis.add(grilleMesh);

    // Front Bumper & Lower Air Dam
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.22, 0.16), bodyMat);
    frontBumper.position.set(0, 0.36, -2.36);
    chassis.add(frontBumper);

    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.26, 0.16), darkTrimMat);
    rearBumper.position.set(0, 0.38, 2.36);
    chassis.add(rearBumper);

    // Dual Rear Chrome Exhaust Pipes
    [-0.58, 0.58].forEach((x) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, 0.29, 2.43);
      chassis.add(pipe);
    });

    // Side Mirrors with Chrome Cap & Amber Turn Repeaters
    [-0.98, 0.98].forEach((x, idx) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.14), bodyMat);
      mirror.position.set(x, 0.97, -0.56);
      chassis.add(mirror);
      const rep = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.025, 0.04),
        idx === 0 ? leftBlinkMat : rightBlinkMat
      );
      rep.position.set(x, 0.96, -0.635);
      chassis.add(rep);
    });

    // Chrome Door Handles
    [-0.95, 0.95].forEach((x) => {
      [-0.25, 0.58].forEach((z) => {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.18), chromeMat);
        h.position.set(x, 0.74, z);
        chassis.add(h);
      });
    });

    // Headlights + Front Turn Signals
    [-0.68, 0.68].forEach((x, idx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), headLensMat);
      hl.position.set(x, 0.68, -2.38);
      chassis.add(hl);

      const blink = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.06, 0.09),
        idx === 0 ? leftBlinkMat : rightBlinkMat
      );
      blink.position.set(x + (idx === 0 ? -0.16 : 0.16), 0.62, -2.37);
      chassis.add(blink);
    });

    // Rear Signature Tail Lights, Brake Lights, Reverse Lights, Rear Blinkers
    [-0.66, 0.66].forEach((x, idx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.06), tailMat);
      tl.position.set(x, 0.75, 2.38);
      chassis.add(tl);

      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.065), brakeMat);
      brk.position.set(x, 0.67, 2.382);
      chassis.add(brk);

      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.065), revMat);
      rev.position.set(x * 0.62, 0.67, 2.382);
      chassis.add(rev);

      const rBlink = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.07, 0.065),
        idx === 0 ? leftBlinkMat : rightBlinkMat
      );
      rBlink.position.set(x + (idx === 0 ? -0.17 : 0.17), 0.68, 2.38);
      chassis.add(rBlink);
    });

    // SpotLights for Headlight Beam
    const headSpotLeft = new THREE.SpotLight('#fff4d6', 2.2, 58, Math.PI / 5.5, 0.45, 1.4);
    headSpotLeft.position.set(-0.65, 0.72, -2.42);
    const spotTargetL = new THREE.Object3D();
    spotTargetL.position.set(-0.55, 0.1, -22);
    chassis.add(spotTargetL);
    headSpotLeft.target = spotTargetL;
    chassis.add(headSpotLeft);

    const headSpotRight = new THREE.SpotLight('#fff4d6', 2.2, 58, Math.PI / 5.5, 0.45, 1.4);
    headSpotRight.position.set(0.65, 0.72, -2.42);
    const spotTargetR = new THREE.Object3D();
    spotTargetR.position.set(0.55, 0.1, -22);
    chassis.add(spotTargetR);
    headSpotRight.target = spotTargetR;
    chassis.add(headSpotRight);

    // 3D LUXURY CABIN INTERIOR (visible in Cabin Interior Cam)
    const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.48), leatherMat);
    dashBase.position.set(0, 0.84, -0.52);
    chassis.add(dashBase);

    const woodTrim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 0.10), woodMat);
    woodTrim.position.set(0, 0.90, -0.28);
    chassis.add(woodTrim);

    // Center Infotainment Screen
    const infoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.15),
      new THREE.MeshBasicMaterial({ color: '#193554' })
    );
    infoScreen.position.set(0, 0.95, -0.27);
    chassis.add(infoScreen);

    // Optitron Digital Instrument Cluster (Driver side = right-hand drive or left-hand drive; let's use Left-Hand Drive standard for clear intuition, or center-left!)
    const driverX = -0.36;
    const gaugeScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.14),
      new THREE.MeshBasicMaterial({ map: optitron.texture })
    );
    gaugeScreen.position.set(driverX, 0.97, -0.275);
    chassis.add(gaugeScreen);

    // Animated 3D Steering Wheel inside Cabin
    const cabinWheelPivot = new THREE.Group();
    cabinWheelPivot.position.set(driverX, 0.94, -0.10);
    cabinWheelPivot.rotation.x = -0.32; // Tilted toward driver
    chassis.add(cabinWheelPivot);

    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.019, 10, 28), woodMat);
    cabinWheelPivot.add(wheelRim);
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 16), leatherMat);
    wheelHub.rotation.x = Math.PI / 2;
    cabinWheelPivot.add(wheelHub);
    const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.025, 0.015), chromeMat);
    cabinWheelPivot.add(spokeH);
    const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.015), chromeMat);
    spokeV.position.set(0, -0.075, 0);
    cabinWheelPivot.add(spokeV);
    const topMarker = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.032, 0.042),
      new THREE.MeshBasicMaterial({ color: '#f5b82e' })
    );
    topMarker.position.set(0, 0.165, 0);
    cabinWheelPivot.add(topMarker);

    // 3D Interior Rearview Mirror Frame on upper windshield
    const intMirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.025), darkTrimMat);
    intMirror.position.set(0, 1.34, -0.46);
    chassis.add(intMirror);

    // 4 Alloy Wheels with Brake Calipers
    const wheelR = 0.34;
    const wheelPositions = [
      [-0.86, wheelR, -1.42, true],
      [0.86, wheelR, -1.42, true],
      [-0.86, wheelR, 1.44, false],
      [0.86, wheelR, 1.44, false]
    ];
    const wheels = [];
    const frontPivots = [];
    wheelPositions.forEach(([x, y, z, isFront]) => {
      const w = makeAlloyWheel(wheelR, 0.24, '#d92b2b');
      const piv = makeWheelPivot(w);
      piv.position.set(x, y, z);
      root.add(piv);
      wheels.push(w);
      if (isFront) frontPivots.push(piv);
    });

    return {
      root,
      chassis,
      wheels,
      frontPivots,
      cabinWheelPivot,
      optitron,
      bodyMat,
      lights: { headLensMat, tailMat, brakeMat, revMat, leftBlinkMat, rightBlinkMat, headSpotLeft, headSpotRight },
      camOffsets: {
        chase: new THREE.Vector3(0, 2.7, 6.4),
        chaseTarget: new THREE.Vector3(0, 1.0, -3.5),
        hood: new THREE.Vector3(0, 1.18, -0.95),
        hoodTarget: new THREE.Vector3(0, 0.92, -16),
        interior: new THREE.Vector3(driverX, 1.15, 0.24),
        interiorTarget: new THREE.Vector3(driverX, 1.01, -12),
        rearMirror: new THREE.Vector3(0, 1.48, 0.95),
        rearMirrorTarget: new THREE.Vector3(0, 1.15, 22)
      },
      setPaint(key) {
        const np = PAINTS[key] || PAINTS.pearl;
        bodyMat.color.set(np.hex);
        bodyMat.metalness = np.metalness;
        bodyMat.roughness = np.roughness;
      }
    };
  }

  function buildYbsBus() {
    const busYellow = new THREE.MeshStandardMaterial({ color: '#f5a623', roughness: 0.35, metalness: 0.22 });
    const busWhite = new THREE.MeshStandardMaterial({ color: '#f4f6f9', roughness: 0.32, metalness: 0.15 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1b2028', roughness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#162535', roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.45 });
    const routeTex = MDTextures.createSignTexture('YBS 21 • SULE - HLEDAN', '#141820', '#ffb830');
    const optitron = MDTextures.createOptitronCluster();

    const headLensMat = new THREE.MeshStandardMaterial({ color: '#fff8e7', emissive: '#fff4d4', emissiveIntensity: 1.6 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#a80e1a', emissive: '#d61120', emissiveIntensity: 0.85 });
    const brakeMat = new THREE.MeshStandardMaterial({ color: '#cc111c', emissive: '#ff1826', emissiveIntensity: 0.2 });
    const revMat = new THREE.MeshStandardMaterial({ color: '#d8e2ec', emissive: '#ffffff', emissiveIntensity: 0.0 });
    const leftBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });
    const rightBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });

    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.05, 7.8), busYellow);
    lower.position.set(0, 0.92, 0);
    lower.castShadow = true;
    chassis.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.35, 7.7), busWhite);
    upper.position.set(0, 2.1, 0);
    upper.castShadow = true;
    chassis.add(upper);

    // Side windows
    [-1.18, 1.18].forEach((x) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 0.82), glassMat);
      win.position.set(x, 2.15, 0.1);
      win.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
      chassis.add(win);
    });

    // Panoramic front windshield & YBS LED sign
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.18), glassMat);
    wind.position.set(0, 2.05, -3.86);
    wind.rotation.y = Math.PI;
    chassis.add(wind);

    const routeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.28),
      new THREE.MeshBasicMaterial({ map: routeTex })
    );
    routeSign.position.set(0, 2.72, -3.87);
    routeSign.rotation.y = Math.PI;
    chassis.add(routeSign);

    // Roof AC pods
    [-1.4, 1.4].forEach((z) => {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.6), busWhite);
      ac.position.set(0, 2.88, z);
      chassis.add(ac);
    });

    // Bus Cabin Interior Dash & Steering Wheel
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.42, 0.55), darkMat);
    dash.position.set(0, 1.35, -3.35);
    chassis.add(dash);

    const gauge = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshBasicMaterial({ map: optitron.texture }));
    gauge.position.set(-0.55, 1.58, -3.12);
    chassis.add(gauge);

    const cabinWheelPivot = new THREE.Group();
    cabinWheelPivot.position.set(-0.55, 1.42, -2.95);
    cabinWheelPivot.rotation.x = -0.75;
    chassis.add(cabinWheelPivot);
    const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 24), darkMat);
    cabinWheelPivot.add(wRim);
    const wSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.015), darkMat);
    cabinWheelPivot.add(wSpoke);

    // Lights
    [-0.86, 0.86].forEach((x, i) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headLensMat);
      hl.position.set(x, 0.72, -3.91);
      chassis.add(hl);
      const fb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.08), i === 0 ? leftBlinkMat : rightBlinkMat);
      fb.position.set(x + (i === 0 ? -0.18 : 0.18), 0.72, -3.91);
      chassis.add(fb);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), tailMat);
      tl.position.set(x, 0.88, 3.91);
      chassis.add(tl);
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), brakeMat);
      brk.position.set(x, 0.72, 3.91);
      chassis.add(brk);
      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.08), revMat);
      rev.position.set(x * 0.55, 0.72, 3.91);
      chassis.add(rev);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.08), i === 0 ? leftBlinkMat : rightBlinkMat);
      rb.position.set(x + (i === 0 ? -0.18 : 0.18), 0.88, 3.91);
      chassis.add(rb);
    });

    const headSpotLeft = new THREE.SpotLight('#fff4d6', 2.2, 62, Math.PI / 5, 0.45, 1.4);
    headSpotLeft.position.set(-0.85, 0.9, -3.95);
    const tl = new THREE.Object3D(); tl.position.set(-0.7, 0.1, -24); chassis.add(tl);
    headSpotLeft.target = tl; chassis.add(headSpotLeft);
    const headSpotRight = new THREE.SpotLight('#fff4d6', 2.2, 62, Math.PI / 5, 0.45, 1.4);
    headSpotRight.position.set(0.85, 0.9, -3.95);
    const tr = new THREE.Object3D(); tr.position.set(0.7, 0.1, -24); chassis.add(tr);
    headSpotRight.target = tr; chassis.add(headSpotRight);

    const wheelR = 0.44;
    const wheels = [];
    const frontPivots = [];
    [[-1.08, wheelR, -2.35, true], [1.08, wheelR, -2.35, true], [-1.08, wheelR, 2.35, false], [1.08, wheelR, 2.35, false]].forEach(([x, y, z, isF]) => {
      const w = makeAlloyWheel(wheelR, 0.30, '#f5a623');
      const piv = makeWheelPivot(w);
      piv.position.set(x, y, z);
      root.add(piv);
      wheels.push(w);
      if (isF) frontPivots.push(piv);
    });

    return {
      root, chassis, wheels, frontPivots, cabinWheelPivot, optitron,
      lights: { headLensMat, tailMat, brakeMat, revMat, leftBlinkMat, rightBlinkMat, headSpotLeft, headSpotRight },
      camOffsets: {
        chase: new THREE.Vector3(0, 4.3, 9.6),
        chaseTarget: new THREE.Vector3(0, 1.8, -4.0),
        hood: new THREE.Vector3(0, 2.0, -3.6),
        hoodTarget: new THREE.Vector3(0, 1.4, -18),
        interior: new THREE.Vector3(-0.55, 1.95, -2.65),
        interiorTarget: new THREE.Vector3(-0.55, 1.68, -14),
        rearMirror: new THREE.Vector3(0, 2.85, 3.8),
        rearMirrorTarget: new THREE.Vector3(0, 1.8, 24)
      }
    };
  }

  function buildThoneBane() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#0f7a6d', roughness: 0.35, metalness: 0.25 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.7 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#dfe5ee', metalness: 0.9, roughness: 0.15 });
    const optitron = MDTextures.createOptitronCluster();

    const headLensMat = new THREE.MeshStandardMaterial({ color: '#fff8e7', emissive: '#fff4d4', emissiveIntensity: 1.5 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#a80e1a', emissive: '#d61120', emissiveIntensity: 0.85 });
    const brakeMat = new THREE.MeshStandardMaterial({ color: '#cc111c', emissive: '#ff1826', emissiveIntensity: 0.2 });
    const revMat = new THREE.MeshStandardMaterial({ color: '#d8e2ec', emissive: '#ffffff', emissiveIntensity: 0.0 });
    const leftBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });
    const rightBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });

    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    // Front cowl & mudguard
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.85), bodyMat);
    cowl.position.set(0, 0.68, -0.82);
    cowl.castShadow = true;
    chassis.add(cowl);

    // Rear passenger tub & bench
    const rearTub = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 1.48), bodyMat);
    rearTub.position.set(0, 0.54, 0.38);
    rearTub.castShadow = true;
    chassis.add(rearTub);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.20, 0.48), darkMat);
    bench.position.set(0, 0.78, 0.72);
    chassis.add(bench);

    // Canopy roof & posts
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.08, 2.05), canopyMat);
    canopy.position.set(0, 1.72, 0.12);
    canopy.castShadow = true;
    chassis.add(canopy);

    [[-0.60, 1.25, -0.65], [0.60, 1.25, -0.65], [-0.62, 1.25, 1.02], [0.62, 1.25, 1.02]].forEach(([x, y, z]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.96, 8), chromeMat);
      post.position.set(x, y, z);
      chassis.add(post);
    });

    // Gauge & Handlebar steering
    const gauge = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.10), new THREE.MeshBasicMaterial({ map: optitron.texture }));
    gauge.position.set(0, 1.08, -0.58);
    chassis.add(gauge);

    const cabinWheelPivot = new THREE.Group();
    cabinWheelPivot.position.set(0, 1.02, -0.48);
    cabinWheelPivot.rotation.x = -0.45;
    chassis.add(cabinWheelPivot);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    cabinWheelPivot.add(bar);

    // Single Center Headlight + Blinkers
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 14), headLensMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.72, -1.26);
    chassis.add(hl);

    [-0.42, 0.42].forEach((x, i) => {
      const fb = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 0.08), i === 0 ? leftBlinkMat : rightBlinkMat);
      fb.position.set(x, 0.72, -1.25);
      chassis.add(fb);
    });

    [-0.55, 0.55].forEach((x, i) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), tailMat);
      tl.position.set(x, 0.62, 1.13);
      chassis.add(tl);
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), brakeMat);
      brk.position.set(x, 0.52, 1.13);
      chassis.add(brk);
      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), revMat);
      rev.position.set(x * 0.5, 0.52, 1.13);
      chassis.add(rev);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, 0.06), i === 0 ? leftBlinkMat : rightBlinkMat);
      rb.position.set(x + (i === 0 ? -0.12 : 0.12), 0.62, 1.13);
      chassis.add(rb);
    });

    const headSpotLeft = new THREE.SpotLight('#fff4d6', 2.0, 48, Math.PI / 4.5, 0.45, 1.4);
    headSpotLeft.position.set(0, 0.78, -1.28);
    const tl = new THREE.Object3D(); tl.position.set(0, 0.1, -18); chassis.add(tl);
    headSpotLeft.target = tl; chassis.add(headSpotLeft);
    const headSpotRight = new THREE.SpotLight('#fff4d6', 0.0, 48, Math.PI / 4.5, 0.45, 1.4);

    // 3 Wheels: 1 front center, 2 rear
    const wheelR = 0.25;
    const wheels = [];
    const frontPivots = [];
    [[0, wheelR, -0.96, true], [-0.66, wheelR, 0.76, false], [0.66, wheelR, 0.76, false]].forEach(([x, y, z, isF]) => {
      const w = makeAlloyWheel(wheelR, 0.18, '#f5b82e');
      const piv = makeWheelPivot(w);
      piv.position.set(x, y, z);
      root.add(piv);
      wheels.push(w);
      if (isF) frontPivots.push(piv);
    });

    return {
      root, chassis, wheels, frontPivots, cabinWheelPivot, optitron,
      lights: { headLensMat, tailMat, brakeMat, revMat, leftBlinkMat, rightBlinkMat, headSpotLeft, headSpotRight },
      camOffsets: {
        chase: new THREE.Vector3(0, 2.35, 4.9),
        chaseTarget: new THREE.Vector3(0, 0.9, -2.5),
        hood: new THREE.Vector3(0, 1.24, -0.58),
        hoodTarget: new THREE.Vector3(0, 0.9, -15),
        interior: new THREE.Vector3(0, 1.32, -0.10),
        interiorTarget: new THREE.Vector3(0, 1.05, -12),
        rearMirror: new THREE.Vector3(0, 1.65, 0.85),
        rearMirrorTarget: new THREE.Vector3(0, 1.0, 18)
      }
    };
  }

  function buildPickupTruck() {
    const cabMat = new THREE.MeshStandardMaterial({ color: '#eef2f5', roughness: 0.3, metalness: 0.25 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#2b5ea8', roughness: 0.45, metalness: 0.2 });
    const woodMat = new THREE.MeshStandardMaterial({ map: MDTextures.createWoodGrainTexture(), roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1a2838', roughness: 0.1, transparent: true, opacity: 0.42 });
    const optitron = MDTextures.createOptitronCluster();

    const headLensMat = new THREE.MeshStandardMaterial({ color: '#fff8e7', emissive: '#fff4d4', emissiveIntensity: 1.6 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#a80e1a', emissive: '#d61120', emissiveIntensity: 0.85 });
    const brakeMat = new THREE.MeshStandardMaterial({ color: '#cc111c', emissive: '#ff1826', emissiveIntensity: 0.2 });
    const revMat = new THREE.MeshStandardMaterial({ color: '#d8e2ec', emissive: '#ffffff', emissiveIntensity: 0.0 });
    const leftBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });
    const rightBlinkMat = new THREE.MeshStandardMaterial({ color: '#c46f00', emissive: '#ff9500', emissiveIntensity: 0.0 });

    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    // Cab + Hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 1.25), cabMat);
    hood.position.set(0, 0.72, -1.62);
    hood.castShadow = true;
    chassis.add(hood);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.25, 1.35), cabMat);
    cab.position.set(0, 1.12, -0.35);
    cab.castShadow = true;
    chassis.add(cab);

    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.62), glassMat);
    wind.position.set(0, 1.40, -1.035);
    wind.rotation.y = Math.PI;
    chassis.add(wind);

    // Cargo Bed + Blue/Wood Rails
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.28, 2.05), railMat);
    bedFloor.position.set(0, 0.56, 1.35);
    bedFloor.castShadow = true;
    chassis.add(bedFloor);

    [-0.86, 0.86].forEach((x) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.45, 2.02), railMat);
      side.position.set(x, 0.90, 1.35);
      chassis.add(side);
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 1.98), woodMat);
      slat.position.set(x, 1.24, 1.35);
      chassis.add(slat);
    });
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.45, 0.10), railMat);
    tailgate.position.set(0, 0.90, 2.34);
    chassis.add(tailgate);

    // Cockpit interior
    const gauge = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: optitron.texture }));
    gauge.position.set(-0.38, 1.12, -0.78);
    chassis.add(gauge);

    const cabinWheelPivot = new THREE.Group();
    cabinWheelPivot.position.set(-0.38, 1.06, -0.60);
    cabinWheelPivot.rotation.x = -0.35;
    chassis.add(cabinWheelPivot);
    const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 22), darkMat);
    cabinWheelPivot.add(wRim);
    const wSp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.015), darkMat);
    cabinWheelPivot.add(wSp);

    // Lights
    [-0.66, 0.66].forEach((x, i) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headLensMat);
      hl.position.set(x, 0.72, -2.26);
      chassis.add(hl);
      const fb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.08), i === 0 ? leftBlinkMat : rightBlinkMat);
      fb.position.set(x + (i === 0 ? -0.18 : 0.18), 0.72, -2.26);
      chassis.add(fb);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), tailMat);
      tl.position.set(x, 0.68, 2.40);
      chassis.add(tl);
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.06), brakeMat);
      brk.position.set(x, 0.56, 2.40);
      chassis.add(brk);
      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), revMat);
      rev.position.set(x * 0.5, 0.56, 2.40);
      chassis.add(rev);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.06), i === 0 ? leftBlinkMat : rightBlinkMat);
      rb.position.set(x + (i === 0 ? -0.16 : 0.16), 0.68, 2.40);
      chassis.add(rb);
    });

    const headSpotLeft = new THREE.SpotLight('#fff4d6', 2.0, 52, Math.PI / 5, 0.45, 1.4);
    headSpotLeft.position.set(-0.65, 0.75, -2.30);
    const tl = new THREE.Object3D(); tl.position.set(-0.55, 0.1, -20); chassis.add(tl);
    headSpotLeft.target = tl; chassis.add(headSpotLeft);
    const headSpotRight = new THREE.SpotLight('#fff4d6', 2.0, 52, Math.PI / 5, 0.45, 1.4);
    headSpotRight.position.set(0.65, 0.75, -2.30);
    const tr = new THREE.Object3D(); tr.position.set(0.55, 0.1, -20); chassis.add(tr);
    headSpotRight.target = tr; chassis.add(headSpotRight);

    const wheelR = 0.36;
    const wheels = [];
    const frontPivots = [];
    [[-0.84, wheelR, -1.48, true], [0.84, wheelR, -1.48, true], [-0.84, wheelR, 1.48, false], [0.84, wheelR, 1.48, false]].forEach(([x, y, z, isF]) => {
      const w = makeAlloyWheel(wheelR, 0.25, '#2b5ea8');
      const piv = makeWheelPivot(w);
      piv.position.set(x, y, z);
      root.add(piv);
      wheels.push(w);
      if (isF) frontPivots.push(piv);
    });

    return {
      root, chassis, wheels, frontPivots, cabinWheelPivot, optitron,
      lights: { headLensMat, tailMat, brakeMat, revMat, leftBlinkMat, rightBlinkMat, headSpotLeft, headSpotRight },
      camOffsets: {
        chase: new THREE.Vector3(0, 2.9, 6.7),
        chaseTarget: new THREE.Vector3(0, 1.1, -3.5),
        hood: new THREE.Vector3(0, 1.32, -1.05),
        hoodTarget: new THREE.Vector3(0, 1.0, -16),
        interior: new THREE.Vector3(-0.38, 1.44, -0.32),
        interiorTarget: new THREE.Vector3(-0.38, 1.25, -13),
        rearMirror: new THREE.Vector3(0, 1.72, 1.1),
        rearMirrorTarget: new THREE.Vector3(0, 1.1, 22)
      }
    };
  }

  Vehicles.create = function (id, paintKey) {
    if (id === 'bus') return buildYbsBus();
    if (id === 'tuk') return buildThoneBane();
    if (id === 'pickup') return buildPickupTruck();
    return buildToyotaCrown(paintKey || 'pearl');
  };

  global.MDVehicles = Vehicles;
})(window);
