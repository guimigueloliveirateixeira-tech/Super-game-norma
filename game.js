const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const worldSelect = document.getElementById('worldSelect');
const crystalsEl = document.getElementById('crystals');
const backpackCountEl = document.getElementById('backpackCount');
const itemsEl = document.getElementById('items');

const keys = {};
const player = { x:70, y:390, w:34, h:46, vx:0, vy:0, onGround:false, facing:1 };
let crystals = 0;
let backpack = [];
let power = 100;
let gameWon = false;

const worlds = {
  forest:{ sky:'#86d4ff', ground:'#55a64f', dirt:'#8a603c', deco:'🌳', icon:'💎' },
  crystal:{ sky:'#b79cff', ground:'#b8a1e8', dirt:'#67528a', deco:'💎', icon:'💎' },
  island:{ sky:'#62c8ff', ground:'#e7c36a', dirt:'#b58b50', deco:'🌴', icon:'🐚' },
  blocks:{ sky:'#78aaff', ground:'#9a9a9a', dirt:'#676767', deco:'🏢', icon:'🧱' },
  underwater:{ sky:'#0e75ad', ground:'#d6bd79', dirt:'#9f8662', deco:'🪸', icon:'🐚' }
};

let world = worlds.forest;
let collectibles = [];
let creatures = [];

function resetWorld() {
  world = worlds[worldSelect.value];
  player.x=70; player.y=390; player.vx=0; player.vy=0;
  crystals=0; backpack=[]; power=100; gameWon=false;
  updateUI();
  collectibles=[];
  for(let i=0;i<8;i++) collectibles.push({x:170+i*95,y:360-(i%3)*85,w:22,h:22,got:false,icon:world.icon});
  creatures=[{x:430,y:408,w:38,h:38,v:1},{x:760,y:408,w:38,h:38,v:-1}];
}

function updateUI(){
  crystalsEl.textContent=crystals;
  backpackCountEl.textContent=backpack.length;
  itemsEl.innerHTML=backpack.length ? backpack.map(i=>`<span class="item">${i}</span>`).join('') : '<em>Vazia</em>';
}

function rects(a,b){ return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y; }

function update(){
  if(keys.ArrowLeft || keys.a) { player.vx=-4.4; player.facing=-1; }
  else if(keys.ArrowRight || keys.d) { player.vx=4.4; player.facing=1; }
  else player.vx*=0.75;
  if((keys.ArrowUp || keys.w || keys[' ']) && player.onGround){ player.vy=-12; player.onGround=false; }

  player.vy+=0.55;
  player.x+=player.vx; player.y+=player.vy;
  if(player.x<0) player.x=0; if(player.x+player.w>canvas.width) player.x=canvas.width-player.w;
  const groundY=450;
  if(player.y+player.h>=groundY){ player.y=groundY-player.h; player.vy=0; player.onGround=true; }

  collectibles.forEach(c=>{ if(!c.got && rects(player,c)){ c.got=true; crystals++; if(backpack.length<8){ backpack.push(c.icon); } updateUI(); } });
  creatures.forEach(c=>{ c.x+=c.v*1.4; if(c.x<90||c.x>900)c.v*=-1; if(rects(player,c)){ player.x=70; player.y=390; player.vx=0; player.vy=0; } });
  power=Math.min(100,power+0.22);
  if(crystals===collectibles.length && !gameWon){ gameWon=true; setTimeout(()=>alert('Incrível! Exploraste todo este mundo!'),50); }
}

function usePower(){
  if(power>=40 && player.onGround){ power-=40; player.vy=-17; player.onGround=false; }
}

document.getElementById('powerButton').addEventListener('click',usePower);
worldSelect.addEventListener('change',resetWorld);

window.addEventListener('keydown',e=>{ keys[e.key]=true; if(['ArrowUp','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault(); });
window.addEventListener('keyup',e=>{ keys[e.key]=false; });
document.querySelectorAll('[data-key]').forEach(btn=>{
  const key=btn.dataset.key;
  btn.addEventListener('pointerdown',()=>keys[key]=true);
  btn.addEventListener('pointerup',()=>keys[key]=false);
  btn.addEventListener('pointerleave',()=>keys[key]=false);
});

function draw(){
  ctx.fillStyle=world.sky; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#ffe67a'; ctx.beginPath(); ctx.arc(840,70,38,0,Math.PI*2); ctx.fill();
  ctx.font='56px serif'; ctx.fillText(world.deco,80,330); ctx.fillText(world.deco,650,330);
  ctx.fillStyle=world.ground; ctx.fillRect(0,450,canvas.width,90);
  ctx.fillStyle=world.dirt; for(let x=0;x<canvas.width;x+=48)ctx.fillRect(x,492,32,48);

  collectibles.forEach(c=>{ if(!c.got){ ctx.font='28px serif'; ctx.fillText(c.icon,c.x,c.y+24); ctx.strokeStyle='#fff'; ctx.globalAlpha=.5; ctx.strokeRect(c.x-5,c.y-5,32,32); ctx.globalAlpha=1; } });
  creatures.forEach(c=>{ ctx.font='38px serif'; ctx.fillText(worldSelect.value==='underwater'?'🦀':'🤖',c.x,c.y+34); });

  ctx.save(); ctx.translate(player.x+player.w/2,player.y); ctx.scale(player.facing,1); ctx.translate(-(player.x+player.w/2),-player.y);
  ctx.fillStyle='#ffbd36'; ctx.fillRect(player.x+4,player.y+10,26,32); ctx.fillStyle='#d98a35'; ctx.beginPath(); ctx.arc(player.x+17,player.y+9,13,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#26396d'; ctx.fillRect(player.x+5,player.y+42,8,4); ctx.fillRect(player.x+21,player.y+42,8,4); ctx.fillStyle='white'; ctx.fillRect(player.x+12,player.y+7,4,4); ctx.restore();

  ctx.fillStyle='#1b2a56'; ctx.fillRect(25,20,170,18); ctx.fillStyle='#ffd84d'; ctx.fillRect(25,20,170*power/100,18);
  ctx.fillStyle='white'; ctx.font='14px system-ui'; ctx.fillText('PODER',25,58);
  if(gameWon){ ctx.fillStyle='rgba(10,20,50,.8)'; ctx.fillRect(280,190,400,150); ctx.textAlign='center'; ctx.fillStyle='white'; ctx.font='bold 34px system-ui'; ctx.fillText('Mundo concluído!',480,245); ctx.font='20px system-ui'; ctx.fillText('Encontraste todos os tesouros!',480,290); ctx.textAlign='start'; }
}

function loop(){ update(); draw(); requestAnimationFrame(loop); }
resetWorld(); loop();
