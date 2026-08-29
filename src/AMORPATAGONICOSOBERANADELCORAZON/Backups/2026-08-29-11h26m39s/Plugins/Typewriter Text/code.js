const pluginName = 'FishingMiniGame';

let fishingGame = null;
let fishingTick = null;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function drawFishingGame() {
    if (!fishingGame || !Common || !Common.Platform || !Common.Platform.ctx) return;

    const ctx = Common.Platform.ctx;
    const width = Common.ScreenResolution.getScreenX(640);
    const height = Common.ScreenResolution.getScreenY(260);

    ctx.save();
    ctx.fillStyle = 'rgba(10, 20, 35, 0.88)';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#4ecdc4';
    ctx.fillRect(fishingGame.targetX, 110, fishingGame.targetWidth, 60);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(fishingGame.targetX, 110, fishingGame.targetWidth, 60);

    ctx.strokeStyle = '#f5c27b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fishingGame.rodX, 80);
    ctx.lineTo(fishingGame.rodX, 170);
    ctx.stroke();

    ctx.fillStyle = '#d9a441';
    ctx.fillRect(fishingGame.rodX - 8, 170, 16, 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = '18px sans-serif';
    ctx.fillText('Peces: ' + fishingGame.score, 20, 30);
    ctx.fillText('Mantén la caña dentro de la zona', 20, 52);

    if (fishingGame.holdStart !== null) {
        const elapsed = Date.now() - fishingGame.holdStart;
        const progress = Math.min(elapsed / fishingGame.pressTime, 1);
        ctx.fillStyle = '#3ddc97';
        ctx.fillRect(20, 70, 220 * progress, 12);
    }

    ctx.restore();
}

function updateFishingGame() {
    if (!fishingGame || fishingGame.closed) return;

    fishingGame.targetX += fishingGame.dir * fishingGame.targetSpeed * 0.016;

    if (fishingGame.targetX < 30) {
        fishingGame.targetX = 30;
        fishingGame.dir = 1;
    }

    if (fishingGame.targetX + fishingGame.targetWidth > 560) {
        fishingGame.targetX = 560 - fishingGame.targetWidth;
        fishingGame.dir = -1;
    }

    const left = typeof Input !== 'undefined' && typeof Input.isKeyPressed === 'function'
        ? Input.isKeyPressed(37) || Input.isKeyPressed(65)
        : false;
    const right = typeof Input !== 'undefined' && typeof Input.isKeyPressed === 'function'
        ? Input.isKeyPressed(39) || Input.isKeyPressed(68)
        : false;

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
            if (typeof fishingGame.onCatch === 'function') {
                fishingGame.onCatch(fishingGame.score);
            }
        }
    } else {
        fishingGame.holdStart = null;
    }

    drawFishingGame();
}

function startFishingMiniGame(time = 15, reward = 10) {
    if (fishingGame && !fishingGame.closed) return;

    fishingGame = {
        score: 0,
        rodX: 250,
        targetX: 120,
        targetWidth: 100,
        targetSpeed: 95,
        dir: 1,
        holdStart: null,
        closed: false,
        pressTime: Math.max(Number(time) || 15, 1) * 1000,
        reward: Number(reward) || 10,
        onCatch: function () {}
    };

    if (fishingTick) clearInterval(fishingTick);
    fishingTick = setInterval(updateFishingGame, 16);

    setTimeout(() => {
        closeFishingMiniGame();
    }, Math.max(Number(time) || 15, 1) * 1000 + 500);
}

function closeFishingMiniGame() {
    if (!fishingGame) return;
    fishingGame.closed = true;
    if (fishingTick) {
        clearInterval(fishingTick);
        fishingTick = null;
    }
    fishingGame = null;
}

Manager.Plugins.registerCommand(pluginName, 'Open Fishing Minigame', (time, reward) => {
    startFishingMiniGame(time, reward);
});

Manager.Plugins.registerCommand(pluginName, 'Close Fishing Minigame', () => {
    closeFishingMiniGame();
});

Manager.Plugins.registerCommand(pluginName, 'Get Fishing Score', (varID) => {
    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        Core.Game.current.variables.set(varID, fishingGame ? fishingGame.score : 0);
    }
});