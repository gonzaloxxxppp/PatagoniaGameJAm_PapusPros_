(function () {
  const DEFAULTS = {
    title: 'Pesca',
    width: 560,
    height: 260,
    targetDuration: 1400,
    onCatch: null,
    onClose: null,
  };

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function createFishingMiniGame(options = {}) {
    const config = Object.assign({}, DEFAULTS, options);
    const root = document.createElement('div');
    const frame = document.createElement('div');
    const title = document.createElement('div');
    const canvas = document.createElement('canvas');
    const hud = document.createElement('div');
    const closeButton = document.createElement('button');
    const infoText = document.createElement('div');

    const ctx = canvas.getContext('2d');
    const state = {
      score: 0,
      rodX: config.width * 0.5,
      targetX: 120,
      targetWidth: 110,
      targetY: 70,
      targetH: 120,
      targetSpeed: 90,
      targetDirection: 1,
      timer: 0,
      holdStarted: null,
      lastFrame: 0,
      active: true,
      pointerInside: false,
      pointerX: 0,
      closed: false,
    };

    const keys = {
      left: false,
      right: false,
    };

    function setHudText() {
      infoText.textContent = 'Peces: ' + state.score + '  •  Mantén la caña dentro del área verde';
    }

    function resetTargetZone() {
      state.targetWidth = 80 + Math.random() * 70;
      state.targetX = 40 + Math.random() * (config.width - state.targetWidth - 80);
      state.targetY = 70 + Math.random() * 30;
      state.targetH = 90 + Math.random() * 45;
      state.targetDirection *= -1;
      state.targetSpeed = 70 + Math.random() * 80;
      state.holdStarted = null;
    }

    function finishCatch() {
      state.score += 1;
      if (typeof config.onCatch === 'function') {
        config.onCatch(state.score);
      }
      setHudText();
      resetTargetZone();
    }

    function updateRodPosition() {
      if (state.pointerInside) {
        state.rodX = state.pointerX;
      } else {
        if (keys.left) state.rodX -= 6.5;
        if (keys.right) state.rodX += 6.5;
      }
      state.rodX = clamp(state.rodX, 20, config.width - 20);
    }

    function update(dt) {
      if (!state.active) return;

      state.targetX += state.targetDirection * state.targetSpeed * dt;
      if (state.targetX < 40) {
        state.targetX = 40;
        state.targetDirection = 1;
      }
      if (state.targetX + state.targetWidth > config.width - 40) {
        state.targetX = config.width - state.targetWidth - 40;
        state.targetDirection = -1;
      }

      updateRodPosition();

      const rodLeft = state.rodX - 6;
      const rodRight = state.rodX + 6;
      const zoneLeft = state.targetX;
      const zoneRight = state.targetX + state.targetWidth;
      const zoneTop = state.targetY;
      const zoneBottom = state.targetY + state.targetH;

      const insideZone = rodLeft <= zoneRight && rodRight >= zoneLeft;
      const inWater = state.rodX >= 0 && state.rodX <= config.width;

      if (insideZone && inWater) {
        if (state.holdStarted === null) {
          state.holdStarted = performance.now();
        }

        const elapsed = performance.now() - state.holdStarted;
        if (elapsed >= config.targetDuration) {
          finishCatch();
        }
      } else {
        state.holdStarted = null;
      }
    }

    function drawBackground() {
      ctx.clearRect(0, 0, config.width, config.height);

      const sky = ctx.createLinearGradient(0, 0, 0, config.height);
      sky.addColorStop(0, '#7ec9ff');
      sky.addColorStop(1, '#d6efff');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, config.width, config.height);

      ctx.fillStyle = '#4ea0ff';
      ctx.fillRect(0, 120, config.width, config.height - 120);

      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.arc(30 + i * 50, 30 + ((i % 2) * 18), 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#5dd17d';
      ctx.fillRect(state.targetX, state.targetY, state.targetWidth, state.targetH);

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(state.targetX, state.targetY, state.targetWidth, state.targetH);
    }

    function drawRod() {
      const x = state.rodX;
      const y1 = 120;
      const y2 = 200;

      ctx.strokeStyle = '#5d4033';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      ctx.fillStyle = '#d4a373';
      ctx.fillRect(x - 8, y2 - 10, 16, 18);

      ctx.fillStyle = '#8c5a3c';
      ctx.fillRect(x - 3, y1 - 12, 6, 15);
    }

    function drawFish() {
      const fishX = 60 + (performance.now() * 0.03) % (config.width - 120);
      const fishY = 175 + Math.sin(performance.now() * 0.005) * 18;

      ctx.fillStyle = '#ff8c42';
      ctx.beginPath();
      ctx.ellipse(fishX, fishY, 20, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(fishX + 18, fishY);
      ctx.lineTo(fishX + 32, fishY - 6);
      ctx.lineTo(fishX + 32, fishY + 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(fishX - 6, fishY - 3, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    function render() {
      drawBackground();
      drawFish();
      drawRod();

      const progress = state.holdStarted === null ? 0 : clamp((performance.now() - state.holdStarted) / config.targetDuration, 0, 1);
      if (state.holdStarted !== null) {
        const meterX = 20;
        const meterY = 20;
        const meterW = 220;
        const meterH = 16;

        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(meterX, meterY, meterW, meterH);
        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(meterX, meterY, meterW * progress, meterH);
      }
    }

    function tick(timestamp) {
      if (state.closed) return;
      const dt = Math.min((timestamp - state.lastFrame) / 1000 || 0.016, 0.033);
      state.lastFrame = timestamp;
      update(dt);
      render();
      requestAnimationFrame(tick);
    }

    function closeMiniGame() {
      state.closed = true;
      state.active = false;
      document.body.removeChild(root);
      if (typeof config.onClose === 'function') {
        config.onClose(state.score);
      }
    }

    root.style.position = 'fixed';
    root.style.left = '50%';
    root.style.top = '50%';
    root.style.transform = 'translate(-50%, -50%)';
    root.style.zIndex = '99999';
    root.style.background = 'rgba(17, 25, 40, 0.9)';
    root.style.border = '2px solid #6ec6ff';
    root.style.borderRadius = '14px';
    root.style.boxShadow = '0 16px 50px rgba(0,0,0,0.4)';
    root.style.padding = '12px';
    root.style.color = '#fff';
    root.style.fontFamily = 'sans-serif';
    root.style.width = config.width + 42 + 'px';

    title.style.fontSize = '20px';
    title.style.fontWeight = '700';
    title.style.marginBottom = '8px';
    title.textContent = config.title;

    canvas.width = config.width;
    canvas.height = config.height;
    canvas.style.display = 'block';
    canvas.style.background = 'transparent';
    canvas.style.borderRadius = '8px';
    canvas.style.cursor = 'crosshair';

    hud.style.display = 'flex';
    hud.style.justifyContent = 'space-between';
    hud.style.alignItems = 'center';
    hud.style.marginTop = '8px';
    hud.style.gap = '12px';

    infoText.style.fontSize = '14px';
    infoText.style.flex = '1';
    setHudText();

    closeButton.textContent = 'Cerrar';
    closeButton.style.padding = '6px 12px';
    closeButton.style.borderRadius = '8px';
    closeButton.style.border = 'none';
    closeButton.style.cursor = 'pointer';
    closeButton.style.background = '#ffd166';
    closeButton.style.color = '#1d1d1d';
    closeButton.style.fontWeight = '700';
    closeButton.addEventListener('click', closeMiniGame);

    hud.appendChild(infoText);
    hud.appendChild(closeButton);

    frame.appendChild(title);
    frame.appendChild(canvas);
    frame.appendChild(hud);
    root.appendChild(frame);
    document.body.appendChild(root);

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * (config.width / rect.width);
      state.pointerInside = true;
      state.pointerX = x;
    });

    canvas.addEventListener('mouseleave', () => {
      state.pointerInside = false;
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
        keys.left = true;
      }
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
        keys.right = true;
      }
    });

    window.addEventListener('keyup', (event) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
        keys.left = false;
      }
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
        keys.right = false;
      }
    });

    resetTargetZone();
    setHudText();
    requestAnimationFrame(tick);

    return {
      close: closeMiniGame,
      getScore: () => state.score,
    };
  }

  window.startFishingMiniGame = function (options) {
    return createFishingMiniGame(options);
  };

  function launchFishingMiniGame() {
    if (typeof window === 'undefined' || !document || !document.body) {
      return;
    }

    window.startFishingMiniGame({
      title: 'Pesca rápida',
      targetDuration: 1200,
      onCatch: function (score) {
        console.log('Pez capturado. Total:', score);
      },
    });
  }

  if (typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', launchFishingMiniGame, { once: true });
    } else {
      launchFishingMiniGame();
    }
  }

  if (typeof module !== 'undefined') {
    module.exports = {
      startFishingMiniGame: createFishingMiniGame,
    };
  }
})();
