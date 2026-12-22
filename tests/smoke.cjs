const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const no=()=>{};let storage=new Map(),elements=new Map(),raf;
const gl=new Proxy({}, {get:(o,k)=>['getShaderParameter','getProgramParameter'].includes(k)?()=>true:k==='getAttribLocation'?()=>0:k==='getUniformLocation'?()=>({}):k==='createBuffer'||k==='createShader'||k==='createProgram'||k==='createTexture'?()=>({}):no});
const ctx2d={fillRect:no,drawImage:no};
class El {constructor(){this.style={};this.classList={toggle:no};this.hidden=false;this.firstElementChild={style:{}};this.value='';}
getContext(t){return t==='webgl'?gl:ctx2d}getBoundingClientRect(){return {left:0,top:0,width:116,height:116}}
append(){}replaceChildren(){}addEventListener(){}querySelector(){return new El()}cloneNode(){return new El()}toDataURL(){return ''}}
const document={getElementById(id){if(!elements.has(id))elements.set(id,new El());return elements.get(id)},createElement:()=>new El(),createTextNode:t=>t,body:new El(),addEventListener:no,exitPointerLock:no};
document.getElementById('seed').value='38429';document.getElementById('mode').value='survival';
const sandbox={document,window:{},navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),innerWidth:960,innerHeight:540,devicePixelRatio:1,addEventListener:no,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},requestAnimationFrame:f=>{raf=f},setTimeout:no,console,Math,Float32Array,Uint8Array};
vm.createContext(sandbox);vm.runInContext(source,sandbox,{filename:'game.js'});const run=s=>vm.runInContext(s,sandbox),state=()=>sandbox.window.Stonewake.state();
run('startNew()');assert.equal(state().seed,38429);assert.equal(state().position.hp,20);assert.equal(run('collides(p.x,p.y,p.z)'),false);assert.equal(run('get(10,0,10)'),19);
let sum=run('dataChunk(4,4).reduce((s,b)=>s+b,0)');assert.ok(sum>1000);run('generate()');assert.equal(run('dataChunk(4,4).reduce((s,b)=>s+b,0)'),sum);assert.ok(run('get(-1200,0,34000)')===19);assert.ok(run('dataChunk(-10,31).some(b=>b===3||b===17)'));
run('add(6,2);use(6);add(10,4)');assert.equal(state().inventory[6],1);assert.equal(state().inventory[10],4);
run('change(64,85,64,10);change(-17,85,16,11)');assert.equal(run('get(64,85,64)'),10);run('dataChunks.clear()');assert.equal(run('get(-17,85,16)'),11);run('saveWorld(false);loadWorld()');assert.equal(run('get(64,85,64)'),10);assert.equal(run('get(-17,85,16)'),11);assert.equal(state().inventory[10],4);
run('chunk(4,4)');assert.ok(state().chunks>0);assert.ok(run('chunks.get("4,4").op.n')>0);raf(16);assert.ok(state().playing);assert.ok(state().chunks>1);
run('pause()');assert.equal(state().playing,false);run('openGame();bag()');assert.equal(state().playing,false);run('openGame()');assert.equal(state().playing,true);
run('benchAccess=false;craftGrid=[6,0,0,0,0,0,0,0,0]');assert.equal(run('matchedRecipe()[0]'),10);assert.equal(run('craftNow()'),true);assert.equal(state().inventory[6],0);assert.equal(state().inventory[10],8);
run('craftGrid=[3,3,3,0,31,0,0,31,0];add(3,3);add(31,2)');assert.equal(run('matchedRecipe()'),undefined);run('benchAccess=true');assert.equal(run('matchedRecipe()[0]'),32);assert.equal(run('craftNow()'),true);assert.equal(state().inventory[32],1);
run('change(70,80,70,35);change(70,81,70,26);crops[idx(70,81,70)]=.01;simulation(.05)');assert.equal(run('get(70,81,70)'),27);
run('kilns["1,2,3"]={remaining:.01,output:24,count:0};simulation(.05)');assert.equal(run('kilns["1,2,3"].count'),1);
run('change(75,80,75,51);change(76,80,75,50);change(77,80,75,52);toggleCircuit(75,80,75,true)');assert.equal(run('get(77,80,75)'),53);run('toggleCircuit(75,80,75,false)');assert.equal(run('get(77,80,75)'),52);
run('add(42);add(44);armorEquipped=true;shieldRaised=true;p.hp=20;hurt(4)');assert.ok(state().position.hp>18&&state().position.hp<20);
run('add(48);add(49,2);fireArrow()');assert.equal(run('projectiles.length'),1);assert.equal(state().inventory[49],1);
assert.equal(run('validatePack({name:"Custom",recipes:[[13,2,[[8,8]]]]}).recipes.length'),1);
assert.throws(()=>run('validatePack({name:"Bad",recipes:[[999,2,[[8]]]]})'));
assert.ok(run('Array.from({length:10},(_,a)=>dataChunk(a,a)).some(chunk=>chunk.includes(45))'),'seed should generate supply structures');
console.log('PASS: seed, terrain, spawn collision, inventory, edits, persistence, chunk meshing, render loop and menus (mock WebGL/DOM).');
