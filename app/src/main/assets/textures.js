// Procedural HTML5 Canvas textures and custom GLSL shaders (100% offline, zero external images)
(function (global) {
  const Tex = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  Tex.createAsphaltTexture = function () {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2b303a';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate speckles
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 32 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Tire wear tracks
    ctx.fillStyle = 'rgba(18, 20, 26, 0.28)';
    ctx.fillRect(68, 0, 44, 512);
    ctx.fillRect(148, 0, 44, 512);
    ctx.fillRect(320, 0, 44, 512);
    ctx.fillRect(400, 0, 44, 512);

    // Double yellow center line
    ctx.fillStyle = '#e5a926';
    ctx.fillRect(249, 0, 5, 512);
    ctx.fillRect(258, 0, 5, 512);

    // Dashed white lane dividers
    ctx.fillStyle = '#e8ecf2';
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(126, y + 8, 5, 34);
      ctx.fillRect(381, y + 8, 5, 34);
    }

    // Road edge lines
    ctx.fillStyle = 'rgba(235, 240, 248, 0.75)';
    ctx.fillRect(10, 0, 5, 512);
    ctx.fillRect(497, 0, 5, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  };

  Tex.createZebraTexture = function () {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2b303a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#f0f3f8';
    for (let x = 18; x < 494; x += 48) {
      ctx.fillRect(x, 12, 26, 104);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  };

  Tex.createGroundTexture = function () {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#485a3a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const g = 75 + Math.floor(Math.random() * 35);
      ctx.fillStyle = `rgb(${Math.floor(g * 0.75)},${g},${Math.floor(g * 0.6)})`;
      ctx.fillRect(x, y, 3, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 36);
    return tex;
  };

  Tex.createSidewalkTexture = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8b8f96';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#6c7078';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  Tex.createColonialFacadeTexture = function () {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    // Yangon heritage warm ochre / brick
    ctx.fillStyle = '#c88d5c';
    ctx.fillRect(0, 0, 512, 512);

    // Cream trim bands
    ctx.fillStyle = '#efe3cf';
    for (let y = 0; y < 512; y += 128) {
      ctx.fillRect(0, y, 512, 16);
      ctx.fillRect(0, y + 118, 512, 10);
    }

    // Arched windows with green colonial shutters
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = col * 128 + 32;
        const wy = row * 128 + 32;
        ctx.fillStyle = '#efe3cf';
        ctx.fillRect(wx - 6, wy - 6, 76, 86);
        // Arch
        ctx.beginPath();
        ctx.arc(wx + 32, wy + 18, 28, Math.PI, 0);
        ctx.fill();

        // Dark glass
        ctx.fillStyle = '#202b36';
        ctx.fillRect(wx + 6, wy + 14, 52, 62);
        ctx.beginPath();
        ctx.arc(wx + 32, wy + 16, 24, Math.PI, 0);
        ctx.fill();

        // Shutters
        ctx.fillStyle = '#2d5c45';
        ctx.fillRect(wx - 4, wy + 16, 12, 60);
        ctx.fillRect(wx + 56, wy + 16, 12, 60);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  Tex.createModernFacadeTexture = function (baseHex, emissiveMode) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = emissiveMode ? '#000000' : baseHex;
    ctx.fillRect(0, 0, 512, 512);

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        const wx = col * 84 + 14;
        const wy = row * 64 + 12;
        if (emissiveMode) {
          const lit = ((row * 7 + col * 13) % 5) < 3;
          ctx.fillStyle = lit ? ((row + col) % 2 === 0 ? '#ffd889' : '#bfe8ff') : '#080b10';
        } else {
          ctx.fillStyle = '#23364b';
        }
        ctx.fillRect(wx, wy, 56, 40);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };

  Tex.createSignTexture = function (text, bgColor, textColor, subText) {
    const c = makeCanvas(512, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText(text, 256, subText ? 64 : 80);
    if (subText) {
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(subText, 256, 118);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  };

  Tex.createCrownGrilleTexture = function () {
    const c = makeCanvas(256, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e1117';
    ctx.fillRect(0, 0, 256, 160);

    // Signature Crown diamond mesh
    ctx.strokeStyle = '#6c7688';
    ctx.lineWidth = 3;
    for (let i = -160; i < 420; i += 18) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 160, 160); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + 160, 0); ctx.lineTo(i, 160); ctx.stroke();
    }
    // Center Crown badge
    ctx.fillStyle = '#11151d';
    ctx.fillRect(102, 46, 52, 64);
    ctx.strokeStyle = '#e5b84b';
    ctx.lineWidth = 3;
    ctx.strokeRect(104, 48, 48, 60);
    ctx.fillStyle = '#f2c95c';
    ctx.beginPath();
    ctx.moveTo(112, 92);
    ctx.lineTo(110, 68);
    ctx.lineTo(120, 77);
    ctx.lineTo(128, 60);
    ctx.lineTo(136, 77);
    ctx.lineTo(146, 68);
    ctx.lineTo(144, 92);
    ctx.closePath();
    ctx.fill();

    return new THREE.CanvasTexture(c);
  };

  Tex.createWoodGrainTexture = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4f1e0e';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      const shade = 20 + Math.sin(y * 0.14) * 18 + Math.random() * 12;
      ctx.fillStyle = `rgba(${85 + shade}, ${30 + shade * 0.4}, 14, 0.45)`;
      ctx.fillRect(0, y, 256, 2);
    }
    return new THREE.CanvasTexture(c);
  };

  Tex.createMetallicFlakeRoughness = function () {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const v = 25 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  };

  // Live Optitron 3D Dashboard Gauge Cluster Texture
  Tex.createOptitronCluster = function () {
    const c = makeCanvas(512, 192);
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);

    function draw(speedKmh, rpmNorm, gear, leftOn, rightOn, blinkPhase, lightsMode, fuelPct) {
      ctx.fillStyle = '#060a12';
      ctx.fillRect(0, 0, 512, 192);

      // Subtle Optitron ring glow
      ctx.strokeStyle = '#1b314a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(135, 102, 76, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
      ctx.beginPath(); ctx.arc(377, 102, 76, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();

      // Left Tachometer arc
      const rpmAng = Math.PI * 0.78 + Math.min(1, rpmNorm) * Math.PI * 1.44;
      ctx.strokeStyle = rpmNorm > 0.8 ? '#ff4d5a' : '#3ee0f0';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(135, 102, 70, Math.PI * 0.78, rpmAng); ctx.stroke();

      // Tachometer needle
      ctx.strokeStyle = '#ff5252';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(135, 102);
      ctx.lineTo(135 + Math.cos(rpmAng) * 58, 102 + Math.sin(rpmAng) * 58);
      ctx.stroke();

      // Right Speedometer arc
      const spdNorm = Math.min(1, speedKmh / 220);
      const spdAng = Math.PI * 0.78 + spdNorm * Math.PI * 1.44;
      ctx.strokeStyle = '#f5c249';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(377, 102, 70, Math.PI * 0.78, spdAng); ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(377, 102);
      ctx.lineTo(377 + Math.cos(spdAng) * 58, 102 + Math.sin(spdAng) * 58);
      ctx.stroke();

      // Digital Speed & Gear in center
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(String(Math.round(speedKmh)), 256, 98);
      ctx.fillStyle = '#8fa4c0';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('KM/H', 256, 122);

      // Gear pill
      ctx.fillStyle = gear === 'R' ? '#ff4757' : '#44d9e8';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(gear, 256, 158);

      // Fuel bar
      ctx.fillStyle = '#243040';
      ctx.fillRect(216, 170, 80, 8);
      ctx.fillStyle = fuelPct < 20 ? '#ff4757' : '#2ed573';
      ctx.fillRect(216, 170, (80 * Math.max(0, Math.min(100, fuelPct))) / 100, 8);

      // Blinking Green Turn Signal Arrows
      ctx.font = 'bold 30px sans-serif';
      ctx.fillStyle = (leftOn && blinkPhase) ? '#3dff7f' : '#12291c';
      ctx.fillText('◀', 194, 42);
      ctx.fillStyle = (rightOn && blinkPhase) ? '#3dff7f' : '#12291c';
      ctx.fillText('▶', 318, 42);

      // Headlights indicator
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = lightsMode > 0 ? (lightsMode === 2 ? '#59a6ff' : '#43e084') : '#232e3b';
      ctx.fillText(lightsMode === 2 ? 'HI' : 'LO', 256, 40);

      tex.needsUpdate = true;
    }

    draw(0, 0.12, 'D', false, false, false, 1, 100);
    return { texture: tex, update: draw };
  };

  // Custom GLSL Sky Dome Shader (Day / Sunset / Night + twinkling stars)
  Tex.createSkyDomeMaterial = function () {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#2d74c4') },
        uHorizonColor: { value: new THREE.Color('#b6dcf5') },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
        uSunColor: { value: new THREE.Color('#fff5d6') },
        uNightFactor: { value: 0.0 },
        uTime: { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNightFactor;
        uniform float uTime;
        varying vec3 vWorldPos;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.55));

          // Sun / Moon disc + atmospheric halo
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          sky += uSunColor * pow(sunDot, 12.0) * 0.42;
          sky += uSunColor * smoothstep(0.996, 0.9992, sunDot) * 1.4;

          // Procedural starfield at night
          if (uNightFactor > 0.05 && dir.y > 0.04) {
            vec3 grid = floor(dir * 190.0);
            float n = hash(grid);
            if (n > 0.992) {
              float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + n * 120.0);
              sky += vec3(0.92, 0.96, 1.0) * twinkle * uNightFactor * smoothstep(0.04, 0.25, dir.y);
            }
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });
  };

  // Custom GLSL Shimmering Golden Pagoda Shader
  Tex.createPagodaGoldMaterial = function () {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.0 },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
        uNightFactor: { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform float uNightFactor;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          float diff = max(dot(N, L), 0.18);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
          float shimmer = 0.88 + 0.12 * sin(vWorldPos.y * 1.7 + uTime * 2.2 + vWorldPos.x * 0.9);

          vec3 baseGold = vec3(0.95, 0.72, 0.16);
          vec3 highlight = vec3(1.0, 0.92, 0.56);
          vec3 floodlight = vec3(1.0, 0.80, 0.30) * (0.55 + 0.45 * uNightFactor);

          vec3 col = baseGold * diff * shimmer + highlight * fresnel * 0.65 + floodlight * 0.35;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  };

  global.MDTextures = Tex;
})(window);
