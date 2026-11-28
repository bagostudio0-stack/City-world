// Main Game Loop, Physics, Multi-Touch Virtual Steering Wheel, Rearview Mirror Pass, Turn Signals & Mini-Map
(function () {
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();

  // Cameras
  const activeCam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.15, 700);
  const rearCam = new THREE.PerspectiveCamera(54, 230 / 76, 0.25, 450);

  // Offscreen Rearview Mirror Render Target + Horizontal-Flip Shader Quad
  const mirrorRT = new THREE.WebGLRenderTarget(320, 112, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter
  });
  const mirrorQuadScene = new THREE.Scene();
  const mirrorQuadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mirrorQuadMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: mirrorRT.texture } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      varying vec2 vUv;
      void main() {
        // Horizontal mirror flip + subtle anti-glare mirror tint
        vec2 mUv = vec2(1.0 - vUv.x, vUv.y);
        vec3 col = texture2D(tDiffuse, mUv).rgb;
        col *= vec3(0.92, 0.96, 1.02);
        float vig = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x) *
                    smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        col *= (0.72 + 0.28 * vig);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false
  });
  mirrorQuadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mirrorQuadMat));

  // Build World
  const world = new MDWorld(scene);

  // Saved Player State
  const saved = (() => {
    try { return JSON.parse(localStorage.getItem('myanmar_drive_save') || '{}'); }
    catch (_) { return {}; }
  })();

  const state = {
    kyat: typeof saved.kyat === 'number' ? saved.kyat : 50000,
    fuel: typeof saved.fuel === 'number' ? saved.fuel : 100,
    vehicleId: saved.vehicleId || 'crown',
    paintKey: saved.paintKey || 'pearl',
    camMode: 0, // 0: CHASE, 1: HOOD, 2: CABIN
    camNames: ['CHASE', 'HOOD', 'CABIN'],
    mirrorEnabled: true,
    timeModes: ['day', 'sunset', 'night'],
    timeIdx: 0,
    lightsMode: 1, // 0: OFF, 1: LOW, 2: HIGH
    soundOn: true,

    // Driving Physics
    pos: new THREE.Vector3(0, 0, 26),
    yaw: 0, // 0 faces -Z
    speed: 0, // m/s signed (positive = forward)
    gear: 'D', // 'D' | 'R'
    steerDeg: 0, // -270 .. +270 (- = left, + = right)
    wheelSpin: 0,
    suspY: 0,
    suspVel: 0,
    pitch: 0,
    roll: 0,
    prevTerrainY: 0,

    // Inputs
    gas: false,
    brake: false,
    handbrake: false,
    horn: false,
    keys: {},

    // Turn Signals
    signalMode: 'none', // 'none' | 'left' | 'right' | 'hazard'
    signalArmed: false,
    blinkTimer: 0,
    blinkPhase: false
  };

  function saveProgress() {
    try {
      localStorage.setItem('myanmar_drive_save', JSON.stringify({
        kyat: state.kyat,
        fuel: Math.round(state.fuel),
        vehicleId: state.vehicleId,
        paintKey: state.paintKey
      }));
    } catch (_) {}
  }

  // Active Vehicle Instance
  let vehConfig = MDVehicles.CATALOG.find((v) => v.id === state.vehicleId) || MDVehicles.CATALOG[0];
  let vehMesh = null;

  function spawnVehicle(id, paintKey) {
    if (vehMesh) scene.remove(vehMesh.root);
    state.vehicleId = id;
    state.paintKey = paintKey;
    vehConfig = MDVehicles.CATALOG.find((v) => v.id === id) || MDVehicles.CATALOG[0];
    vehMesh = MDVehicles.create(id, paintKey);
    vehMesh.root.position.copy(state.pos);
    vehMesh.root.rotation.y = state.yaw;
    scene.add(vehMesh.root);
    MDAudio.setVehicleProfile(id);
    updateGarageUI();
    saveProgress();
  }

  // Smooth Chase Camera State
  const camPosSmooth = new THREE.Vector3(0, 3.2, 34);
  const camTargetSmooth = new THREE.Vector3(0, 1.0, 20);

  // DOM References
  const elSteeringWheel = document.getElementById('steering-wheel');
  const elSteerReadout = document.getElementById('steer-angle-readout');
  const elSpeed = document.getElementById('speed-value');
  const elGear = document.getElementById('gear-pill');
  const elRpmFill = document.getElementById('rpm-bar-fill');
  const elKyat = document.getElementById('kyat-value');
  const elFuelPct = document.getElementById('fuel-pct');
  const elFuelFill = document.getElementById('fuel-fill');
  const elCamLabel = document.getElementById('cam-label');
  const elTimeLabel = document.getElementById('time-label');
  const elLightsLabel = document.getElementById('lights-label');
  const elAudioLabel = document.getElementById('audio-label');
  const elMirrorBox = document.getElementById('rearview-mirror');
  const elMirrorDot = document.getElementById('mirror-status-dot');
  const elMirrorText = document.getElementById('mirror-state-text');
  const elMissionBadge = document.getElementById('mission-badge');
  const elMissionText = document.getElementById('mission-text');
  const elMissionDist = document.getElementById('mission-dist');
  const elMissionReward = document.getElementById('mission-reward');
  const elRefuelBanner = document.getElementById('refuel-banner');
  const elRefuelCost = document.getElementById('refuel-cost');
  const elGarageModal = document.getElementById('garage-modal');
  const elVehicleGrid = document.getElementById('vehicle-grid');
  const elPaintSection = document.getElementById('paint-section');
  const elToastContainer = document.getElementById('toast-container');

  const btnSigLeft = document.getElementById('btn-sig-left');
  const btnSigRight = document.getElementById('btn-sig-right');
  const btnSigHazard = document.getElementById('btn-sig-hazard');
  const btnLights = document.getElementById('btn-lights');
  const btnHandbrake = document.getElementById('btn-handbrake');
  const btnHorn = document.getElementById('btn-horn');
  const pedalGas = document.getElementById('pedal-gas');
  const pedalBrake = document.getElementById('pedal-brake');

  const minimapCanvas = document.getElementById('minimap-canvas');
  const minimapCtx = minimapCanvas.getContext('2d');

  function showToast(msg) {
    const div = document.createElement('div');
    div.className = 'toast-msg';
    div.textContent = msg;
    elToastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s';
      setTimeout(() => div.remove(), 260);
    }, 2700);
  }

  function formatKyat(val) {
    return val.toLocaleString('en-US') + ' ကျပ်';
  }

  function updateMissionUI() {
    const m = world.mission;
    if (m.state === 'pickup') {
      elMissionBadge.textContent = 'PICKUP VIP';
      elMissionBadge.style.color = '#44d9e8';
      elMissionText.textContent = `Pick up at ${m.from.name}`;
    } else {
      elMissionBadge.textContent = 'DROP OFF VIP';
      elMissionBadge.style.color = '#f5c249';
      elMissionText.textContent = `Drive to ${m.to.name}`;
    }
    elMissionReward.textContent = formatKyat(m.reward);
  }

  // Virtual Steering Wheel Multi-Touch Rotation (±270 degrees)
  let wheelPointerId = null;
  let lastPointerAngle = 0;

  function getPointerAngle(clientX, clientY) {
    const rect = elSteeringWheel.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    return Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI);
  }

  elSteeringWheel.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    MDAudio.init();
    wheelPointerId = e.pointerId;
    elSteeringWheel.setPointerCapture(e.pointerId);
    lastPointerAngle = getPointerAngle(e.clientX, e.clientY);
  });

  elSteeringWheel.addEventListener('pointermove', (e) => {
    if (e.pointerId !== wheelPointerId) return;
    const ang = getPointerAngle(e.clientX, e.clientY);
    let delta = ang - lastPointerAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastPointerAngle = ang;
    state.steerDeg = Math.max(-270, Math.min(270, state.steerDeg + delta * 1.15));
  });

  function releaseWheel(e) {
    if (e.pointerId === wheelPointerId) {
      wheelPointerId = null;
    }
  }
  elSteeringWheel.addEventListener('pointerup', releaseWheel);
  elSteeringWheel.addEventListener('pointercancel', releaseWheel);

  // Multi-touch Pedals & Horn
  function bindHoldButton(el, onDown, onUp) {
    let activeId = null;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      MDAudio.init();
      activeId = e.pointerId;
      el.setPointerCapture(e.pointerId);
      el.classList.add('pressed');
      onDown();
    });
    const end = (e) => {
      if (e.pointerId === activeId || activeId !== null) {
        activeId = null;
        el.classList.remove('pressed');
        onUp();
      }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  bindHoldButton(pedalGas, () => { state.gas = true; }, () => { state.gas = false; });
  bindHoldButton(pedalBrake, () => { state.brake = true; }, () => { state.brake = false; });
  bindHoldButton(btnHorn, () => { state.horn = true; MDAudio.startHorn(); }, () => { state.horn = false; MDAudio.stopHorn(); });

  btnHandbrake.addEventListener('click', () => {
    MDAudio.init();
    state.handbrake = !state.handbrake;
    btnHandbrake.classList.toggle('handbrake-on', state.handbrake);
  });

  // Gear manual tap toggle (when stopped)
  elGear.addEventListener('click', () => {
    if (Math.abs(state.speed) < 1.2) {
      state.gear = state.gear === 'D' ? 'R' : 'D';
    }
  });

  // Turn Signals & Hazard Lights
  function setSignal(mode) {
    MDAudio.init();
    state.signalMode = state.signalMode === mode ? 'none' : mode;
    state.signalArmed = false;
    state.blinkTimer = 0;
    state.blinkPhase = state.signalMode !== 'none';
    if (state.blinkPhase) MDAudio.playBlinkerClick(true);
    syncSignalButtons();
  }

  function syncSignalButtons() {
    btnSigLeft.classList.toggle('active', state.signalMode === 'left' || state.signalMode === 'hazard');
    btnSigRight.classList.toggle('active', state.signalMode === 'right' || state.signalMode === 'hazard');
    btnSigHazard.classList.toggle('active', state.signalMode === 'hazard');
  }

  btnSigLeft.addEventListener('click', () => setSignal('left'));
  btnSigRight.addEventListener('click', () => setSignal('right'));
  btnSigHazard.addEventListener('click', () => setSignal('hazard'));

  // Camera Toggle (C)
  function cycleCamera() {
    MDAudio.init();
    state.camMode = (state.camMode + 1) % 3;
    elCamLabel.textContent = state.camNames[state.camMode];
    showToast(`Camera: ${state.camNames[state.camMode]}`);
  }
  document.getElementById('btn-camera').addEventListener('click', cycleCamera);

  // Rearview Mirror ON/OFF Toggle
  document.getElementById('btn-mirror-toggle').addEventListener('click', () => {
    state.mirrorEnabled = !state.mirrorEnabled;
    elMirrorBox.classList.toggle('mirror-off', !state.mirrorEnabled);
    elMirrorDot.className = state.mirrorEnabled ? 'dot-on' : 'dot-off';
    elMirrorText.textContent = state.mirrorEnabled ? 'ON' : 'OFF';
  });

  // Day / Sunset / Night Cycle Toggle
  document.getElementById('btn-time').addEventListener('click', () => {
    state.timeIdx = (state.timeIdx + 1) % state.timeModes.length;
    const mode = state.timeModes[state.timeIdx];
    elTimeLabel.textContent = mode.toUpperCase();
    showToast(`Time of Day: ${mode.toUpperCase()}`);
  });

  // Headlights Cycle (OFF / LOW / HIGH)
  function cycleLights() {
    state.lightsMode = (state.lightsMode + 1) % 3;
    const labels = ['OFF', 'LOW', 'HIGH'];
    elLightsLabel.textContent = labels[state.lightsMode];
    btnLights.classList.toggle('active', state.lightsMode > 0);
  }
  btnLights.classList.add('active');
  btnLights.addEventListener('click', cycleLights);

  // Audio Toggle
  document.getElementById('btn-audio').addEventListener('click', () => {
    MDAudio.init();
    state.soundOn = !state.soundOn;
    MDAudio.setEnabled(state.soundOn);
    elAudioLabel.textContent = state.soundOn ? 'SFX' : 'MUTE';
  });

  // Fullscreen Toggle (Android Native Bridge + Web Fullscreen Fallback)
  let isNativeFullscreen = false;
  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (window.AndroidBridge && typeof window.AndroidBridge.toggleFullscreen === 'function') {
      isNativeFullscreen = !isNativeFullscreen;
      window.AndroidBridge.toggleFullscreen(isNativeFullscreen);
      document.getElementById('fs-label').textContent = isNativeFullscreen ? 'EXIT' : 'FULL';
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      document.getElementById('fs-label').textContent = 'EXIT';
    } else {
      document.exitFullscreen?.().catch(() => {});
      document.getElementById('fs-label').textContent = 'FULL';
    }
  });

  // Garage / Vehicle Switcher UI
  function updateGarageUI() {
    elVehicleGrid.innerHTML = '';
    MDVehicles.CATALOG.forEach((v) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'vehicle-card' + (v.id === state.vehicleId ? ' selected' : '');
      card.innerHTML = `
        <span class="veh-badge">${v.badge}</span>
        <span class="veh-name">${v.name}</span>
        <span class="veh-desc">${v.desc}</span>
      `;
      card.addEventListener('click', () => {
        spawnVehicle(v.id, state.paintKey);
        showToast(`Selected: ${v.name}`);
      });
      elVehicleGrid.appendChild(card);
    });

    elPaintSection.style.display = state.vehicleId === 'crown' ? 'block' : 'none';
    document.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.paint === state.paintKey);
    });
  }

  document.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.paintKey = btn.dataset.paint;
      if (vehMesh && typeof vehMesh.setPaint === 'function') {
        vehMesh.setPaint(state.paintKey);
      }
      updateGarageUI();
      saveProgress();
    });
  });

  document.getElementById('btn-garage').addEventListener('click', () => {
    updateGarageUI();
    elGarageModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-garage').addEventListener('click', () => {
    elGarageModal.classList.add('hidden');
  });

  // Refuel Button
  document.getElementById('btn-refuel').addEventListener('click', () => {
    const needed = Math.max(0, 100 - state.fuel);
    const cost = Math.ceil(needed * 80);
    if (cost <= 0) return;
    if (state.kyat >= cost) {
      state.kyat -= cost;
      state.fuel = 100;
      MDAudio.playChime('fuel');
      showToast(`Refueled Full! -${formatKyat(cost)}`);
      saveProgress();
    } else if (state.kyat >= 1000) {
      const canBuy = state.kyat / 80;
      state.fuel = Math.min(100, state.fuel + canBuy);
      const spent = state.kyat;
      state.kyat = 0;
      MDAudio.playChime('fuel');
      showToast(`Partial Refuel -${formatKyat(spent)}`);
      saveProgress();
    } else {
      showToast('Not enough Kyat! Complete VIP Taxi trips.');
    }
  });

  // PC Keyboard Controls
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!state.keys[k]) {
      state.keys[k] = true;
      if (k === 'q') setSignal('left');
      else if (k === 'e') setSignal('right');
      else if (k === 'z') setSignal('hazard');
      else if (k === 'c') cycleCamera();
      else if (k === 'l') cycleLights();
      else if (k === 'h') { state.horn = true; MDAudio.startHorn(); }
      else if (k === ' ') {
        e.preventDefault();
        state.handbrake = true;
        btnHandbrake.classList.add('handbrake-on');
      }
    }
    MDAudio.init();
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    state.keys[k] = false;
    if (k === 'h') { state.horn = false; MDAudio.stopHorn(); }
    if (k === ' ') {
      state.handbrake = false;
      btnHandbrake.classList.remove('handbrake-on');
    }
  });

  // Resize Handler
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    activeCam.aspect = window.innerWidth / window.innerHeight;
    activeCam.updateProjectionMatrix();
  });

  // Mini-Map Renderer
  function drawMiniMap() {
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const scale = 0.29; // maps ~550m into 160px
    const cx = w * 0.5;
    const cy = h * 0.5;

    minimapCtx.fillStyle = '#111824';
    minimapCtx.fillRect(0, 0, w, h);

    minimapCtx.save();
    minimapCtx.translate(cx, cy);
    // Rotate map around player heading so Up = Forward!
    minimapCtx.rotate(state.yaw);

    const px = state.pos.x;
    const pz = state.pos.z;

    function toMap(wx, wz) {
      return [(wx - px) * scale, (wz - pz) * scale];
    }

    // Roads
    minimapCtx.strokeStyle = '#3c485c';
    minimapCtx.lineWidth = 5;
    MDWorld.ROAD_COORDS.forEach((rc) => {
      const [x1, y1] = toMap(-220, rc);
      const [x2, y2] = toMap(220, rc);
      minimapCtx.beginPath(); minimapCtx.moveTo(x1, y1); minimapCtx.lineTo(x2, y2); minimapCtx.stroke();

      const [vx1, vy1] = toMap(rc, -220);
      const [vx2, vy2] = toMap(rc, 220);
      minimapCtx.beginPath(); minimapCtx.moveTo(vx1, vy1); minimapCtx.lineTo(vx2, vy2); minimapCtx.stroke();
    });

    // Roundabouts
    minimapCtx.strokeStyle = '#53627a';
    minimapCtx.lineWidth = 4;
    MDWorld.ROUNDABOUTS.forEach((rb) => {
      const [rx, ry] = toMap(rb.x, rb.z);
      minimapCtx.beginPath();
      minimapCtx.arc(rx, ry, rb.outerR * 0.72 * scale, 0, Math.PI * 2);
      minimapCtx.stroke();
    });

    // Golden Pagoda marker
    const [gx, gy] = toMap(135, -135);
    minimapCtx.fillStyle = '#f5c249';
    minimapCtx.beginPath(); minimapCtx.arc(gx, gy, 5, 0, Math.PI * 2); minimapCtx.fill();

    // Fuel stations
    minimapCtx.fillStyle = '#2ed573';
    MDWorld.FUEL_STATIONS.forEach((fs) => {
      const [fx, fy] = toMap(fs.x, fs.z);
      minimapCtx.fillRect(fx - 3, fy - 3, 6, 6);
    });

    // Mission Target
    const target = world.mission.state === 'pickup' ? world.mission.from : world.mission.to;
    if (target) {
      const [tx, ty] = toMap(target.x, target.z);
      minimapCtx.fillStyle = world.mission.state === 'pickup' ? '#44d9e8' : '#f5c249';
      minimapCtx.beginPath(); minimapCtx.arc(tx, ty, 5.5, 0, Math.PI * 2); minimapCtx.fill();
      minimapCtx.strokeStyle = '#ffffff';
      minimapCtx.lineWidth = 1.5;
      minimapCtx.stroke();

      // Edge directional arrow if target is outside minimap radius
      const distPx = Math.hypot(tx, ty);
      if (distPx > 66) {
        const ang = Math.atan2(ty, tx);
        const ax = Math.cos(ang) * 66;
        const ay = Math.sin(ang) * 66;
        minimapCtx.fillStyle = world.mission.state === 'pickup' ? '#44d9e8' : '#f5c249';
        minimapCtx.beginPath();
        minimapCtx.arc(ax, ay, 4.5, 0, Math.PI * 2);
        minimapCtx.fill();
      }
    }

    minimapCtx.restore();

    // Player Arrow at Center
    minimapCtx.fillStyle = '#ffffff';
    minimapCtx.beginPath();
    minimapCtx.moveTo(cx, cy - 8);
    minimapCtx.lineTo(cx + 6, cy + 6);
    minimapCtx.lineTo(cx, cy + 3);
    minimapCtx.lineTo(cx - 6, cy + 6);
    minimapCtx.closePath();
    minimapCtx.fill();
  }

  // Spawn initial hero vehicle (Toyota Crown)
  spawnVehicle(state.vehicleId, state.paintKey);
  updateMissionUI();

  // Main Animation Loop
  let lastTime = performance.now();
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    // Combine touch + PC keyboard inputs
    const keyGas = !!(state.keys['w'] || state.keys['arrowup']);
    const keyBrake = !!(state.keys['s'] || state.keys['arrowdown']);
    const keyLeft = !!(state.keys['a'] || state.keys['arrowleft']);
    const keyRight = !!(state.keys['d'] || state.keys['arrowright']);

    const gasHeld = state.gas || keyGas;
    const brakeHeld = state.brake || keyBrake;

    // Keyboard steering & Spring-Back auto-centering
    if (keyLeft && !keyRight) {
      state.steerDeg = Math.max(-270, state.steerDeg - 540 * dt);
    } else if (keyRight && !keyLeft) {
      state.steerDeg = Math.min(270, state.steerDeg + 540 * dt);
    } else if (wheelPointerId === null) {
      // Auto-centering spring-back physics
      const spring = 520 * dt * (1 + Math.abs(state.speed) * 0.04);
      if (Math.abs(state.steerDeg) <= spring) state.steerDeg = 0;
      else state.steerDeg -= Math.sign(state.steerDeg) * spring;
    }

    const steerNorm = state.steerDeg / 270; // -1 (Left) .. +1 (Right)
    elSteeringWheel.style.transform = `rotate(${state.steerDeg.toFixed(1)}deg)`;
    elSteerReadout.textContent = `${Math.round(state.steerDeg)}°`;

    // Auto-cancel turn signals after completing sharp turn
    if (state.signalMode === 'left') {
      if (steerNorm < -0.36) state.signalArmed = true;
      else if (state.signalArmed && steerNorm > -0.10) {
        state.signalMode = 'none';
        state.signalArmed = false;
        syncSignalButtons();
      }
    } else if (state.signalMode === 'right') {
      if (steerNorm > 0.36) state.signalArmed = true;
      else if (state.signalArmed && steerNorm < 0.10) {
        state.signalMode = 'none';
        state.signalArmed = false;
        syncSignalButtons();
      }
    }

    // Blinker Timer
    if (state.signalMode !== 'none') {
      state.blinkTimer += dt;
      if (state.blinkTimer >= 0.42) {
        state.blinkTimer = 0;
        state.blinkPhase = !state.blinkPhase;
        MDAudio.playBlinkerClick(state.blinkPhase);
      }
    } else {
      state.blinkPhase = false;
    }

    btnSigLeft.classList.toggle('blink-on', state.blinkPhase && (state.signalMode === 'left' || state.signalMode === 'hazard'));
    btnSigRight.classList.toggle('blink-on', state.blinkPhase && (state.signalMode === 'right' || state.signalMode === 'hazard'));
    btnSigHazard.classList.toggle('blink-on', state.blinkPhase && state.signalMode === 'hazard');

    // Gear & Acceleration Physics
    const hasFuel = state.fuel > 0.1;
    let targetPitch = 0;

    if (state.handbrake) {
      const decel = 38 * dt;
      if (Math.abs(state.speed) <= decel) state.speed = 0;
      else state.speed -= Math.sign(state.speed) * decel;
    } else if (gasHeld && hasFuel) {
      if (state.speed < -0.5) {
        // Braking out of reverse
        state.speed += vehConfig.brakePower * dt;
        targetPitch = 0.03;
      } else {
        state.gear = 'D';
        const accelFactor = 1 - Math.min(0.65, Math.abs(state.speed) / (vehConfig.maxSpeed * 1.2));
        state.speed = Math.min(vehConfig.maxSpeed, state.speed + vehConfig.accel * accelFactor * dt);
        targetPitch = -0.025 * accelFactor;
      }
    } else if (brakeHeld) {
      if (state.speed > 0.8) {
        state.speed = Math.max(0, state.speed - vehConfig.brakePower * dt);
        targetPitch = 0.038;
      } else if (hasFuel) {
        state.gear = 'R';
        state.speed = Math.max(-vehConfig.reverseMax, state.speed - vehConfig.accel * 0.65 * dt);
        targetPitch = 0.02;
      }
    } else {
      // Natural aerodynamic & rolling drag
      const drag = (0.85 + Math.abs(state.speed) * 0.045) * dt;
      if (Math.abs(state.speed) <= drag) state.speed = 0;
      else state.speed -= Math.sign(state.speed) * drag;
    }

    // Fuel consumption
    if (Math.abs(state.speed) > 0.5 && gasHeld && state.fuel > 0) {
      state.fuel = Math.max(0, state.fuel - (0.14 + Math.abs(state.speed) * 0.008) * dt);
    }

    // Steering Kinematics
    const speedRatio = Math.min(1, Math.abs(state.speed) / 7.5);
    const highSpeedDamp = 1 - Math.min(0.45, Math.abs(state.speed) / 85);
    const dirSign = state.speed >= -0.05 ? 1 : -1;
    // steerNorm < 0 (left) -> positive yaw rotation
    const yawDelta = -steerNorm * vehConfig.turnRate * speedRatio * highSpeedDamp * dirSign * dt;
    state.yaw += yawDelta;

    const fwdX = -Math.sin(state.yaw);
    const fwdZ = -Math.cos(state.yaw);

    const nextX = Math.max(-235, Math.min(235, state.pos.x + fwdX * state.speed * dt));
    const nextZ = Math.max(-235, Math.min(235, state.pos.z + fwdZ * state.speed * dt));

    // Building & Monument AABB Collision Check
    const radius = state.vehicleId === 'bus' ? 2.1 : 1.55;
    let collided = false;
    for (const c of world.colliders) {
      if (
        nextX + radius > c.minX && nextX - radius < c.maxX &&
        nextZ + radius > c.minZ && nextZ - radius < c.maxZ
      ) {
        collided = true;
        break;
      }
    }

    if (!collided) {
      state.pos.x = nextX;
      state.pos.z = nextZ;
    } else {
      state.speed *= -0.25;
      state.suspVel -= 1.2;
    }

    // Elevation & Soft Suspension Spring-Damper Bounce
    const terrainY = world.getElevationAt(state.pos.x, state.pos.z, state.pos.y);
    const terrainDelta = terrainY - state.prevTerrainY;
    state.prevTerrainY = terrainY;
    state.pos.y = terrainY;

    // Excite suspension over bumps / ramp transitions
    state.suspVel -= terrainDelta * 9.0 * vehConfig.suspBounce;
    const springForce = -state.suspY * 68 - state.suspVel * 10.5;
    state.suspVel += springForce * dt;
    state.suspY = Math.max(-0.18, Math.min(0.22, state.suspY + state.suspVel * dt));

    // Body Pitch & Cornering Roll
    const targetRoll = steerNorm * Math.min(1, Math.abs(state.speed) / 22) * 0.048 * vehConfig.suspBounce;
    state.pitch += (targetPitch - state.pitch) * Math.min(1, 9 * dt);
    state.roll += (targetRoll - state.roll) * Math.min(1, 8 * dt);

    // Apply Transform & Wheel Animations
    vehMesh.root.position.copy(state.pos);
    vehMesh.root.rotation.y = state.yaw;
    vehMesh.chassis.position.y = state.suspY;
    vehMesh.chassis.rotation.x = state.pitch;
    vehMesh.chassis.rotation.z = state.roll;

    const frontSteerAngle = -steerNorm * vehConfig.maxSteer;
    vehMesh.frontPivots.forEach((p) => { p.rotation.y = frontSteerAngle; });

    state.wheelSpin -= (state.speed / 0.34) * dt;
    vehMesh.wheels.forEach((w) => { w.rotation.x = state.wheelSpin; });

    // Sync 3D Cabin Interior Steering Wheel!
    vehMesh.cabinWheelPivot.rotation.z = -steerNorm * (270 * Math.PI / 180);

    // Update Vehicle Lighting System
    const l = vehMesh.lights;
    const isNightOrSunset = state.timeIdx > 0;
    const hlInt = state.lightsMode === 2 ? 3.2 : state.lightsMode === 1 ? 1.8 : 0.0;
    l.headLensMat.emissiveIntensity = hlInt;
    l.headSpotLeft.intensity = state.lightsMode === 2 ? (isNightOrSunset ? 4.5 : 1.5) : state.lightsMode === 1 ? (isNightOrSunset ? 2.4 : 0.6) : 0;
    l.headSpotLeft.angle = state.lightsMode === 2 ? Math.PI / 4.2 : Math.PI / 5.5;
    if (l.headSpotRight) {
      l.headSpotRight.intensity = l.headSpotLeft.intensity;
      l.headSpotRight.angle = l.headSpotLeft.angle;
    }
    l.tailMat.emissiveIntensity = state.lightsMode > 0 ? 1.2 : 0.35;
    l.brakeMat.emissiveIntensity = (brakeHeld || state.handbrake) ? 2.8 : (state.lightsMode > 0 ? 0.35 : 0.0);
    l.revMat.emissiveIntensity = state.gear === 'R' ? 2.8 : 0.0;

    const leftActive = state.signalMode === 'left' || state.signalMode === 'hazard';
    const rightActive = state.signalMode === 'right' || state.signalMode === 'hazard';
    l.leftBlinkMat.emissiveIntensity = (leftActive && state.blinkPhase) ? 3.2 : 0.0;
    l.rightBlinkMat.emissiveIntensity = (rightActive && state.blinkPhase) ? 3.2 : 0.0;

    // Speed, RPM & Optitron 3D Dashboard Gauge Texture Update
    const speedKmh = Math.abs(state.speed) * 3.6;
    const gearRatioSpeed = (speedKmh % 48) / 48;
    const rpmNorm = Math.min(1, 0.14 + (speedKmh / 190) * 0.5 + gearRatioSpeed * 0.32 + (gasHeld ? 0.14 : 0));

    vehMesh.optitron.update(
      speedKmh,
      rpmNorm,
      state.gear,
      leftActive,
      rightActive,
      state.blinkPhase,
      state.lightsMode,
      state.fuel
    );

    MDAudio.updateEngine(rpmNorm, gasHeld ? 1 : 0);

    // Update HUD Elements
    elSpeed.textContent = String(Math.round(speedKmh));
    elGear.textContent = state.gear;
    elGear.classList.toggle('reverse', state.gear === 'R');
    elRpmFill.style.width = `${Math.round(rpmNorm * 100)}%`;
    elKyat.textContent = formatKyat(state.kyat);
    elFuelPct.textContent = `${Math.round(state.fuel)}%`;
    elFuelFill.style.width = `${Math.round(state.fuel)}%`;

    // Update World, AI Traffic, Time of Day, Fuel Stations & VIP Missions
    const worldEvents = world.update(dt, elapsed, state.timeModes[state.timeIdx], state.pos, speedKmh);

    if (worldEvents.missionEvent) {
      const ev = worldEvents.missionEvent;
      if (ev.type === 'pickup') {
        MDAudio.playChime('pickup');
        showToast(`VIP Boarded! Drive to ${ev.to.name}`);
      } else if (ev.type === 'dropoff') {
        state.kyat += ev.earned;
        MDAudio.playChime('reward');
        showToast(`Trip Complete! +${formatKyat(ev.earned)}`);
        saveProgress();
      }
      updateMissionUI();
    }

    const mTarget = world.mission.state === 'pickup' ? world.mission.from : world.mission.to;
    if (mTarget) {
      const distM = Math.round(Math.hypot(mTarget.x - state.pos.x, mTarget.z - state.pos.z));
      elMissionDist.textContent = `${distM} m`;
    }

    if (worldEvents.activeFuelStation && state.fuel < 98) {
      const cost = Math.ceil((100 - state.fuel) * 80);
      elRefuelCost.textContent = cost.toLocaleString('en-US');
      elRefuelBanner.classList.remove('hidden');
    } else {
      elRefuelBanner.classList.add('hidden');
    }

    // Update Active Camera (Chase / Hood / Cabin Interior)
    const offs = vehMesh.camOffsets;
    if (state.camMode === 0) {
      const desiredPos = offs.chase.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      const desiredTgt = offs.chaseTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      camPosSmooth.lerp(desiredPos, Math.min(1, 7.5 * dt));
      camTargetSmooth.lerp(desiredTgt, Math.min(1, 10 * dt));
      activeCam.position.copy(camPosSmooth);
      activeCam.lookAt(camTargetSmooth);
      activeCam.fov = 62 + Math.min(12, speedKmh * 0.08);
      activeCam.updateProjectionMatrix();
    } else if (state.camMode === 1) {
      const p = offs.hood.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      const t = offs.hoodTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      activeCam.position.copy(p);
      activeCam.lookAt(t);
      activeCam.fov = 66;
      activeCam.updateProjectionMatrix();
    } else {
      // 3D Luxury Cabin Interior Camera
      const p = offs.interior.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      const t = offs.interiorTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      p.y += state.suspY * 0.6;
      activeCam.position.copy(p);
      activeCam.lookAt(t);
      activeCam.fov = 72;
      activeCam.updateProjectionMatrix();
    }

    // Render Main Scene & Real-Time Rearview Mirror Pass
    if (state.mirrorEnabled) {
      const mp = offs.rearMirror.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      const mt = offs.rearMirrorTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw).add(state.pos);
      rearCam.position.copy(mp);
      rearCam.lookAt(mt);

      renderer.setRenderTarget(mirrorRT);
      renderer.clear();
      renderer.render(scene, rearCam);
    }

    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.render(scene, activeCam);

    if (state.mirrorEnabled) {
      const rect = elMirrorBox.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        const inset = 3;
        const x = Math.round(rect.left + inset);
        const y = Math.round(window.innerHeight - rect.bottom + inset);
        const w = Math.round(rect.width - inset * 2);
        const h = Math.round(rect.height - inset * 2);

        const targetAspect = w / h;
        if (Math.abs(rearCam.aspect - targetAspect) > 0.02) {
          rearCam.aspect = targetAspect;
          rearCam.updateProjectionMatrix();
        }

        renderer.setScissorTest(true);
        renderer.setViewport(x, y, w, h);
        renderer.setScissor(x, y, w, h);
        renderer.clearDepth();
        renderer.render(mirrorQuadScene, mirrorQuadCam);
        renderer.setScissorTest(false);
      }
    }

    drawMiniMap();
  }

  requestAnimationFrame(animate);
})();
