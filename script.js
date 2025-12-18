// Configurazione Simboli
const symbols = [
    { id: 1, file: 'sym1.jpg', value: 1, weight: 10 },
    { id: 2, file: 'sym2.jpg', value: 1, weight: 10 },
    { id: 3, file: 'sym3.jpg', value: 1, weight: 10 },
    { id: 4, file: 'sym4.jpg', value: 2, weight: 9 },
    { id: 5, file: 'sym5.jpg', value: 3, weight: 7 },
    { id: 6, file: 'sym6.jpg', value: 4, weight: 7 },
    { id: 7, file: 'sym7.jpg', value: 5, weight: 6 },
    { id: 8, file: 'sym8.jpg', value: 8, weight: 4 },
    { id: 9, file: 'sym9.jpg', value: 12, weight: 3 },
    { id: 10, file: 'sym10.jpg', value: 20, weight: 3 },
    { id: 11, file: 'scatter.jpg', value: 0, weight: 3 }, 
    { id: 12, file: 'bonus.jpg', value: 50, weight: 2 }  
];

const WILD_TRANSFORM_IDS = [2, 3, 8]; 

let balance = 1000;
let currentBet = 1;
let autoSpinActive = false;
let isSpinning = false;
let musicStarted = false;
let freeSpins = 0;
let isFreeSpinMode = false;
let forcedBonus = false; 
let currentAnimationDelay = 0; 

let spinSpeeds = { slow: 400, normal: 200, fast: 50 };
let currentSpeed = 'normal';

const audioBg = document.getElementById('audio-bg');
const audioSpin = document.getElementById('audio-spin');
const audioWin = document.getElementById('audio-win');

audioBg.volume = 0.3;
audioSpin.volume = 1.0;
if(audioWin) audioWin.volume = 1.0;

document.body.addEventListener('click', function() {
    if (!musicStarted) {
        audioBg.play().catch(e => {});
        musicStarted = true;
    }
}, { once: true });

function startGame() {
    playSound('audio-start');
    document.getElementById('welcome-screen').style.display = 'none';
    document.getElementById('game-container').classList.remove('hidden-game');
    if (!musicStarted) {
        document.getElementById('audio-bg').play().catch(e => {});
        musicStarted = true;
    }
}

function playSound(id) {
    const sound = document.getElementById(id);
    if(sound) {
        sound.pause();
        sound.currentTime = 0;
        sound.play().catch(e => {});
    }
}

function getFrameClass(id) {
    return `frame-id-${id}`;
}

function setSpeed(speed) {
    playSound('audio-click');
    currentSpeed = speed;
    document.querySelectorAll('.btn-speed').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`speed-${speed}`).classList.add('active');
}

function buyBonus() {
    playSound('audio-click');
    if (isSpinning || isFreeSpinMode) return;
    let cost = currentBet * 100;
    if (balance < cost) {
        alert("Saldo insufficiente!");
        return;
    }
    if(confirm(`Comprare Bonus per ${cost.toFixed(2)}€?`)) {
        balance -= cost;
        updateUI();
        forcedBonus = true; 
        playSound('audio-bonus'); 
        spin(); 
    }
}

function changeBet(amount) {
    playSound('audio-click');
    if (currentBet + amount > 0) { currentBet += amount; updateUI(); }
}

function toggleAuto() {
    playSound('audio-click');
    autoSpinActive = !autoSpinActive;
    toggleAutoUI();
    if (autoSpinActive) spin();
}

function toggleAutoUI() {
    let btn = document.getElementById('btn-auto');
    if (autoSpinActive) {
        btn.classList.add('active');
        btn.innerText = "⏹ STOP";
    } else {
        btn.classList.remove('active');
        btn.innerText = "🔄 AUTO";
    }
}

function getRandomSymbolForReel(reelIndex, existingSymbolsInReel) {
    if (forcedBonus) {
        if (reelIndex === 0 || reelIndex === 2 || reelIndex === 4) {
            let hasScatter = existingSymbolsInReel.some(s => s.id === 11);
            if (!hasScatter) { }
        }
    }
    let canHaveScatter = (reelIndex === 0 || reelIndex === 2 || reelIndex === 4);
    let alreadyHasScatter = existingSymbolsInReel.some(s => s.id === 11);
    let possibleSymbols = symbols.filter(sym => {
        if (sym.id === 11) return canHaveScatter && !alreadyHasScatter;
        return true;
    });
    let totalWeight = possibleSymbols.reduce((sum, sym) => sum + sym.weight, 0);
    let random = Math.random() * totalWeight;
    for (let sym of possibleSymbols) {
        if (random < sym.weight) return sym;
        random -= sym.weight;
    }
    return possibleSymbols[0];
}

function initReels() {
    for (let i = 1; i <= 5; i++) {
        let reel = document.getElementById(`reel${i}`);
        let html = '';
        for(let k=0; k<3; k++) { 
            let sym = symbols[Math.floor(Math.random() * symbols.length)];
            let frameClass = getFrameClass(sym.id);
            html += `<div class="symbol-box"><div class="symbol-card ${frameClass}"><img src="img/${sym.file}" class="symbol"></div></div>`;
        }
        reel.innerHTML = html;
    }
}

