const pluginName = 'FishingMiniGame';

let fishingGame = null;
let fishingTick = null;
let fishingOverlay = null;
let fishingArrowState = { left: false, right: false };

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function ensureOverlay() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (fishingOverlay && fishingOverlay.root && fishingOverlay.root.parentNode) return fishingOverlay;

    const root = document.createElement('div');
    root.style.position = 'fixed';
    root.style.left = '50%';
    root.style.top = '50%';
    root.style.transform = 'translate(-50%, -50%)';
    root.style.width = '760px';
    root.style.maxWidth = '90vw';
    root.style.padding = '16px';
    root.style.borderRadius = '18px';
    root.style.background = 'rgba(10, 20, 35, 0.94)';
    root.style.border = '3px solid #7dd3fc';
    root.style.boxShadow = '0 18px 45px rgba(0, 0, 0, 0.45)';
    root.style.zIndex = '2147483647';
    root.style.pointerEvents = 'none';
    root.style.color = '#ffffff';
    root.style.fontFamily = 'sans-serif';

    const title = document.createElement('div');
    title.textContent = 'Pesca';
    title.style.fontWeight = '700';
    title.style.fontSize = '24px';
    title.style.marginBottom = '10px';

    const score = document.createElement('div');
    score.textContent = 'Peces: 0';
    score.style.fontSize = '18px';
    score.style.marginBottom = '8px';

    const hint = document.createElement('div');
    hint.textContent = '← → mueve la caña • mantén la zona';
    hint.style.fontSize = '15px';
    hint.style.marginBottom = '10px';

    const timer = document.createElement('div');
    timer.textContent = 'Tiempo: 0.0s';
    timer.style.fontSize = '16px';
    timer.style.marginBottom = '10px';
    timer.style.color = '#f8fafc';

    const zone = document.createElement('div');
    zone.style.position = 'relative';
    zone.style.width = '100%';
    zone.style.height = '170px';
    zone.style.background = '#123b7a';
    zone.style.border = '2px solid rgba(255,255,255,0.25)';
    zone.style.borderRadius = '12px';
    zone.style.overflow = 'hidden';

    const target = document.createElement('div');
    target.style.position = 'absolute';
    target.style.top = '85px';
    target.style.left = '120px';
    target.style.width = '150px';
    target.style.height = '52px';
    target.style.background = '#4ade80';
    target.style.border = '2px solid rgba(255,255,255,0.7)';
    target.style.borderRadius = '8px';

    const rod = document.createElement('div');
    rod.style.position = 'absolute';
    rod.style.left = '300px';
    rod.style.top = '30px';
    rod.style.width = '6px';
    rod.style.height = '120px';
    rod.style.background = '#f5c27b';
    rod.style.borderRadius = '10px';
    rod.style.boxShadow = '0 0 10px rgba(245,194,123,0.6)';

    const rodTip = document.createElement('div');
    rodTip.style.position = 'absolute';
    rodTip.style.left = '-6px';
    rodTip.style.top = '112px';
    rodTip.style.width = '18px';
    rodTip.style.height = '18px';
    rodTip.style.background = '#d9a441';
    rodTip.style.borderRadius = '4px';

    rod.appendChild(rodTip);
    zone.appendChild(target);
    zone.appendChild(rod);

    const bar = document.createElement('div');
    bar.style.width = '100%';
    bar.style.height = '16px';
    bar.style.borderRadius = '10px';
    bar.style.background = 'rgba(255,255,255,0.2)';
    bar.style.overflow = 'hidden';
    bar.style.marginTop = '12px';

    const fill = document.createElement('div');
    fill.style.width = '0%';
    fill.style.height = '100%';
    fill.style.background = '#3ddc97';
    fill.style.borderRadius = '10px';

    bar.appendChild(fill);
    root.appendChild(title);
    root.appendChild(score);
    root.appendChild(hint);
    root.appendChild(timer);
    root.appendChild(zone);
    root.appendChild(bar);
    document.body.appendChild(root);

    fishingOverlay = { root, title, score, hint, timer, zone, target, rod, fill };
    return fishingOverlay;
}

function bindArrowControls() {
    if (typeof document === 'undefined' || document.__fishingArrowBindings) return;

    document.addEventListener('keydown', (event) => {
        const key = event.key || '';
        const code = event.keyCode || event.which;
        if (key === 'ArrowLeft' || key === 'Left' || code === 37 || key.toLowerCase() === 'a') {
            fishingArrowState.left = true;
        }
        if (key === 'ArrowRight' || key === 'Right' || code === 39 || key.toLowerCase() === 'd') {
            fishingArrowState.right = true;
        }
    });

    document.addEventListener('keyup', (event) => {
        const key = event.key || '';
        const code = event.keyCode || event.which;
        if (key === 'ArrowLeft' || key === 'Left' || code === 37 || key.toLowerCase() === 'a') {
            fishingArrowState.left = false;
        }
        if (key === 'ArrowRight' || key === 'Right' || code === 39 || key.toLowerCase() === 'd') {
            fishingArrowState.right = false;
        }
    });

    document.__fishingArrowBindings = true;
}

