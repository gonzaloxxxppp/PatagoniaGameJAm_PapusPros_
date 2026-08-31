const pluginName = 'MiniJuegoAnimal';

let animalGame = null;
let animalTick = null;
let animalOverlay = null;
let animalArrowState = { up: false, down: false };
const LANE_HEIGHT = 130;
const GAME_WIDTH = 600;
const GAME_HEIGHT = 390;
let playerCrashed = false;
let animalRewardTargetVariableId = null;

function getImagePath(filename) {
    const urlParams = new URLSearchParams(window.location.search);
    let projectPath = urlParams.get('project');
    
    if (projectPath) {
        // 1. Cambiamos las barras de Windows a barras de URL
        projectPath = projectPath.replace(/\\/g, '/');
        
        // 2. Por seguridad, quitamos la barra final si la tiene
        if (projectPath.endsWith('/')) {
            projectPath = projectPath.slice(0, -1);
        }
        
        // 3. Cortamos la última carpeta (AMORPATAGONICOSOBERANADELCORAZON) 
        // para quedarnos exactamente en la carpeta 'src'
        const srcPath = projectPath.substring(0, projectPath.lastIndexOf('/'));
        
        // 4. Armamos la ruta final hacia los assets
        return 'file:///' + srcPath + '/assets/' + filename;
    } else {
        // Si el juego ya está exportado/compilado
        return '../assets/' + filename;
    }
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function ensureAnimalOverlay() {
    if (typeof document === 'undefined' || !document.body) return null;
    if (animalOverlay && animalOverlay.root && animalOverlay.root.parentNode) return animalOverlay;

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
    title.textContent = 'Evita los Animales';
    title.style.fontWeight = '700';
    title.style.fontSize = '24px';
    title.style.marginBottom = '10px';
    title.style.textAlign = 'center';

    const timer = document.createElement('div');
    timer.textContent = 'Tiempo: 15.0s';
    timer.style.fontSize = '18px';
    timer.style.marginBottom = '8px';
    timer.style.textAlign = 'center';
    timer.style.color = '#f8fafc';

    const hint = document.createElement('div');
    hint.textContent = '↑ ↓ mueve • evita los animales';
    hint.style.fontSize = '15px';
    hint.style.marginBottom = '10px';
    hint.style.textAlign = 'center';

    const gameZone = document.createElement('div');
    gameZone.style.position = 'relative';
    gameZone.style.width = GAME_WIDTH + 'px';
    gameZone.style.height = GAME_HEIGHT + 'px';
    gameZone.style.backgroundImage = `url('${getImagePath('backgroundAnimalMiniGame.jpg')}')`;
    gameZone.style.backgroundSize = 'cover';
    gameZone.style.backgroundPosition = 'center';
    gameZone.style.border = '2px solid rgba(255,255,255,0.25)';
    gameZone.style.borderRadius = '12px';
    gameZone.style.overflow = 'hidden';
    gameZone.style.margin = '0 auto';

    // Create lane dividers (horizontal)
    for (let i = 1; i < 3; i++) {
        const divider = document.createElement('div');
        divider.style.position = 'absolute';
        divider.style.top = (i * LANE_HEIGHT) + 'px';
        divider.style.left = '0';
        divider.style.width = '100%';
        divider.style.height = '2px';
        divider.style.background = 'rgba(255,255,255,0.3)';
        gameZone.appendChild(divider);
    }

    // Player car - positioned at the left side of middle lane
    const player = document.createElement('img');
    player.src = getImagePath('auto.png');
    player.style.position = 'absolute';
    player.style.left = '30px';
    player.style.top = LANE_HEIGHT + 'px';
    player.style.width = '120px';
    player.style.height = '100px';
    player.style.objectFit = 'contain';

    gameZone.appendChild(player);

    // Container for animal items
    const animalContainer = document.createElement('div');
    animalContainer.style.position = 'absolute';
    animalContainer.style.top = '0';
    animalContainer.style.left = '0';
    animalContainer.style.width = '100%';
    animalContainer.style.height = '100%';
    gameZone.appendChild(animalContainer);

    root.appendChild(title);
    root.appendChild(timer);
    root.appendChild(hint);
    root.appendChild(gameZone);
    document.body.appendChild(root);

    animalOverlay = { root, timer, gameZone, player, animalContainer };
    return animalOverlay;
}

function bindAnimalControls() {
    if (typeof document === 'undefined' || document.__animalArrowBindings) return;

    document.addEventListener('keydown', (event) => {
        const key = event.key || '';
        const code = event.keyCode || event.which;
        if (key === 'ArrowUp' || key === 'Up' || code === 38 || key.toLowerCase() === 'w') {
            animalArrowState.up = true;
        }
        if (key === 'ArrowDown' || key === 'Down' || code === 40 || key.toLowerCase() === 's') {
            animalArrowState.down = true;
        }
    });

    document.addEventListener('keyup', (event) => {
        const key = event.key || '';
        const code = event.keyCode || event.which;
        if (key === 'ArrowUp' || key === 'Up' || code === 38 || key.toLowerCase() === 'w') {
            animalArrowState.up = false;
        }
        if (key === 'ArrowDown' || key === 'Down' || code === 40 || key.toLowerCase() === 's') {
            animalArrowState.down = false;
        }
    });

    document.__animalArrowBindings = true;
}

function getAnimalInput() {
    if (typeof Input !== 'undefined' && typeof Input.isKeyPressed === 'function') {
        return {
            up: Input.isKeyPressed(38) || Input.isKeyPressed(87),
            down: Input.isKeyPressed(40) || Input.isKeyPressed(83)
        };
    }

    return {
        up: animalArrowState.up,
        down: animalArrowState.down
    };
}

function createAnimalItem(lane, startTime) {
    return {
        lane: lane,
        x: GAME_WIDTH,
        caught: false,
        startTime: startTime
    };
}

function updateAnimalOverlay() {
    if (!animalGame || !animalOverlay) return;

    const { timer } = animalOverlay;
    const remaining = Math.max(0, animalGame.totalTime - (Date.now() - animalGame.startedAt) / 1000);

    timer.textContent = 'Tiempo: ' + remaining.toFixed(1) + 's';

    // Update player position (vertical movement)
    const playerLaneY = animalGame.playerY - 20;
    animalOverlay.player.style.top = playerLaneY + 'px';

    // Clear and redraw animal items
    animalOverlay.animalContainer.innerHTML = '';
    animalGame.animals.forEach(item => {
        if (!item.caught) {
            const animalEl = document.createElement('img');
            animalEl.src = getImagePath('senial.gif');
            animalEl.style.position = 'absolute';
            animalEl.style.left = item.x + 'px';
            animalEl.style.top = (item.lane * LANE_HEIGHT + LANE_HEIGHT / 2 - 20) + 'px';
            animalEl.style.width = '50px';
            animalEl.style.height = '43px';
            animalEl.style.objectFit = 'contain';
            animalOverlay.animalContainer.appendChild(animalEl);
        }
    });
}

function updateAnimalGame() {
    if (!animalGame || animalGame.closed) return;

    const remaining = Math.max(0, animalGame.totalTime - (Date.now() - animalGame.startedAt) / 1000);
    if (remaining <= 0) {
        finishAnimalMiniGame();
        return;
    }

    // Player movement (vertical - up/down) - INSTANT lane switching with cooldown
    const { up, down } = getAnimalInput();
    const now = Date.now();
    const cooldown = 200; // milliseconds between switches
    
    if (up && !down && (!animalGame.lastMove || now - animalGame.lastMove > cooldown)) {
        animalGame.playerLane = Math.max(0, animalGame.playerLane - 1);
        animalGame.lastMove = now;
    }
    if (down && !up && (!animalGame.lastMove || now - animalGame.lastMove > cooldown)) {
        animalGame.playerLane = Math.min(2, animalGame.playerLane + 1);
        animalGame.lastMove = now;
    }
    
    // Update playerY for collision detection
    animalGame.playerY = animalGame.playerLane * LANE_HEIGHT + (LANE_HEIGHT / 2);

    // Spawn new animal items randomly
    if (Math.random() < 0.03 && animalGame.animals.length < 6) {
        const randomLane = Math.floor(Math.random() * 3);
        animalGame.animals.push(createAnimalItem(randomLane, Date.now()));
    }

    // Update animal items
    animalGame.animals = animalGame.animals.filter(item => {
        item.x -= 4; // Move left (slower than trash)

        // Check collision with player
        if (!item.caught && item.lane === Math.round(animalGame.playerLane)) {
            const playerX = 30;
            const playerY = animalGame.playerY;
            const animalCenterY = item.lane * LANE_HEIGHT + (LANE_HEIGHT / 2);
            
            // Simple collision detection
            if (item.x < playerX + 50 && item.x > playerX - 35 && Math.abs(animalCenterY - playerY) < 40) {
                playerCrashed = true;
                animalGame.crashed = true;
                finishAnimalMiniGame();
                return false;
            }
        }

        // Remove if off screen
        return item.x > -40;
    });

    updateAnimalOverlay();
}

function startAnimalMiniGame(time = 15) {
    if (animalGame && !animalGame.closed) return;

    bindAnimalControls();
    const overlay = ensureAnimalOverlay();
    if (!overlay) return;

    const totalSeconds = Math.max(Number(time) || 15, 10);

    animalGame = {
        playerLane: 1, // Start in middle lane
        playerY: LANE_HEIGHT + (LANE_HEIGHT / 2), // For collision detection
        animals: [],
        closed: false,
        crashed: false,
        lastMove: 0, // For movement cooldown
        startedAt: Date.now(),
        totalTime: totalSeconds
    };

    playerCrashed = false;

    updateAnimalOverlay();

    if (animalTick) clearInterval(animalTick);
    animalTick = setInterval(updateAnimalGame, 16);

    return 0;
}

function finishAnimalMiniGame() {
    if (!animalGame || animalGame.closed) return;

    animalGame.closed = true;
    if (animalTick) {
        clearInterval(animalTick);
        animalTick = null;
    }

    setTimeout(() => {
        closeAnimalMiniGame();
    }, 1000);
}

function closeAnimalMiniGame() {
    if (!animalGame) {
        const lastCrashed = typeof globalThis !== 'undefined' ? Boolean(globalThis.AnimalMiniGameCrashed) : false;
        return lastCrashed;
    }

    animalGame.closed = true;
    if (animalTick) {
        clearInterval(animalTick);
        animalTick = null;
    }
    if (animalOverlay && animalOverlay.root && animalOverlay.root.parentNode) {
        animalOverlay.root.parentNode.removeChild(animalOverlay.root);
    }

    const crashed = playerCrashed || animalGame.crashed;
    animalOverlay = null;
    animalGame = null;

    if (typeof globalThis !== 'undefined') {
        globalThis.AnimalMiniGameCrashed = crashed;
    }

    // Set crash state to a variable if provided
    if (animalRewardTargetVariableId !== null && animalRewardTargetVariableId !== undefined && animalRewardTargetVariableId !== '') {
        if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
            Core.Game.current.variables.set(animalRewardTargetVariableId, crashed ? 1 : 0);
        }
    }

    // If player crashed, set final1 (variable 0005) to 1
    if (crashed) {
        if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
            Core.Game.current.variables.set(5, 1);
            Core.Game.current.variables.set(4, 1);
        }
    }

    // Also set finMiniJuego3 (variable 0004) to 1 when time is done (game finished)
    if (typeof Core !== 'undefined' && Core.Game && Core.Game.current && Core.Game.current.variables) {
        Core.Game.current.variables.set(4, 1);
    }

    animalRewardTargetVariableId = null;
    return crashed;
}

Manager.Plugins.registerCommand(pluginName, 'Open Animal Minigame', (time, crashVariableId) => {
    animalRewardTargetVariableId = crashVariableId === undefined || crashVariableId === null || crashVariableId === ''
        ? null
        : Number(crashVariableId);
    return startAnimalMiniGame(time);
});

Manager.Plugins.registerCommand(pluginName, 'Get Animal Result', () => {
    return playerCrashed || (animalGame && animalGame.crashed) ? 1 : 0;
});

Manager.Plugins.registerCommand(pluginName, 'Close Animal Minigame', () => {
    return closeAnimalMiniGame();
});