const pluginName = 'MiniJuegoPescar';

let fishingGame = null;
let fishingTick = null;
let fishingOverlay = null;
let fishingArrowState = { left: false, right: false };
const PLAY_AREA_WIDTH = 680;
const RIGHT_MARGIN = 30;
let caughtFishCount = 0;
let fishingRewardPerFish = 10;
let fishingRewardTargetVariableId = null;

function getImagePath(filename) {
    const urlParams = new URLSearchParams(window.location.search);
    const projectPath = urlParams.get('project');

    if (projectPath) {
        const normalizedProjectPath = projectPath.replace(/\\/g, '/').replace(/\/+$/, '');

        if (normalizedProjectPath.toLowerCase().endsWith('/a_la_deriva')) {
            return 'file:///' + normalizedProjectPath + '/assets/' + filename;
        }

        if (normalizedProjectPath.toLowerCase().endsWith('/src')) {
            return 'file:///' + normalizedProjectPath + '/A_LA_DERIVA/assets/' + filename;
        }

        return 'file:///' + normalizedProjectPath + '/assets/' + filename;
    }

    return '../assets/' + filename;
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function ensureOverlay() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (fishingOverlay && fishingOverlay.root && fishingOverlay.root.parentNode) return fishingOverlay;

    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const overlayWidth = Math.min(760, Math.max(520, viewportWidth - 120));

    const root = document.createElement('div');
    root.style.position = 'fixed';
    root.style.left = '50%';
    root.style.top = '50%';
    root.style.transform = 'translate(-50%, -50%)';
    root.style.width = overlayWidth + 'px';
    root.style.maxWidth = 'calc(100vw - 120px)';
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

    const message = document.createElement('div');
    message.textContent = '';
    message.style.minHeight = '22px';
    message.style.fontSize = '15px';
    message.style.fontWeight = '700';
    message.style.color = '#fef08a';
    message.style.marginBottom = '10px';

    const zone = document.createElement('div');
    zone.style.position = 'relative';
    zone.style.width = '100%';
    zone.style.height = '170px';
    zone.style.backgroundImage = `url('${getImagePath('backgroundFishingMiniGame.jpg')}')`;
    zone.style.backgroundSize = 'cover';
    zone.style.backgroundPosition = 'center';
    zone.style.border = '2px solid rgba(255,255,255,0.25)';
    zone.style.borderRadius = '12px';
    zone.style.overflow = 'hidden';

    const target = document.createElement('img');
    target.src = getImagePath('fish.png');
    target.style.position = 'absolute';
    target.style.top = '85px';
    target.style.left = '120px';
    target.style.width = '125px';
    target.style.height = '75px';
    target.style.objectFit = 'contain';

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
    bar.style.width = '48%';
    bar.style.height = '12px';
    bar.style.borderRadius = '10px';
    bar.style.background = 'rgba(255,255,255,0.2)';
    bar.style.overflow = 'hidden';
    bar.style.margin = '12px auto 0';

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
    root.appendChild(message);
    root.appendChild(zone);
    root.appendChild(bar);
    document.body.appendChild(root);

    fishingOverlay = { root, title, score, hint, timer, message, zone, target, rod, fill };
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

    const { score, hint, timer, message, target, rod, fill } = fishingOverlay;
    const remaining = Math.max(0, fishingGame.totalTime - (Date.now() - fishingGame.startedAt) / 1000);

    score.textContent = 'Peces: ' + fishingGame.score;
    timer.textContent = 'Tiempo: ' + remaining.toFixed(1) + 's';
    hint.textContent = '← → mueve la caña • mantén la zona';
    message.textContent = fishingGame.resultMessage || '';

    target.style.left = fishingGame.targetX + 'px';
    target.style.width = '120px';
    target.style.height = '75px';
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
        finishFishingMiniGame();
        return;
    }

    fishingGame.targetX += fishingGame.dir * fishingGame.targetSpeed * 0.016;

    if (fishingGame.targetX < 30) {
        fishingGame.targetX = 30;
        fishingGame.dir = 1;
    }

    if (fishingGame.targetX + fishingGame.targetWidth > PLAY_AREA_WIDTH - RIGHT_MARGIN) {
        fishingGame.targetX = PLAY_AREA_WIDTH - RIGHT_MARGIN - fishingGame.targetWidth;
        fishingGame.dir = -1;
    }

    const { left, right } = getArrowInput();

    if (left && !right) fishingGame.rodX -= 5;
    if (right && !left) fishingGame.rodX += 5;

    fishingGame.rodX = clamp(fishingGame.rodX, 50, PLAY_AREA_WIDTH - RIGHT_MARGIN);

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
            caughtFishCount += 1;
            fishingGame.holdStart = null;
            
            // Check if fish limit reached
            if (fishingGame.fishLimit !== null && caughtFishCount >= fishingGame.fishLimit) {
                finishFishingMiniGame();
                return;
            }
            
            fishingGame.targetX = 30 + Math.random() * (PLAY_AREA_WIDTH - RIGHT_MARGIN - 120);
            fishingGame.targetWidth = 52 + Math.random() * 36;
            fishingGame.targetSpeed = 110 + Math.random() * 90;
            fishingGame.dir = Math.random() > 0.5 ? 1 : -1;
            if (fishingGame.targetX + fishingGame.targetWidth > PLAY_AREA_WIDTH - RIGHT_MARGIN) {
                fishingGame.targetX = PLAY_AREA_WIDTH - RIGHT_MARGIN - fishingGame.targetWidth;
            }
        }
    } else {
        fishingGame.holdStart = null;
    }

    updateOverlay();
}