function getArrowInput() {
    if (typeof Input !== 'undefined' && typeof Input.isKeyPressed === 'function') {
        return {
            left: Input.isKeyPressed(37) || Input.isKeyPressed(65),
            right: Input.isKeyPressed(39) || Input.isKeyPressed(68)
        };
    }

    return {
        left: fishingArrowState.left,
        right: fishingArrowState.right
    };
}

function updateOverlay() {
    if (!fishingGame || !fishingOverlay) return;

    const { score, hint, timer, target, rod, fill } = fishingOverlay;
    const remaining = Math.max(0, fishingGame.totalTime - (Date.now() - fishingGame.startedAt) / 1000);

    score.textContent = 'Peces: ' + fishingGame.score;
    timer.textContent = 'Tiempo: ' + remaining.toFixed(1) + 's';
    hint.textContent = '← → mueve la caña • mantén la zona';

    target.style.left = fishingGame.targetX + 'px';
    target.style.width = fishingGame.targetWidth + 'px';
    rod.style.left = fishingGame.rodX + 'px';

    if (fishingGame.holdStart === null) {
        fill.style.width = '0%';
    } else {
        const progress = Math.min((Date.now() - fishingGame.holdStart) / fishingGame.pressTime, 1);
        fill.style.width = (progress * 100) + '%';
    }
}

function updateFishingGame() {
    if (!fishingGame || fishingGame.closed) return;

    const remaining = Math.max(0, fishingGame.totalTime - (Date.now() - fishingGame.startedAt) / 1000);
    if (remaining <= 0) {
        closeFishingMiniGame();
        return;
    }

    fishingGame.targetX += fishingGame.dir * fishingGame.targetSpeed * 0.016;

    if (fishingGame.targetX < 30) {
        fishingGame.targetX = 30;
        fishingGame.dir = 1;
    }

    if (fishingGame.targetX + fishingGame.targetWidth > 560) {
        fishingGame.targetX = 560 - fishingGame.targetWidth;
        fishingGame.dir = -1;
    }

    const { left, right } = getArrowInput();

    if (left && !right) fishingGame.rodX -= 5;
    if (right && !left) fishingGame.rodX += 5;

    fishingGame.rodX = clamp(fishingGame.rodX, 50, 510);

    const rodLeft = fishingGame.rodX - 10;
    const rodRight = fishingGame.rodX + 10;
    const zoneLeft = fishingGame.targetX;
    const zoneRight = fishingGame.targetX + fishingGame.targetWidth;
    const inside = rodLeft <= zoneRight && rodRight >= zoneLeft;

    if (inside) {
        if (fishingGame.holdStart === null) {
            fishingGame.holdStart = Date.now();
        }

        const elapsed = Date.now() - fishingGame.holdStart;
        if (elapsed >= fishingGame.pressTime) {
            fishingGame.score += 1;
            fishingGame.holdStart = null;
            fishingGame.targetX = 60 + Math.random() * 220;
            fishingGame.targetWidth = 70 + Math.random() * 80;
            fishingGame.dir = Math.random() > 0.5 ? 1 : -1;
        }
    } else {
        fishingGame.holdStart = null;
    }

    updateOverlay();
}

function startFishingMiniGame(time = 15, reward = 10) {
    if (fishingGame && !fishingGame.closed) return;

    bindArrowControls();
    const overlay = ensureOverlay();
    if (!overlay) return;

    const totalSeconds = Math.max(Number(time) || 15, 0);
    fishingGame = {
        score: 0,
        rodX: 260,
        targetX: 120,
        targetWidth: 150,
        targetSpeed: 95,
        dir: 1,
        holdStart: null,
        closed: false,
        startedAt: Date.now(),
        totalTime: totalSeconds,
        pressTime: Math.max(totalSeconds, 1) * 1000,
        reward: Number(reward) || 10
    };

    updateOverlay();

    if (fishingTick) clearInterval(fishingTick);
    fishingTick = setInterval(updateFishingGame, 16);
}

function closeFishingMiniGame() {
    if (!fishingGame) return;
    fishingGame.closed = true;
    if (fishingTick) {
        clearInterval(fishingTick);
        fishingTick = null;
    }
    if (fishingOverlay && fishingOverlay.root && fishingOverlay.root.parentNode) {
        fishingOverlay.root.parentNode.removeChild(fishingOverlay.root);
    }
    fishingOverlay = null;
    fishingGame = null;
}

Manager.Plugins.registerCommand(pluginName, 'Open Fishing Minigame', (time, reward) => {
    startFishingMiniGame(time, reward);
});

Manager.Plugins.registerCommand(pluginName, 'Close Fishing Minigame', () => {
    closeFishingMiniGame();
});
