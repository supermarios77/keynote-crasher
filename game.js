const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d')

const FLOOR = 780;
const SLING = { x: 270, y: 990 };

// x, y, w, h: where each picture sits around its own origin (copied from assets/layout.json)
const PICTURES = {
    set: ['sets/set_jim.webp', -445.4, -292.3, 945.4, 293.1],
    body: ['characters/jim/jim_b_hold.webp', -59.2, -164.8, 145.2, 168.4],
    head: ['characters/jim/jim_h_closed.webp', -51.0, -280.2, 103.2, 142.0],
    sling: ['props/sling.webp', -50.4, -17.8, 100.9, 217.8],
    shot: ['projectiles/a_dongle.webp', -30.9, -13.1, 58.1, 35.9],
};

const images = {};

function load(name) {
    const img = new Image();
    img.src = 'assets/' + PICTURES[name][0];
    images[name] = img;
    return img.decode();
}

function draw(name, x, y) {
    const [, dx, dy, w, h] = PICTURES[name];
    ctx.drawImage(images[name], x + dx, y + dy, w, h);
}

function render() {
    ctx.fillStyle = '#cfe6ee';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#2a3238';
    ctx.fillRect(0, FLOOR, canvas.width, canvas.height - FLOOR)

    draw('set', 270, FLOOR);
    draw('body', 270, FLOOR); // body and head share one origin: the boss's feet
    draw('head', 270, FLOOR);
    draw('sling', SLING.x, SLING.y);
    draw('shot', SLING.x, SLING.y);
}

Promise.all(Object.keys(PICTURES).map(load)).then(render);