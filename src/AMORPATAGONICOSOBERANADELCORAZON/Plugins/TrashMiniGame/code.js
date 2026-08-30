const pluginName = 'TrashMiniGame';

let trashGame = null;
let trashTick = null;
let trashOverlay = null;
let trashArrowState = { left: false, right: false };
const LANE_WIDTH = 200;
const GAME_WIDTH = 600;
const GAME_HEIGHT = 400;
let caughtTrashCount = 0;
let trashRewardPerItem = 1; // Points to add to "Afecto" per item
let trashRewardTargetVariableId = 3; // Variable 0003 "Afecto" (might be 3 or another ID)

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function ensureTrashOverlay() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (trashOverlay && trashOverlay.root && trashOverlay.root.parentNode) return trashOverlay;

    const root = document.createElement('div');
    root.style.position = 'fixed';
    root.style.left = '50%';
    root.style.top = '50%';
    root.style.transform = 'translate(-50%, -50%)';
    root.style.width = GAME_WIDTH + 'px';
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
    title.textContent = 'Recolecta Basura';
    title.style.fontWeight = '700';
    title.style.fontSize = '24px';
    title.style.marginBottom = '10px';
    title.style.textAlign = 'center';

    const score = document.createElement('div');
    score.textContent = 'Basura: 0';
    score.style.fontSize = '18px';
    score.style.marginBottom = '8px';
    score.style.textAlign = 'center';

    const timer = document.createElement('div');
    timer.textContent = 'Tiempo: 30.0s';
    timer.style.fontSize = '16px';
    timer.style.marginBottom = '10px';
    timer.style.textAlign = 'center';
    timer.style.color = '#f8fafc';

    const hint = document.createElement('div');
    hint.textContent = '← → mueve • atrapa la basura';
    hint.style.fontSize = '15px';
    hint.style.marginBottom = '10px';
    hint.style.textAlign = 'center';

    const gameZone = document.createElement('div');
    gameZone.style.position = 'relative';
    gameZone.style.width = GAME_WIDTH + 'px';
    gameZone.style.height = GAME_HEIGHT + 'px';
    gameZone.style.background = 'linear-gradient(180deg, #87ceeb 0%, #4fa3d1 100%)';
    gameZone.style.border = '2px solid rgba(255,255,255,0.25)';
    gameZone.style.borderRadius = '12px';
    gameZone.style.overflow = 'hidden';
    gameZone.style.margin = '0 auto';

    // Create lane dividers
    for (let i = 1; i < 3; i++) {
        const divider = document.createElement('div');
        divider.style.position = 'absolute';
        divider.style.left = (i * LANE_WIDTH) + 'px';
        divider.style.top = '0';
        divider.style.width = '2px';
        divider.style.height = '100%';
        divider.style.background = 'rgba(255,255,255,0.3)';
        gameZone.appendChild(divider);
    }

    // Player seal - positioned at the center of middle lane
    const player = document.createElement('div');
    player.style.position = 'absolute';
    player.style.left = LANE_WIDTH + 'px';
    player.style.bottom = '20px';
    player.style.width = '50px';
    player.style.height = '40px';
    player.style.background = '#8b5a8c';
    player.style.borderRadius = '25px 25px 15px 15px';
    player.style.border = '2px solid #6a4470';
    player.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
    
    // Simple seal face (eyes)
    const eye1 = document.createElement('div');
    eye1.style.position = 'absolute';
    eye1.style.top = '12px';
    eye1.style.left = '12px';
    eye1.style.width = '6px';
    eye1.style.height = '6px';
    eye1.style.background = '#000';
    eye1.style.borderRadius = '50%';
    player.appendChild(eye1);

    const eye2 = document.createElement('div');
    eye2.style.position = 'absolute';
    eye2.style.top = '12px';
    eye2.style.right = '12px';
    eye2.style.width = '6px';
    eye2.style.height = '6px';
    eye2.style.background = '#000';
    eye2.style.borderRadius = '50%';
    player.appendChild(eye2);

    gameZone.appendChild(player);

    // Container for trash items
    const trashContainer = document.createElement('div');
    trashContainer.style.position = 'absolute';
    trashContainer.style.top = '0';
    trashContainer.style.left = '0';
    trashContainer.style.width = '100%';
    trashContainer.style.height = '100%';
    gameZone.appendChild(trashContainer);

    root.appendChild(title);
    root.appendChild(score);
    root.appendChild(timer);
    root.appendChild(hint);
    root.appendChild(gameZone);
    document.body.appendChild(root);

    trashOverlay = { root, score, timer, gameZone, player, trashContainer };
    return trashOverlay;
}

