const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const swooshPath = document.getElementById('collision-swoosh');
const targets = document.querySelectorAll('.target');
const svg = document.getElementById('game-svg');

let score = 0;
let totalAttempts = 0;
let currentShotInRound = 1;
let activeTargetIndex = -1;
let lastTargetIndex = -1;
let isCharging = false;
let power = 0;
let angle = -45; 
let ball = { x: -100, y: -100, vx: 0, vy: 0, active: false, radius: 8 };
let launcher = { x: 100, y: 0 };
let prevX = 0, prevY = 0;
let particles = [];

const path2D = new Path2D(swooshPath.getAttribute('d'));

function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    canvas.width = bounds.width;
    canvas.height = bounds.height;
    launcher.y = Math.min(Math.max(launcher.y, canvas.height * 0.5), svg.getBoundingClientRect().bottom);
}

function setupRound() {
    targets.forEach(t => { t.classList.remove('active'); t.classList.add('inactive'); });
    let newIndex;
    do { newIndex = Math.floor(Math.random() * targets.length); } while (newIndex === lastTargetIndex);
    activeTargetIndex = newIndex;
    lastTargetIndex = newIndex;
    targets[activeTargetIndex].classList.remove('inactive');
    targets[activeTargetIndex].classList.add('active');
    currentShotInRound = 1;
    const svgRect = svg.getBoundingClientRect();
    launcher.y = (window.innerHeight * 0.5) + Math.random() * (svgRect.bottom - (window.innerHeight * 0.5));
}

// UPDATED POP-UP LOGIC
function showScoreText(targetElement, message) {
    const rect = targetElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const el = document.createElement('div');
    el.className = 'bonus-text';
    el.innerText = message;
    el.style.left = `${centerX}px`; 
    el.style.top = `${centerY}px`;
    
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1500);
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 25; i++) {
        particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 15, vy: (Math.random() - 0.5) * 15, radius: Math.random() * 5 + 2, alpha: 1, color: color });
    }
}

window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Space') e.preventDefault();
    if (ball.active) return;
    if (e.code === 'ArrowLeft') angle = Math.max(-90, angle - 3);
    if (e.code === 'ArrowRight') angle = Math.min(0, angle + 3);
    if (e.code === 'Space') isCharging = true;
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && isCharging) {
        ball.x = launcher.x; ball.y = launcher.y;
        const rad = angle * Math.PI / 180;
        const force = 5 + (power / 4); 
        ball.vx = Math.cos(rad) * force; ball.vy = Math.sin(rad) * force;
        ball.active = true; totalAttempts++;
        document.getElementById('attempts').innerText = totalAttempts;
        power = 0; isCharging = false;
    }
});

function checkCollisions() {
    const targetEl = targets[activeTargetIndex];
    const rect = targetEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dist = Math.hypot(ball.x - centerX, ball.y - centerY);
    
    if (dist < (rect.width / 2) + ball.radius) {
        createExplosion(ball.x, ball.y, '#2ecc71');
        
        // UPDATED UI TRIGGERS
        if (currentShotInRound === 1) {
            score += 2;
            showScoreText(targetEl, "NICE! +2");
        } else {
            score += 1;
            showScoreText(targetEl, "+1");
        }

        document.getElementById('score').innerText = score;
        ball.active = false;
        if (score < 20) setTimeout(setupRound, 800);
        return;
    }

    const pt = svg.createSVGPoint(); pt.x = ball.x; pt.y = ball.y;
    const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (ctx.isPointInPath(path2D, svgP.x, svgP.y)) {
        ball.x = prevX; ball.y = prevY;
        const svgRect = svg.getBoundingClientRect();
        let nx = ball.x - (svgRect.left + svgRect.width / 2);
        let ny = ball.y - (svgRect.top + svgRect.height / 2);
        const nLen = Math.hypot(nx, ny); nx /= nLen; ny /= nLen;
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.6; ball.vy = (ball.vy - 2 * dot * ny) * 0.6;
        ball.x += nx * 10; ball.y += ny * 10;
    }
}

function update() {
    if (isCharging) { 
        power = Math.min(power + 1.5, 100); 
        document.getElementById('power-bar').style.width = power + '%'; 
    }

    if (ball.active) {
        prevX = ball.x; 
        prevY = ball.y;
        ball.vy += 0.25; 
        ball.x += ball.vx; 
        ball.y += ball.vy;
        checkCollisions();
        
        if (ball.y > canvas.height || ball.x > canvas.width || ball.x < 0) {
            ball.active = false;
            if (currentShotInRound === 2) setupRound(); else currentShotInRound = 2;
        }
    }

    particles.forEach((p, i) => { 
        p.x += p.vx; 
        p.y += p.vy; 
        p.alpha -= 0.02; 
        if (p.alpha <= 0) particles.splice(i, 1); 
    });

    draw();

    // WIN CONDITION CHECK
    if (score < 20) {
        requestAnimationFrame(update);
    } else {
        // Use setTimeout to ensure the DOM has updated the score text before the alert blocks the thread
        setTimeout(() => {
            alert(`Congrats! Don't forget to add your score to your LinkedIn resume. You took ${totalAttempts} launches in total.`); 
            location.reload(); 
        }, 100); 
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save(); ctx.translate(launcher.x, launcher.y); ctx.rotate(angle * Math.PI / 180);
    ctx.fillStyle = '#0078b4'; ctx.fillRect(0, -8, 50, 16); ctx.restore();
    ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.arc(launcher.x, launcher.y, 12, 0, Math.PI * 2); ctx.fill();
    if (ball.active) { ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fillStyle = '#333'; ctx.fill(); }
    particles.forEach(p => { ctx.globalAlpha = p.alpha; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1;
}

setupRound();
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
update();