function spin() {
    if (isSpinning) return;
    
    if (!isFreeSpinMode && !forcedBonus && balance < currentBet) {
        alert("Saldo insufficiente!");
        autoSpinActive = false;
        toggleAutoUI();
        return;
    }

    if (!isFreeSpinMode && !forcedBonus) {
        balance -= currentBet;
    } else if (isFreeSpinMode) {
        freeSpins--;
        if (freeSpins <= 0) {
            isFreeSpinMode = false;
            document.getElementById('fs-panel').classList.add('hidden');
        } else {
            document.getElementById('fs-count').innerText = freeSpins;
        }
    }

    updateUI();
    isSpinning = true;
    document.getElementById('win-display').innerText = isFreeSpinMode ? `GIRI GRATIS: ${freeSpins}` : "GIRANDO...";
    
    document.getElementById('reels-container').classList.remove('dimmed');
    document.querySelectorAll('.winner').forEach(el => el.classList.remove('winner'));
    hideWinAnimation();

    playSound('audio-spin');

    let finalReels = [];
    if (forcedBonus) {
        for(let i=0; i<5; i++) {
            let col = [];
            for(let k=0; k<3; k++) {
                if ((i === 0 || i === 2 || i === 4) && k === 1) {
                    col.push(symbols.find(s => s.id === 11)); 
                } else {
                    let sym = symbols[Math.floor(Math.random() * symbols.length)];
                    while(sym.id === 11) sym = symbols[Math.floor(Math.random() * symbols.length)];
                    col.push(sym);
                }
            }
            finalReels.push(col);
        }
        forcedBonus = false; 
    } else {
        for(let i=0; i<5; i++) {
            let reelSymbols = [];
            for(let k=0; k<3; k++) {
                let sym = getRandomSymbolForReel(i, reelSymbols);
                reelSymbols.push(sym);
            }
            finalReels.push(reelSymbols);
        }
    }

    let delay = spinSpeeds[currentSpeed];

    for (let i = 1; i <= 5; i++) {
        let reel = document.getElementById(`reel${i}`);
        let animationHtml = "";
        
        for(let k=0; k<12; k++) {
            let rnd = symbols[Math.floor(Math.random() * symbols.length)].file;
            animationHtml += `<div class="symbol-box"><div class="symbol-card frame-id-1"><img src="img/${rnd}" class="symbol blur"></div></div>`;
        }
        
        for(let k=0; k<3; k++) {
            let sym = finalReels[i-1][k];
            let isWild = (sym.id === 12);
            if (isFreeSpinMode && WILD_TRANSFORM_IDS.includes(sym.id)) isWild = true;
            let frameClass = getFrameClass(sym.id);
            if (isWild && isFreeSpinMode) frameClass = 'frame-id-12';
            let wildBadge = isWild ? '<div class="wild-badge">WILD</div>' : '';
            animationHtml += `<div class="symbol-box"><div class="symbol-card ${frameClass}" id="real-card-${i}-${k}"><img src="img/${sym.file}" class="symbol">${wildBadge}</div></div>`;
        }
        
        reel.innerHTML = animationHtml;

        setTimeout(() => {
            reel.style.transition = `transform ${delay/1000 * 4}s cubic-bezier(0.1, 0.9, 0.1, 1)`;
            // Calcolo esatto per 55vh di altezza (stessa del CSS)
            reel.style.transform = `translateY(calc(-100% + 55vh))`; 
            playSound('audio-reel-stop');
        }, i * delay); 
    }

    let totalSpinTime = (delay * 5) + 500;

    setTimeout(() => {
        resetReelsVisual(finalReels);
        checkWin(finalReels);
        isSpinning = false;
        
        if ((autoSpinActive || isFreeSpinMode) && balance >= 0) {
            let nextSpinDelay = currentAnimationDelay > 0 ? currentAnimationDelay + 500 : 500;
            if (currentSpeed === 'fast' && currentAnimationDelay === 0) nextSpinDelay = 100;
            setTimeout(spin, nextSpinDelay); 
        } else {
            autoSpinActive = false;
            toggleAutoUI();
        }
    }, totalSpinTime);
}

function resetReelsVisual(finalReels) {
    for (let i = 1; i <= 5; i++) {
        let reel = document.getElementById(`reel${i}`);
        reel.style.transition = "none";
        reel.style.transform = "translateY(0)";
        let staticHtml = "";
        for(let k=0; k<3; k++) {
            let sym = finalReels[i-1][k];
            let isWild = (sym.id === 12);
            if (isFreeSpinMode && WILD_TRANSFORM_IDS.includes(sym.id)) isWild = true;
            let frameClass = getFrameClass(sym.id);
            if (isWild && isFreeSpinMode) frameClass = 'frame-id-12';
            let wildBadge = isWild ? '<div class="wild-badge">WILD</div>' : '';
            staticHtml += `<div class="symbol-box"><div class="symbol-card ${frameClass}" id="static-card-${i}-${k}"><img src="img/${sym.file}" class="symbol">${wildBadge}</div></div>`;
        }
        reel.innerHTML = staticHtml;
    }
}