function bindTrashControls() {
    if (typeof document === 'undefined' || document.__trashArrowBindings) return;

    document.addEventListener('keydown', (event) => {
        const key = event.key || '';
        const code = event.keyCode || event.which;
        if (key === 'ArrowLeft' || key === 'Left' || code === 37 || key.toLowerCase() === 'a') {
            trashArrowState.left = true;
        }
        if (key === 'ArrowRight' || key === 'Right' || code === 39 || key.toLowerCase() === 'd') {
            trashArrowState.right = true;
        }
    });

    document.addEventListener('keyup', (event) => {
        const key = event.key || '';
        const code = event.keyCode || event.which;
        if (key === 'ArrowLeft' || key === 'Left' || code === 37 || key.toLowerCase() === 'a') {
            trashArrowState.left = false;
        }
        if (key === 'ArrowRight' || key === 'Right' || code === 39 || key.toLowerCase() === 'd') {
            trashArrowState.right = false;
        }
    });

    document.__trashArrowBindings = true;
}

function getTrashInput() {
    if (typeof Input !== 'undefined' && typeof Input.isKeyPressed === 'function') {
        return {
            left: Input.isKeyPressed(37) || Input.isKeyPressed(65),
            right: Input.isKeyPressed(39) || Input.isKeyPressed(68)
        };
    }

    return {
        left: trashArrowState.left,
        right: trashArrowState.right
    };
}

function createTrashItem(lane, startTime) {
    return {
        lane: lane,
        y: -20,
        caught: false,
        startTime: startTime
    };
}

function updateTrashOverlay() {
    if (!trashGame || !trashOverlay) return;

    const { score, timer } = trashOverlay;
    const remaining = Math.max(0, trashGame.totalTime - (Date.now() - trashGame.startedAt) / 1000);

    score.textContent = 'Basura: ' + trashGame.score;
    timer.textContent = 'Tiempo: ' + remaining.toFixed(1) + 's';

    // Update player position
    const playerLaneX = trashGame.playerX - 25;
    trashOverlay.player.style.left = playerLaneX + 'px';

    // Clear and redraw trash items
    trashOverlay.trashContainer.innerHTML = '';
    trashGame.trash.forEach(item => {
        if (!item.caught) {
            const trashEl = document.createElement('div');
            trashEl.style.position = 'absolute';
            trashEl.style.left = (item.lane * LANE_WIDTH + LANE_WIDTH / 2 - 15) + 'px';
            trashEl.style.top = item.y + 'px';
            trashEl.style.width = '30px';
            trashEl.style.height = '30px';
            trashEl.style.background = '#a8a8a8';
            trashEl.style.border = '2px solid #888';
            trashEl.style.borderRadius = '4px';
            trashEl.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';
            trashOverlay.trashContainer.appendChild(trashEl);
        }
    });
}

function updateTrashGame() {
    if (!trashGame || trashGame.closed) return;

    const remaining = Math.max(0, trashGame.totalTime - (Date.now() - trashGame.startedAt) / 1000);
    if (remaining <= 0) {
        finishTrashMiniGame();
        return;
    }

    // Player movement - smooth continuous movement
    const { left, right } = getTrashInput();
    const moveSpeed = 3; // pixels per frame
    if (left && !right) trashGame.playerX -= moveSpeed;
    if (right && !left) trashGame.playerX += moveSpeed;
    
    // Clamp player position to lanes
    trashGame.playerX = clamp(trashGame.playerX, LANE_WIDTH * 0.2, LANE_WIDTH * 2.8);
    trashGame.playerLane = Math.round((trashGame.playerX / LANE_WIDTH) - 0.5);
    trashGame.playerLane = clamp(trashGame.playerLane, 0, 2);

    // Spawn new trash items randomly
    if (Math.random() < 0.04 && trashGame.trash.length < 8) {
        const randomLane = Math.floor(Math.random() * 3);
        trashGame.trash.push(createTrashItem(randomLane, Date.now()));
    }

    // Update trash items
    trashGame.trash = trashGame.trash.filter(item => {
        item.y += 3; // Move down

        // Check collision with player
        if (!item.caught && item.lane === trashGame.playerLane && item.y >= GAME_HEIGHT - 80) {
            item.caught = true;
            trashGame.score += 1;
            caughtTrashCount += 1;
        }

        // Remove if off screen
        return item.y < GAME_HEIGHT;
    });

    updateTrashOverlay();
}

