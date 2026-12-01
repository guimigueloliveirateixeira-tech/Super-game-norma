const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const worldSelect = document.getElementById('worldSelect');
const scoreEl = document.getElementById('score');
const totalScoreEl = document.getElementById('totalScore');
const livesEl = document.getElementById('lives');
const powerValueEl = document.getElementById('powerValue');
const powerButton = document.getElementById('powerButton');
const itemsEl = document.getElementById('items');

const worlds = {
  forest:    { sky:'#79cce8', ground:'#55a64f', dirt:'#825d3b', deco:'🌳', item:'💎', creature:'🤖' },
  crystal:   { sky:'#b79cff', ground:'#a896d8', dirt:'#67528a', deco:'💎', item:'💎', creature:'👾' },
  island:    { sky:'#62c8ff', ground:'#e7c36a', dirt:'#b58b50', deco:'🌴', item:'🐚', creature:'🦀' },
  blocks:    { sky:'#78aaff', ground:'#9a9a9a', dirt:'#676767', deco:'🏢', item:'🧱', creature:'🤖' },
  underwater:{ sky:'#0e75ad', ground:'#d6bd79', dirt:'#9f8662', deco:'🪸', item:'🐚', creature:'🦀' }
};

const keys = {};
const player = { x:70, y:390, w:34, h:46, vx:0, vy:0, onGround:false, facing:1, invincible:0 };
let world;
let score = 0;
let lives = 3;
let power = 100;
let collectibles = [];
let creatures = [];
let particles = [];
let state = 'playing';

const platforms = [
  {x:150,y:390,w:120,h:18}, {x:330,y:330,w:120,h:18},
  {x:520,y:390,w:120,h:18}, {x:700,y:300,w:120,h:18}
];

function resetWorld() {
  world = worlds[worldSelect.value];
  Object.assign(player, {x:70,y:390,vx:0,vy:0,onGround:false,facing:1,invincible:0});
  score = 0;
  lives = 3;
  power = 100;
  state = 'playing';
  collectibles = [
    {x:195,y:350,got:false},{x:375,y:290,got:false},{x:565,y:350,got:false},
    {x:745,y:260,got:false},{x:860,y:400,got:false},{x:280,y:420,got:false},
    {x:660,y:420,got:false},{x:80,y:410,got:false}
  ].map(item => ({...item,w:24,h:24}));
  creatures = [
    {x:430,y:412,w:38,h:38,vx:1.2,min:390,max:500},
    {x:790,y:412,w:38,h:38,vx:-1.1,min:700,max:900}
  ];
  particles = [];
  updateUI();
}

function updateUI() {
  scoreEl.textContent = score;
  totalScoreEl.textContent = collectibles.length;
  livesEl.textContent = lives;
  powerValueEl.textContent = `${Math.floor(power)}%`;
  powerButton.disabled = power < 40 || state !== 'playing';
  if (!collectibles.some(item => item.got)) {
    itemsEl.innerHTML = '<em>Vazia</em>';
  }
}

function rects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function burst(x, y) {
  for (let i = 0; i < 12; i++) {
    particles.push({x,y,vx:(Math.random()-0.5)*6,vy:(Math.random()-0.7)*5,life:35,color:i%2?'#fff':'#ffd84d'});
  }
}

function hurtPlayer() {
  if (player.invincible > 0 || state !== 'playing') return;
  lives--;
  burst(player.x+17, player.y+20);
  if (lives <= 0) {
    lives = 0;
    state = 'lost';
  } else {
    player.x = 70; player.y = 390; player.vx = 0; player.vy = 0; player.invincible = 120;
  }
  updateUI();
}

function usePower() {
  if (power >= 40 && player.onGround && state === 'playing') {
    power -= 40;
    player.vy = -17;
    player.onGround = false;
    updateUI();
  }
}

function update() {
  if (state !== 'playing') return;

  if (keys.ArrowLeft || keys.a) { player.vx = -4.4; player.facing = -1; }
  else if (keys.ArrowRight || keys.d) { player.vx = 4.4; player.facing = 1; }
  else player.vx *= 0.75;

  if ((keys.ArrowUp || keys.w || keys[' ']) && player.onGround) {
    player.vy = -12;
    player.onGround = false;
  }

  player.vy += 0.55;
  player.x += player.vx;
  player.y += player.vy;

  if (player.x < 0) player.x = 0;
  if (player.x + player.w > canvas.width) player.x = canvas.width - player.w;

  player.onGround = false;
  const groundY = 450;

  platforms.forEach(p => {
    if (player.vy >= 0 && player.x+player.w > p.x && player.x < p.x+p.w && player.y+player.h >= p.y && player.y+player.h <= p.y+20) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  });

  if (player.y + player.h >= groundY) {
    player.y = groundY - player.h;
    player.vy = 0;
    player.onGround = true;
  }

  collectibles.forEach(item => {
    if (!item.got && rects(player, item)) {
      item.got = true;
      score++;
      burst(item.x+12,item.y+12);
      updateUI();
    }
  });

  creatures.forEach(creature => {
    creature.x += creature.vx;
    if (creature.x < creature.min || creature.x > creature.max) creature.vx *= -1;
    if (rects(player, creature)) hurtPlayer();
  });

  particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life--; });
  particles = particles.filter(p => p.life > 0);

  power = Math.min(100, power + 0.22);
  if (power >= 40) powerButton.disabled = false;
  powerValueEl.textContent = `${Math.floor(power)}%`;

  if (score === collectibles.length) {
    state = 'won';
  }

  if (player.invincible > 0) player.invincible--;
}