function checkWin(reels) {
    let totalWin = 0;
    let winningCoords = []; 
    currentAnimationDelay = 0; 

    let scatterCount = 0;
    reels.flat().forEach(s => { if(s.id === 11) scatterCount++; });

    if (scatterCount >= 3) {
        playSound('audio-scatter'); 
        setTimeout(() => {
            document.getElementById('bonus-overlay').classList.add('visible');
            document.getElementById('bonus-overlay').classList.remove('hidden');
            playSound('audio-bonus'); 
        }, 500);
        return; 
    }

    const paylines = [
        [0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [2, 2, 2, 2, 2], 
        [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], 
        [2, 2, 1, 0, 0], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2], 
        [1, 0, 1, 2, 1], [0, 1, 1, 1, 0], [2, 1, 1, 1, 2], 
        [0, 2, 0, 2, 0], [2, 0, 2, 0, 2], [1, 2, 1, 0, 1], 
        [1, 0, 1, 0, 1], [0, 2, 2, 2, 0], [2, 0, 0, 0, 2], 
        [0, 2, 1, 2, 0], [2, 0, 1, 0, 2]
    ];

    paylines.forEach((line) => {
        let lineSymbols = line.map((row, col) => {
            let sym = reels[col][row];
            if (isFreeSpinMode && WILD_TRANSFORM_IDS.includes(sym.id)) {
                return { ...sym, id: 12, value: 50 }; 
            }
            return sym;
        });
        
        let matchId = null; let matchValue = 0;
        
        for (let s of lineSymbols) {
            if (s.id !== 12 && s.id !== 11) { matchId = s.id; matchValue = s.value; break; }
        }
        if (matchId === null) { matchId = 12; matchValue = 50; } 

        let count = 0;
        for (let s of lineSymbols) {
            if (s.id === matchId || s.id === 12) count++; else break;
        }

        if (count >= 3) {
            let multiplier = 0.5;
            if (count === 4) multiplier = 2;
            if (count === 5) multiplier = 10;
            totalWin += (matchValue * currentBet * multiplier);
            for(let i=0; i<count; i++) winningCoords.push(`static-card-${i+1}-${line[i]}`);
        }
    });

    if (totalWin > 0) {
        document.getElementById('reels-container').classList.add('dimmed');
        let uniqueWinners = [...new Set(winningCoords)];
        uniqueWinners.forEach(id => {
            let card = document.getElementById(id);
            if(card) card.classList.add('winner');
        });

        balance += totalWin;
        document.getElementById('win-display').innerText = `VINTI: ${totalWin.toFixed(2)}€`;
        document.getElementById('win-display').style.color = "#ffd700";
        
        if(audioWin) { audioWin.currentTime = 0; audioWin.play(); }

        let duration = 1500;
        if (totalWin >= currentBet * 10) duration = 3000;
        currentAnimationDelay = duration; 
        
        if (totalWin >= currentBet * 50) {
            showWinAnimation("MEGA WIN!", totalWin.toFixed(2) + "€", duration);
            playSound('audio-bigwin');
        } else if (totalWin >= currentBet * 10) {
            showWinAnimation("BIG WIN!", totalWin.toFixed(2) + "€", duration);
            playSound('audio-bigwin');
        } else {
            showWinAnimation("VITTORIA!", totalWin.toFixed(2) + "€", duration);
            playSound('audio-win');
        }

    } else if (!isFreeSpinMode) {
        document.getElementById('win-display').innerText = "0.00€";
        document.getElementById('win-display').style.color = "white";
    }

    updateUI();
}

function startFreeSpins() {
    playSound('audio-bonus');
    document.getElementById('bonus-overlay').classList.remove('visible');
    document.getElementById('bonus-overlay').classList.add('hidden');
    freeSpins = 10;
    isFreeSpinMode = true;
    document.getElementById('fs-panel').classList.remove('hidden');
    document.getElementById('fs-count').innerText = freeSpins;
    setTimeout(spin, 1000);
}

function showWinAnimation(title, amount, duration) {
    const overlay = document.getElementById('win-overlay');
    document.getElementById('win-title').innerText = title;
    document.getElementById('win-amount').innerText = amount;
    overlay.classList.remove('hidden');
    overlay.classList.add('visible');
    
    setTimeout(() => { 
        if(overlay.classList.contains('visible')) {
            overlay.classList.remove('visible'); 
            overlay.classList.add('hidden');
        }
    }, duration);
}

function skipAnimation() {
    const overlay = document.getElementById('win-overlay');
    overlay.classList.remove('visible');
    overlay.classList.add('hidden');
    currentAnimationDelay = 100; 
}

function hideWinAnimation() {
    const overlay = document.getElementById('win-overlay');
    overlay.classList.remove('visible');
    overlay.classList.add('hidden');
}

function updateUI() {
    document.getElementById('balance').innerText = balance.toFixed(2) + "€";
    document.getElementById('current-bet').innerText = currentBet.toFixed(2) + "€";
    document.getElementById('buy-bonus-cost').innerText = (currentBet * 100).toFixed(0) + "€";
}

initReels();
updateUI();