function startFishingMiniGame(time = 15, catchTime = null, fishLimit = null, pointsVariableId = null) {
    if (fishingGame && !fishingGame.closed) return;

    bindArrowControls();
    const overlay = ensureOverlay();
    if (!overlay) return;

    const totalSeconds = Math.max(Number(time) || 8, 3);
    const holdTimeSeconds = catchTime !== null && catchTime !== undefined && catchTime !== '' 
        ? Math.max(Number(catchTime), 0.5) 
        : Math.min(Math.max(totalSeconds * 0.18, 1.1), 2.0);
    const fishesToFinish = fishLimit !== null && fishLimit !== undefined && fishLimit !== '' && fishLimit !== '0'
        ? Number(fishLimit)
        : null;
    const parsedPointsVariableId = pointsVariableId === undefined || pointsVariableId === null || pointsVariableId === ''
        ? null
        : Number(pointsVariableId);

    fishingRewardTargetVariableId = parsedPointsVariableId;

    fishingGame = {
        score: 0,
        rodX: 260,
        targetX: 30 + Math.random() * (PLAY_AREA_WIDTH - RIGHT_MARGIN - 120),
        targetWidth: 52 + Math.random() * 36,
        targetSpeed: 100 + Math.random() * 80,
        dir: Math.random() > 0.5 ? 1 : -1,
        holdStart: null,
        closed: false,
        startedAt: Date.now(),
        totalTime: totalSeconds,
        pressTime: holdTimeSeconds * 1000,
        resultMessage: '',
        pointsVariableId: parsedPointsVariableId,
        fishLimit: fishesToFinish
    };

    caughtFishCount = 0;

    updateOverlay();

    if (fishingTick) clearInterval(fishingTick);
    fishingTick = setInterval(updateFishingGame, 16);

    return 0;
}

function finishFishingMiniGame() {
    if (!fishingGame || fishingGame.closed) return 0;

    fishingGame.closed = true;
    if (fishingTick) {
        clearInterval(fishingTick);
        fishingTick = null;
    }

    fishingGame.resultMessage = 'Tiempo finalizado • ' + caughtFishCount + ' peces capturados';
    updateOverlay();

    setTimeout(() => {
        closeFishingMiniGame();
    }, 1500);

    return 0;
}

function closeFishingMiniGame() {
    if (!fishingGame) {
        const lastReward = typeof globalThis !== 'undefined' ? Number(globalThis.FishingMiniGameReward) || 0 : 0;
        return lastReward;
    }

    fishingGame.closed = true;
    if (fishingTick) {
        clearInterval(fishingTick);
        fishingTick = null;
    }
    if (fishingOverlay && fishingOverlay.root && fishingOverlay.root.parentNode) {
        fishingOverlay.root.parentNode.removeChild(fishingOverlay.root);
    }

    const fishLimit = fishingGame.fishLimit;
    const finalReward = Number(caughtFishCount) || 0;
    const targetVariableId = fishingGame.pointsVariableId ?? fishingRewardTargetVariableId;
    fishingOverlay = null;
    fishingGame = null;

    if (typeof globalThis !== 'undefined') {
        globalThis.FishingMiniGameCaughtFish = caughtFishCount;
        globalThis.FishingMiniGameScore = caughtFishCount;
        globalThis.FishingMiniGameReward = finalReward;
    }

    // Set Peces (variable 0002) to the caught fish count
    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        Core.Game.current.variables.set(2, caughtFishCount);
    }

    // Calculate and set Afecto (variable 0003) based on caught fish count
    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        let afectoBonus = 0;
        if (caughtFishCount >= 8) {
            afectoBonus = 2;
        } else if (caughtFishCount >= 3) {
            afectoBonus = 1;
        } else {
            afectoBonus = 0;
        }
        const currentAfecto = Number(Core.Game.current.variables.get(3)) || 0;
        Core.Game.current.variables.set(3, currentAfecto + afectoBonus);
    }

    // Set finMiniJuego1 (variable 0006) to 1 when minigame finishes
    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        Core.Game.current.variables.set(6, 1);
    }

    fishingRewardTargetVariableId = null;
    return finalReward;
}

Manager.Plugins.registerCommand(pluginName, 'Open Fishing Minigame', (time, catchTime, fishLimit, pointsVariableId) => {
    return startFishingMiniGame(time, catchTime, fishLimit, pointsVariableId);
});

Manager.Plugins.registerCommand(pluginName, 'Get Fishing Reward', (varID) => {
    const totalReward = fishingGame ? (caughtFishCount * fishingRewardPerFish) : (typeof globalThis !== 'undefined' ? Number(globalThis.FishingMiniGameReward) || 0 : 0);

    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        Core.Game.current.variables.set(varID, totalReward);
    }

    return totalReward;
});

Manager.Plugins.registerCommand(pluginName, 'Close Fishing Minigame', () => {
    return closeFishingMiniGame();
});