function startTrashMiniGame(time = 30, rewardPerItem = 1, pointsVariableId = null) {
    if (trashGame && !trashGame.closed) return;

    bindTrashControls();
    const overlay = ensureTrashOverlay();
    if (!overlay) return;

    const totalSeconds = Math.max(Number(time) || 30, 10);
    const parsedReward = Number(rewardPerItem) || 1;
    const parsedPointsVariableId = pointsVariableId === undefined || pointsVariableId === null || pointsVariableId === ''
        ? 3
        : Number(pointsVariableId);

    trashRewardPerItem = parsedReward;
    trashRewardTargetVariableId = parsedPointsVariableId;

    trashGame = {
        score: 0,
        playerLane: 1, // Start in middle lane
        playerX: LANE_WIDTH + LANE_WIDTH / 2, // Continuous X position
        trash: [],
        closed: false,
        startedAt: Date.now(),
        totalTime: totalSeconds,
        reward: parsedReward,
        pointsVariableId: parsedPointsVariableId
    };

    caughtTrashCount = 0;

    updateTrashOverlay();

    if (trashTick) clearInterval(trashTick);
    trashTick = setInterval(updateTrashGame, 16);

    return parsedReward;
}

function finishTrashMiniGame() {
    if (!trashGame || trashGame.closed) return 0;

    trashGame.closed = true;
    if (trashTick) {
        clearInterval(trashTick);
        trashTick = null;
    }

    // Show result message
    if (trashOverlay) {
        const resultMsg = document.createElement('div');
        resultMsg.textContent = '¡Juego terminado! Recolectaste ' + caughtTrashCount + ' basura';
        resultMsg.style.fontSize = '18px';
        resultMsg.style.fontWeight = '700';
        resultMsg.style.color = '#fef08a';
        resultMsg.style.marginTop = '10px';
        resultMsg.style.textAlign = 'center';
        trashOverlay.root.appendChild(resultMsg);
    }

    setTimeout(() => {
        closeTrashMiniGame();
        }, 2000);

    return caughtTrashCount * trashRewardPerItem;
}

function closeTrashMiniGame() {
    if (!trashGame) {
        const lastReward = typeof globalThis !== 'undefined' ? Number(globalThis.TrashMiniGameReward) || 0 : 0;
        return lastReward;
    }

    trashGame.closed = true;
    if (trashTick) {
        clearInterval(trashTick);
        trashTick = null;
    }
    if (trashOverlay && trashOverlay.root && trashOverlay.root.parentNode) {
        trashOverlay.root.parentNode.removeChild(trashOverlay.root);
    }

    trashOverlay = null;
    trashGame = null;

    if (typeof globalThis !== 'undefined') {
        globalThis.TrashMiniGameCaughtTrash = caughtTrashCount;
        globalThis.TrashMiniGameScore = caughtTrashCount;
    }

    // Calculate and set Afecto (variable 0003) based on trash count with tiered system
    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        let afectoBonus = 0;
        if (caughtTrashCount >= 40) {
            afectoBonus = 3;
        } else if (caughtTrashCount >= 20) {
            afectoBonus = 2;
        } else if (caughtTrashCount >= 10) {
            afectoBonus = 1;
        } else {
            afectoBonus = 0;
        }
        const currentAfecto = Number(Core.Game.current.variables.get(3)) || 0;
        Core.Game.current.variables.set(3, currentAfecto + afectoBonus);
        globalThis.TrashMiniGameReward = afectoBonus;
    }

    trashRewardTargetVariableId = null;
    return caughtTrashCount;
}

Manager.Plugins.registerCommand(pluginName, 'Open Trash Minigame', (time, rewardPerItem, pointsVariableId) => {
    return startTrashMiniGame(time, rewardPerItem, pointsVariableId);
});

Manager.Plugins.registerCommand(pluginName, 'Get Trash Reward', (varID) => {
    const totalReward = trashGame ? (caughtTrashCount * trashRewardPerItem) : (typeof globalThis !== 'undefined' ? Number(globalThis.TrashMiniGameReward) || 0 : 0);

    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        Core.Game.current.variables.set(varID, totalReward);
    }

    return totalReward;
});

Manager.Plugins.registerCommand(pluginName, 'Close Trash Minigame', () => {
    return closeTrashMiniGame();
});