function drawBackground() {
  ctx.fillStyle = world.sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffe67a';
  ctx.beginPath(); ctx.arc(840,70,38,0,Math.PI*2); ctx.fill();
  ctx.font = '56px serif';
  ctx.fillText(world.deco,80,330); ctx.fillText(world.deco,650,330);

  platforms.forEach(p => {
    ctx.fillStyle = world.ground;
    ctx.fillRect(p.x,p.y,p.w,p.h);
    ctx.fillStyle = world.dirt;
    for (let x=p.x; x<p.x+p.w; x+=24) ctx.fillRect(x,p.y+8,18,10);
  });

  ctx.fillStyle = world.ground;
  ctx.fillRect(0,450,canvas.width,90);
  ctx.fillStyle = world.dirt;
  for (let x=0; x<canvas.width; x+=48) ctx.fillRect(x,492,32,48);
}

function draw() {
  drawBackground();

  collectibles.forEach(item => {
    if (!item.got) {
      ctx.font = '28px serif';
      ctx.fillText(world.item,item.x,item.y+24);
    }
  });

  creatures.forEach(creature => {
    ctx.font = '38px serif';
    ctx.fillText(world.creature,creature.x,creature.y+34);
  });

  particles.forEach(p => {
    ctx.globalAlpha = Math.min(1,p.life/20);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x,p.y,5,5);
  });
  ctx.globalAlpha = 1;

  if (player.invincible <= 0 || Math.floor(player.invincible/8)%2===0) {
    ctx.save();
    ctx.translate(player.x+player.w/2,player.y);
    ctx.scale(player.facing,1);
    ctx.translate(-(player.x+player.w/2),-player.y);
    ctx.fillStyle='#ffbd36'; ctx.fillRect(player.x+4,player.y+10,26,32);
    ctx.fillStyle='#d98a35'; ctx.beginPath(); ctx.arc(player.x+17,player.y+9,13,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#26396d'; ctx.fillRect(player.x+9,player.y+7,16,7);
    ctx.fillStyle='#26396d'; ctx.fillRect(player.x+6,player.y+42,8,10); ctx.fillRect(player.x+20,player.y+42,8,10);
    ctx.restore();
  }

  ctx.fillStyle='rgba(27,42,86,.88)'; ctx.fillRect(25,20,170,18);
  ctx.fillStyle='#ffd84d'; ctx.fillRect(25,20,170*power/100,18);
  ctx.fillStyle='white'; ctx.font='14px system-ui'; ctx.fillText('PODER',25,58);

  const collected = collectibles.filter(item => item.got).map(() => world.item);
  if (collected.length) {
    itemsEl.innerHTML = collected.map(item => `<span class="item">${item}</span>`).join('');
  }

  if (state === 'won' || state === 'lost') {
    ctx.fillStyle='rgba(10,20,50,.86)'; ctx.fillRect(280,190,400,150);
    ctx.textAlign='center'; ctx.fillStyle='white'; ctx.font='bold 34px system-ui';
    ctx.fillText(state==='won'?'Mundo concluído!':'Fim do jogo',480,250);
    ctx.font='18px system-ui';
    ctx.fillText(state==='won'?`${score} tesouros encontrados!`:`Encontraste ${score} tesouros`,480,290);
    ctx.fillText('Escolhe “Reiniciar” para jogar novamente.',480,320);
    ctx.textAlign='start';
  }
}

function loop() { update(); draw(); requestAnimationFrame(loop); }

worldSelect.addEventListener('change',resetWorld);
powerButton.addEventListener('click',usePower);

window.addEventListener('keydown',event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys[key] = true;
  if (['ArrowUp','ArrowLeft','ArrowRight',' ','w','a','d'].includes(key)) event.preventDefault();
  if (key === 'e' || key === 'Enter') usePower();
  if (state !== 'playing' && (key === 'r' || key === 'Enter')) resetWorld();
});
window.addEventListener('keyup',event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys[key] = false;
});

document.querySelectorAll('[data-key]').forEach(button => {
  const key = button.dataset.key;
  button.addEventListener('pointerdown',event => { event.preventDefault(); keys[key]=true; });
  button.addEventListener('pointerup',() => keys[key]=false);
  button.addEventListener('pointercancel',() => keys[key]=false);
  button.addEventListener('pointerleave',() => keys[key]=false);
});

resetWorld();
loop();
