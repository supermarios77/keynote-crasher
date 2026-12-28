const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d')

const FLOOR = 780;
const SLING = { x: 270, y: 990 };
const MAX_PULL = 110;
const POWER = 1270;
const AMMO = { // the keys match the names in PICTURES
    dongle: { gravity: 900, damage: 15, size: 17 },
    star: { gravity: 1400, damage: 35, size: 24 },
}
const HEAD = { y: FLOOR - 198, r: 47 }; // Jim's face
const boss = { x: 270, speed: 90 }; // where his feet are, pixels per second

// x, y, w, h: where each picture sits around its own origin (copied from assets/layout.json)
const PICTURES = {
    set: ['sets/set_jim.webp', -445.4, -292.3, 945.4, 293.1],
    body: ['characters/jim/jim_b_hold.webp', -59.2, -164.8, 145.2, 168.4],
    head: ['characters/jim/jim_h_closed.webp', -51.0, -280.2, 103.2, 142.0],
    dazed: ['characters/jim/jim_h_dazed.webp', -51.0, -280.2, 104.0, 145.2],
    sling: ['props/sling.webp', -50.4, -17.8, 100.9, 217.8],
    dongle: ['projectiles/a_dongle.webp', -30.9, -13.1, 58.1, 35.9],
    star: ['projectiles/a_star.webp', -29.1, -31.3, 58.9, 57.0],
};

const images = {};
const BUTTONS = [
    { kind: 'dongle', x: 80, y: 1080 },
    { kind: 'star', x: 460, y: 1080 },
]

let pull = null; // {x, y} while dragging
let shot = null; // {x, y, vx, vy} while flying
let stun = 0; // seconds left seeing stars
let ego = 100;
let ammo = 'dongle';

function load(name) {
    const img = new Image();
    img.src = 'assets/' + PICTURES[name][0];
    images[name] = img;
    return img.decode();
}

function draw(name, x, y, angle = 0) {
    const [, dx, dy, w, h] = PICTURES[name];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(images[name], dx, dy, w, h);
    ctx.restore();
}

function band(x1, y1, x2, y2) {
    ctx.strokeStyle = "#ff5a45"
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
}

function render() {
    ctx.fillStyle = '#cfe6ee';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#2a3238';
    ctx.fillRect(0, FLOOR, canvas.width, canvas.height - FLOOR)

    draw('set', 270, FLOOR);
    draw('body', boss.x, FLOOR); // body and head share one origin: the boss's feet
    draw(stun > 0 || ego === 0 ? 'dazed' : 'head', boss.x, FLOOR);

    const px = SLING.x + (pull ? pull.x : 0);
    const py = SLING.y + (pull ? pull.y : 0);
    band(SLING.x + 40, SLING.y - 6, px, py); // behind the sling
    draw('sling', SLING.x, SLING.y);
    band(SLING.x - 40, SLING.y - 6, px, py); // in front

    // ego bar
    ctx.fillStyle = '#fff';
    ctx.fillRect(60, 60, 420, 28);
    ctx.fillStyle = '#ff5a45';
    ctx.fillRect(64, 64, 412 * ego / 100, 20);

    if (ego == 0) {
        ctx.fillStyle = '#12181b';
        ctx.font = 'bold 36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Ego crushed! Tap to replay', 270, 160);
    };

    for (const b of BUTTONS) {
        ctx.fillStyle = b.kind === ammo ? '#ffc53d' : '#fff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 48, 0, Math.PI * 2);
        ctx.fill();
        draw(b.kind, b.x, b.y);
    };

    if (shot) draw(shot.kind, shot.x, shot.y, shot.angle);
    else draw(ammo, px, py);
}

function update(dt) {
    stun = Math.max(0, stun - dt);
    if (stun === 0 && ego > 0) {
        boss.x += boss.speed * dt;
        if (boss.x > 420) boss.speed = -Math.abs(boss.speed);
        if (boss.x < 120) boss.speed = Math.abs(boss.speed);
    }

    if (!shot) return;
    const a = AMMO[shot.kind];
    shot.vy += a.gravity * dt;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.angle += 8 * dt;

    if (Math.hypot(shot.x - (boss.x + 15), shot.y - HEAD.y) < HEAD.r + a.size) {
        ego = Math.max(0, ego - a.damage);
        stun = 1.2;
        shot = null;
        return;
    }
    const gone = shot.y > canvas.height || shot.x < -50 || shot.x > canvas.width + 50;
    if (gone) shot = null;
}

// finger position in canvas units (the canvas is scaled to fit the screen)
function point(e) {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / canvas.width, r.height / canvas.height)
    return {
        x: (e.clientX - r.left - (r.width - canvas.width * scale) / 2) / scale,
        y: (e.clientY - r.top - (r.height - canvas.height * scale) / 2) / scale,
    };
}

function aim(e) {
    const p = point(e);
    const x = p.x - SLING.x, y = p.y - SLING.y;
    const k = Math.min(1, MAX_PULL / Math.hypot(x, y));
    pull = { x: x * k, y: y * k };
}

canvas.addEventListener('pointerdown', e => {
    if (ego === 0) {
        ego = 100;
        stun = 0;
        return;
    };
    const p = point(e);
    const button = BUTTONS.find(b => Math.hypot(p.x - b.x, p.y - b.y) < 48);
    if (button) {
        ammo = button.kind;
        return;
    }
    if (shot || Math.hypot(p.x - SLING.x, p.y - SLING.y) > 90) return;
    canvas.setPointerCapture(e.pointerId)
    aim(e);
});

canvas.addEventListener('pointermove', e => {
    if (pull) aim(e);
});

canvas.addEventListener('pointerup', () => {
    if (!pull) return;
    const length = Math.hypot(pull.x, pull.y);
    if (length > 16 && pull.y > 0) { // pulled down far enough
        const speed = POWER * length / MAX_PULL;
        shot = {
            x: SLING.x + pull.x, y: SLING.y + pull.y,
            vx: -pull.x / length * speed, vy: -pull.y / length * speed,
            angle: 0,
            kind: ammo,
        };
    }
    pull = null;
});

canvas.addEventListener('pointercancel', () => { pull = null; });

let last = 0;

function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000); // seconds since last frame
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
}

Promise.all(Object.keys(PICTURES).map(load)).then(() => requestAnimationFrame(loop));