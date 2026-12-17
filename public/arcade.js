
"use strict";

const byId = id => document.getElementById(id);
const roofAsset = "/roof.webp";
document.documentElement.style.setProperty("--roof", "url(" + roofAsset + ")");
const readLocal = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem("theusual-" + key)) ?? fallback; }
  catch { return fallback; }
};
const writeLocal = (key, value) => {
  try { localStorage.setItem("theusual-" + key, JSON.stringify(value)); return true; }
  catch { return false; }
};
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

let toastTimer;
function toast(message) {
  byId("toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { byId("toast").textContent = ""; }, 2900);
}

let playerBadge;
const identities = {
  You: ["", "M"],
  Zain: ["avatar-z", ""],
  Sana: ["avatar-s", ""],
  Daniyal: ["avatar-d", ""]
};
const defaultPhoto = () => ({src: roofAsset, mode: "fill", zoom: 1, rotation: 0, x: 0, y: 0});
let wallPhoto = readLocal("photo", null) || defaultPhoto();
let draft = {...wallPhoto};
let photoImage;
let photoLoad = 0;
let pendingUpload = false;
const photoDialog = byId("photo-dialog");
const preview = byId("photo-preview");
const previewCtx = preview.getContext("2d");

function imageFrom(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unsupported image"));
    img.src = src;
  });
}
function paintPhoto(ctx, img, settings, width, height) {
  ctx.fillStyle = "#121718";
  ctx.fillRect(0, 0, width, height);
  if (!img) return;
  const turned = settings.rotation % 180 !== 0;
  const w = turned ? img.height : img.width;
  const h = turned ? img.width : img.height;
  const ratios = [width / w, height / h];
  const scale = (settings.mode === "fit" ? Math.min(...ratios) : Math.max(...ratios)) * settings.zoom;
  ctx.save();
  ctx.translate(width * (0.5 + settings.x), height * (0.5 + settings.y));
  ctx.rotate(settings.rotation * Math.PI / 180);
  ctx.drawImage(img, -img.width * scale / 2, -img.height * scale / 2, img.width * scale, img.height * scale);
  ctx.restore();
}
function paintPreview() {
  paintPhoto(previewCtx, photoImage, draft, preview.width, preview.height);
  byId("fit").setAttribute("aria-pressed", String(draft.mode === "fit"));
  byId("fill").setAttribute("aria-pressed", String(draft.mode === "fill"));
  byId("zoom").value = draft.zoom;
}
async function loadDraft(settings) {
  const id = ++photoLoad;
  const image = await imageFrom(settings.src);
  if (id !== photoLoad) return;
  draft = settings;
  photoImage = image;
  paintPreview();
}
async function updateWall() {
  const settings = wallPhoto;
  try {
    const img = await imageFrom(settings.src);
    if (settings !== wallPhoto) return;
    const frame = document.createElement("canvas");
    frame.width = 224;
    frame.height = 200;
    paintPhoto(frame.getContext("2d"), img, settings, frame.width, frame.height);
    byId("wall-photo").src = frame.toDataURL("image/jpeg", .86);
  } catch {
    byId("wall-photo").src = roofAsset;
  }
}
updateWall();
function openWall() {
  photoDialog.showModal();
  byId("photo-status").textContent = "Drag inside the frame to reposition the photo.";
  byId("hang").disabled = true;
  photoImage = null;
  paintPreview();
  loadDraft({...wallPhoto}).then(() => {
    if (!pendingUpload && photoDialog.open) byId("hang").disabled = false;
  }).catch(() => { byId("photo-status").textContent = "Try a different photo."; });
}
byId("open-wall").onclick = openWall;
byId("wall-hotspot").onclick = openWall;
byId("choose-photo").onclick = () => byId("photo-file").click();
byId("photo-file").onchange = async event => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if(file.size>12*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)){
    const status=event.target.id==="photo-file"?"photo-status":"player-tip";
    byId(status).textContent="Choose a PNG, JPEG or WebP smaller than 12 MB.";
    return;
  }
  const assetURL = URL.createObjectURL(file);
  pendingUpload = true;
  byId("hang").disabled = true;
  byId("choose-photo").disabled = true;
  byId("photo-status").textContent = "Preparing your photo…";
  try {
    const img = await imageFrom(assetURL);
    if (!photoDialog.open) return;
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 1000 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#121718";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    await loadDraft({...defaultPhoto(), src:canvas.toDataURL("image/jpeg", .78)});
    byId("photo-status").textContent = "Photo ready. Adjust the crop, then hang it on the roof.";
  } catch {
    byId("photo-status").textContent = "Couldn’t open this image. Try a JPEG, PNG, or WebP.";
  } finally {
    URL.revokeObjectURL(assetURL);
    pendingUpload = false;
    byId("choose-photo").disabled = false;
    byId("hang").disabled = !photoImage;
  }
};
byId("fit").onclick = () => { draft.mode = "fit"; paintPreview(); };
byId("fill").onclick = () => { draft.mode = "fill"; paintPreview(); };
byId("rotate").onclick = () => { draft.rotation = (draft.rotation + 90) % 360; paintPreview(); };
byId("zoom").oninput = event => { draft.zoom = Number(event.target.value); paintPreview(); };
byId("reset-photo").onclick = () => {
  byId("hang").disabled = true;
  loadDraft(defaultPhoto()).then(() => { if (!pendingUpload) byId("hang").disabled = false; });
};
let dragPhoto;
preview.addEventListener("pointerdown", event => {
  if (!photoImage) return;
  preview.setPointerCapture(event.pointerId);
  dragPhoto = {id:event.pointerId, x:event.clientX, y:event.clientY, oldX:draft.x, oldY:draft.y};
});
preview.addEventListener("pointermove", event => {
  if (!dragPhoto || dragPhoto.id !== event.pointerId) return;
  draft.x = clamp(dragPhoto.oldX + (event.clientX - dragPhoto.x) / preview.clientWidth, -.65, .65);
  draft.y = clamp(dragPhoto.oldY + (event.clientY - dragPhoto.y) / preview.clientHeight, -.65, .65);
  paintPreview();
});
for (const type of ["pointerup", "pointercancel"]) preview.addEventListener(type, () => { dragPhoto = null; });
byId("hang").onclick = () => {
  if (!photoImage || pendingUpload) return;
  wallPhoto = {...draft};
  const kept = writeLocal("photo", wallPhoto);
  updateWall();
  photoDialog.close();
  toast(kept ? "Photo hung. Try Photo Challenger or Edge Shot." : "Photo hung for this visit.");
};

const gameDialog = byId("game-dialog");
const board = byId("board");
const ctx = board.getContext("2d");
const launch = {x:310, y:341};
const defaultTarget = {x:310, y:105};
const startPosition = () => ({x:launch.x, y:launch.y, vx:0, vy:0});
let gamePhoto = wallPhoto;
let gameImage;
let roundId = 0;
let gold = {...defaultTarget};
let puck = startPosition();
let score = 0;
let shots = 0;
let rolling = false;
let aiming;
let placing = false;
let raf = 0;
let trail = [];
let challenge = readLocal("challenge", null);
if (challenge) byId("saved-label").textContent = "Play your saved setup";

let edgeSeat=0,edgeScores=[0],edgeCourse=[],edgeDefaults=[0,49];
byId("edge-count").onchange=()=>newRound();
byId("games-jump").onclick=()=>byId("games").scrollIntoView({block:"start"});
function gameText(text) {
  edgeScores[edgeSeat]=score;
  byId("edge-line").textContent=edgeScores.length>1?edgeScores.map((p,i)=>(i===edgeSeat?"› ":"")+"Seat "+(i+1)+" · "+p).join("   /   "):"";
  byId("game-status").textContent = text;
  byId("score").textContent = score;
  byId("shots").textContent = 3 - shots;
  byId("fire").disabled = rolling || shots >= 3 || placing;
  byId("place").disabled = rolling || (edgeScores.length>1 && (shots>0 || edgeSeat>0));
  byId("save-shot").disabled = rolling;
  byId("place").setAttribute("aria-pressed", String(placing));
}
function targetList() {
  return [{...gold, radius:28, points:100, color:"#f0bf84"},
    {x:165, y:163, radius:27, points:50, color:"#b4c3aa"},
    {x:457, y:163, radius:27, points:50, color:"#b4c3aa"}];
}
function circle(x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}
function boardRender() {
  paintPhoto(ctx, gameImage, gamePhoto, board.width, board.height);
  ctx.fillStyle = "rgba(9,14,16,.48)";
  ctx.fillRect(0, 0, board.width, board.height);
  ctx.strokeStyle = "#d1a575a0";
  ctx.strokeRect(20, 20, 580, 370);
  ctx.beginPath();
  ctx.moveTo(20, 313);
  ctx.lineTo(600, 313);
  ctx.stroke();
  for (const target of targetList()) {
    circle(target.x,target.y,target.radius);
    ctx.fillStyle = "#101415b0";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = target.color;
    ctx.stroke();
    ctx.fillStyle = target.color;
    ctx.font = "600 16px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(target.points), target.x, target.y);
  }
  for (let i = 0; i < trail.length; i++) {
    const point = trail[i];
    circle(point.x, point.y, 2.8);
    ctx.fillStyle = "rgba(239,195,144," + (.06 + i / 15 * .28) + ")";
    ctx.fill();
  }
  if (!rolling && shots < 3 && !placing) {
    const angle = Number(byId("angle").value) * Math.PI / 180;
    const length = 22 + Number(byId("power").value) * .87;
    ctx.beginPath();
    ctx.setLineDash([5,5]);
    ctx.moveTo(launch.x, launch.y);
    ctx.lineTo(launch.x + Math.sin(angle)*length, launch.y - Math.cos(angle)*length);
    ctx.strokeStyle = "#fff2d7d0";
    ctx.stroke();
    ctx.setLineDash([]);
  }
  circle(puck.x, puck.y, 12);
  ctx.fillStyle = "#171d20";
  ctx.fill();
  ctx.strokeStyle = "#f6d8ab";
  ctx.lineWidth = 3;
  ctx.stroke();
  circle(puck.x, puck.y, 4);
  ctx.fillStyle = "#f6d8ab";
  ctx.fill();
  ctx.lineWidth = 1;
}
function newRound(message = "You have three shots. Gold is worth 100.") {
  edgeSeat=0;
  edgeScores=Array(Number(byId("edge-count").value)).fill(0);
  edgeCourse=[{...gold},{x:228,y:85},{x:404,y:220}];
  edgeDefaults=[byId("angle").value,byId("power").value];
  if(edgeScores.length>1)message="Seat 1 starts. Gold moves after each shot. Everyone gets the same course.";
  cancelAnimationFrame(raf);
  rolling = false;
  placing = false;
  aiming = null;
  puck = startPosition();
  trail = [];
  score = 0;
  shots = 0;
  gameText(message);
  boardRender();
}
async function openGame(useSaved) {
  const id = ++roundId;
  const saved = useSaved ? challenge : null;
  gamePhoto = saved?.photo || wallPhoto;
  gameImage = null;
  gold = {...(saved?.target || defaultTarget)};
  byId("angle").value = saved?.angle ?? 0;
  byId("power").value = saved?.power ?? 49;
  gameDialog.showModal();
  newRound(useSaved ? "Match the saved setup. You have three shots." : undefined);
  try {
    const img = await imageFrom(gamePhoto.src);
    if (roundId === id && gameDialog.open) {gameImage = img; boardRender();}
  } catch { /* The game remains playable with its solid surface. */ }
}
function finishShot(hit) {
  rolling = false;
  shots++;
  const points = hit?.points || 0;
  score += points;
  const result = points ? "+" + points + ". Target hit." : "Off target.";
  edgeScores[edgeSeat]=score;
  if (edgeScores.length>1) {
    if(shots===3 && edgeSeat===edgeScores.length-1) {
      const best=Math.max(...edgeScores);
      const leading=edgeScores.flatMap((p,i)=>p===best?["Seat "+(i+1)]:[]);
      gameText(leading.join(" & ")+(leading.length===1?" wins":" tie")+" with "+best+" points.");
      boardRender();return;
    }
    let pass=false;
    if(shots===3){
      edgeSeat++;shots=score=0;pass=true;
      byId("angle").value=edgeDefaults[0];byId("power").value=edgeDefaults[1];
    }
    gold={...edgeCourse[shots]};puck=startPosition();trail=[];
    gameText(result+(pass?" Pass to seat "+(edgeSeat+1)+".":" Gold has moved."));
    boardRender();return;
  }
  if (shots < 3) puck = startPosition();
  gameText(shots === 3 ? result + " Round finished with " + score + " points." : result + " Ready for the next shot.");
  boardRender();
}
function fireDisc() {
  if (rolling || shots >= 3 || placing) return;
  rolling = true;
  trail = [];
  puck = startPosition();
  const angle = Number(byId("angle").value) * Math.PI / 180;
  const speed = 3.8 + Number(byId("power").value) * .105;
  puck.vx = Math.sin(angle) * speed;
  puck.vy = -Math.cos(angle) * speed;
  gameText("Disc in motion…");
  let previous = 0;
  function step(stamp) {
    const delta = previous ? Math.min(2.4, (stamp - previous) / 16.667) : 1;
    previous = stamp;
    puck.x += puck.vx * delta;
    puck.y += puck.vy * delta;
    if (puck.x < 33 || puck.x > 587) {
      puck.x = clamp(puck.x, 33, 587);
      puck.vx *= -.78;
    }
    const drag = Math.pow(.963, delta);
    puck.vx *= drag;
    puck.vy *= drag;
    trail.push({x:puck.x, y:puck.y});
    if (trail.length > 13) trail.shift();
    if (puck.y < 17 || puck.y > 393) { finishShot(null); return; }
    if (Math.hypot(puck.vx, puck.vy) < .1) {
      finishShot(targetList().find(t => Math.hypot(puck.x - t.x, puck.y - t.y) <= t.radius));
      return;
    }
    boardRender();
    raf = requestAnimationFrame(step);
  }
  raf = requestAnimationFrame(step);
}
function boardPoint(event) {
  const b = board.getBoundingClientRect();
  return {x:(event.clientX - b.left) * board.width / b.width, y:(event.clientY - b.top) * board.height / b.height};
}
board.addEventListener("pointerdown", event => {
  if (rolling) return;
  const p = boardPoint(event);
  if (placing) {
    gold = {x:clamp(p.x,47,573), y:clamp(p.y,54,278)};
    placing = false;
    edgeCourse[0]={...gold};
    gameText("Gold target moved.");
    boardRender();
    return;
  }
  if (shots >= 3 || Math.hypot(p.x - launch.x, p.y - launch.y) > 68) return;
  aiming = {id:event.pointerId, ...p, length:0};
  board.setPointerCapture(event.pointerId);
});
board.addEventListener("pointermove", event => {
  if (!aiming || aiming.id !== event.pointerId) return;
  const p = boardPoint(event);
  const dx = aiming.x - p.x;
  const dy = p.y - aiming.y;
  aiming.length = Math.hypot(dx,dy);
  byId("angle").value = Math.round(clamp(Math.atan2(dx, Math.max(1,dy)) * 180 / Math.PI, -56, 56));
  byId("power").value = Math.round(clamp(aiming.length * 1.4, 8, 95));
  boardRender();
});
board.addEventListener("pointerup", event => {
  if (aiming?.id !== event.pointerId) return;
  const shouldFire = aiming.length >= 7;
  aiming = null;
  if (shouldFire) fireDisc();
});
board.addEventListener("pointercancel", () => { aiming = null; });
for (const id of ["angle","power"]) byId(id).oninput = boardRender;
byId("fire").onclick = fireDisc;
byId("place").onclick = () => {
  if (rolling) return;
  placing = !placing;
  gameText(placing ? "Tap a detail on the photo to put the gold target there." : "Target unchanged.");
  boardRender();
};
byId("restart").onclick = () => {gold={...edgeCourse[0]};newRound();};
byId("practice").onclick = () => openGame(false);
byId("saved").onclick = () => openGame(true);
byId("save-shot").onclick = () => {
  if (rolling) return;
  challenge = {photo:{...gamePhoto}, target:{...(edgeScores.length>1?edgeCourse[0]:gold)}, angle:Number(byId("angle").value), power:Number(byId("power").value)};
  const kept = writeLocal("challenge",challenge);
  byId("saved-label").textContent = "Play your saved setup";
  gameText(kept ? "Setup saved to the rooftop." : "Setup saved for this visit.");
};
gameDialog.addEventListener("close", () => {
  cancelAnimationFrame(raf);
  rolling = false;
  aiming = null;
});
// Character portraits are drawn at native pixel-art resolution and scaled by CSS.
const jackets = {
  olive: ["#333e2b","#64724e","#8d9a6d"],
  slate: ["#1c3047","#425d77","#7894ad"],
  brick: ["#5a2920","#984f39","#c97d53"],
  sand: ["#6a4c30","#aa875e","#d7b481"]
};
const faceInset = [7,5,3,2,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,2,2,3,4,5,6,8,9];
function portraitPalette(face) {
  if (!face) return {
    base:"#c58960",shade:"#a06645",deep:"#824e37",accent:"#d59a6b",
    hair:"#251f20",sheen:"#514037",lip:"#925038"
  };
  function zone(x1,x2,y1,y2,quantile) {
    const points=[];
    for(let y=y1;y<=y2;y++) {
      for(let x=x1;x<=x2;x++) {
        const start=(y*24+x)*6;
        const value=parseInt(face.slice(start,start+6),16);
        if (value===0) continue;
        const rgb=[value>>16,(value>>8)&255,value&255];
        points.push({rgb,light:rgb[0]*.3+rgb[1]*.58+rgb[2]*.12});
      }
    }
    if(!points.length) return [64,56,48];
    points.sort((a,b)=>a.light-b.light);
    return points[Math.floor(points.length*quantile)].rgb;
  }
  function tint(rgb,gain,lift) {
    return "#"+rgb.map((value,i)=>clamp(Math.round(value*gain+lift[i]),0,255).toString(16).padStart(2,"0")).join("");
  }
  const skin=zone(5,18,9,20,.68);
  const top=zone(5,18,2,7,.2);
  return {
    base:tint(skin,.87,[31,18,12]),
    shade:tint(skin,.72,[22,9,8]),
    deep:tint(skin,.57,[16,6,6]),
    accent:tint(skin,.96,[38,25,17]),
    hair:tint(top,.66,[17,14,16]),
    sheen:tint(top,.77,[43,35,31]),
    lip:tint(skin,.61,[34,5,8])
  };
}
function drawPlayer(canvas, style) {
  const tone = portraitPalette(style.face);
  const mosaic = style.look === "pixels" && style.face;
  const ctx = canvas.getContext("2d");
  const [dark, mid, lit] = jackets[style.coat] || jackets.olive;
  const box = (x,y,w,h,color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  };
  const shape = (rows, color) => {
    for (const [x,y,w,h] of rows) box(x,y,w,h,color);
  };
  box(0,0,48,48,"#1e2934");
  box(0,16,48,12,"#36414a");
  box(0,27,48,21,"#142026");
  for(let x=0;x<48;x+=5) {
    const top=19+(x*7)%10;
    box(x,top,5,32-top,"#22282b");
    box(x+1,top+2,1,1,"#ce9661");
    box(x+3,top+4,1,1,"#896449");
  }
  shape([[5,10,3,3],[39,8,2,2],[43,11,1,1],[10,7,1,1]],"#ebbd83");
  box(17,27,14,11,tone.deep);
  box(19,30,11,9,tone.shade);
  shape([[11,34,26,14],[7,36,35,12],[4,38,40,10],[2,41,44,7]], dark);
  shape([[12,35,7,13],[7,37,9,11],[4,40,7,8],[30,35,7,13],[34,37,6,11],[39,39,3,9]],mid);
  shape([[16,32,3,5],[11,34,6,2],[7,36,6,2],[4,38,4,2],[31,33,4,2],[36,36,4,2]],lit);
  shape([[18,36,12,12],[16,35,4,3],[28,35,4,3]],"#dcd1b9");
  shape([[17,36,2,12],[29,36,2,12],[20,38,8,1]],"#9a8c78");
  shape([[13,37,3,3],[15,40,2,5],[32,38,3,5],[34,43,1,5]],dark);
  box(11,16,3,6,tone.shade);
  box(34,16,3,6,tone.shade);
  if (mosaic && style.face.length === 24*28*6) {
    for (let y=0; y<28; y++) {
      for(let x=faceInset[y];x<24-faceInset[y];x++) {
        const start = (24*y+x)*6;
        box(12+x,4+y,1,1,"#"+style.face.slice(start,start+6));
      }
    }
  } else {
    for (let y=0; y<28; y++) {
      const left = faceInset[y];
      box(12+left,4+y,24-left*2,1,tone.shade);
      if (left<8) box(13+left,4+y,19-left*2,1,tone.base);
    }
    shape([[15,13,6,8],[17,20,5,2],[21,10,6,4],[26,18,3,3]],tone.accent);
    if (style.cut==="buzz") {
      shape([[13,9,22,3],[15,7,18,2],[17,5,14,2],[12,11,2,4],[34,11,2,4]],tone.hair);
    } else {
      shape([[12,10,3,8],[13,7,4,8],[15,5,18,6],[17,4,13,3],[20,2,8,2],[31,7,4,10],[33,10,3,8],[15,10,6,2],[28,11,5,2]],tone.hair);
    shape([[17,5,7,1],[16,6,3,1],[24,4,3,1],[29,7,3,1]],tone.sheen);
    }
    if(style.cut==="long") {
      shape([[11,9,4,23],[9,17,3,16],[10,30,6,6],[33,9,4,24],[36,16,3,18],[33,30,5,7],[15,10,2,4]],tone.hair);
      shape([[11,17,1,14],[36,15,1,16],[13,12,1,8]],tone.sheen);
    }
    shape([[15,15,6,1],[18,14,3,1],[26,14,4,1],[29,15,3,1]],tone.hair);
    shape([[16,17,5,2],[26,17,5,2]],"#e4c6a3");
    shape([[18,17,2,2],[27,17,2,2]],"#1e1d1e");
    shape([[23,18,1,4],[22,21,3,1],[16,20,4,1],[28,20,3,1]],tone.shade);
    if(style.cut==="beard") shape([[14,21,2,3],[16,23,2,3],[18,25,2,3],[20,26,9,4],[29,24,2,4],[31,22,2,4],[33,18,2,5],[22,30,5,2]],tone.hair);
    if(style.cut==="beard") shape([[20,23,8,1],[19,24,2,1],[27,24,2,1]],tone.hair);
    box(21,25,6,1,tone.lip);
    if (style.cut!=="beard") {box(20,24,1,1,tone.deep);box(27,24,1,1,tone.deep);}
  }
  if(style.hat==="cap") {
    shape([[12,8,24,4],[14,6,20,4],[18,4,12,2],[9,11,25,2]],"#131719");
    shape([[14,7,5,1],[18,5,8,1],[11,11,13,1]],"#485157");
    box(23,7,2,3,"#e9c282");
  } else if(style.hat==="beanie") {
    shape([[12,7,24,6],[14,5,20,4],[17,3,14,3],[20,2,8,2],[11,11,26,3]],dark);
    box(12,11,24,2,mid);
    for (let x=15;x<35;x+=3) box(x,7,1,4,mid);
    box(29,11,3,2,"#d5b787");
  }
  if(style.specs) {
    for (const x of [14,25]) {
      shape([[x,15,9,1],[x,16,1,4],[x+8,16,1,4],[x+1,20,7,1]],"#151b1b");
      box(x+1,16,2,1,"#aeaba0");
    }
    shape([[22,16,4,1],[12,15,3,1],[34,15,2,1]],"#151b1b");
  }
}

const studio = byId("studio");
const pixelPlayer = byId("pixel-player");
const defaultPlayer = {look:"blocks",cut:"beard",coat:"olive",hat:"none",specs:false,face:null};
let player = readLocal("player-v1",null) || {...defaultPlayer};

let draftPlayer;
let selfieImage;
let selfieOffset;
let photoRequest = 0;
let movingFace = null;
function showBadge() {
  const artwork = document.createElement("canvas");
  artwork.width = artwork.height = 48;
  drawPlayer(artwork,player);
  playerBadge = artwork.toDataURL("image/png");
  for (const img of document.querySelectorAll("img.player-portrait")) img.src = playerBadge;
}
function stylePreview() {
  draftPlayer.look = byId("portrait-style").value;
  draftPlayer.cut = byId("cut").value;
  byId("cut-label").hidden = draftPlayer.look === "pixels" && Boolean(draftPlayer.face);
  byId("face-zoom").disabled = !selfieImage || draftPlayer.look === "blocks";
  draftPlayer.coat = byId("coat").value;
  draftPlayer.hat = byId("hat").value;
  draftPlayer.specs = byId("specs").checked;
  drawPlayer(pixelPlayer,draftPlayer);
}
function initStudio() {
  draftPlayer = {...player};
  byId("portrait-style").value = player.look || "blocks";
  byId("cut").value = player.cut || "beard";
  byId("coat").value = player.coat;
  byId("hat").value = player.hat;
  byId("specs").checked = player.specs;
  byId("face-zoom").disabled = true;
  byId("face-zoom").value = 1.25;
  byId("apply-player").disabled = false;
  byId("player-tip").textContent = player.face
    ? "Choose the selfie again to change the crop."
    : "Use a front-facing selfie or personalize the preset.";
  stylePreview();
  studio.showModal();
}
const sample = document.createElement("canvas");
sample.width = 24;
sample.height = 28;
function updateSelfie() {
  if (!selfieImage) return;
  const ctx = sample.getContext("2d",{willReadFrequently:true});
  const zoom = Number(byId("face-zoom").value);
  const scale = Math.max(24/selfieImage.width,28/selfieImage.height)*zoom;
  const w = selfieImage.width*scale;
  const h = selfieImage.height*scale;
  const offsetX = clamp(selfieOffset.x,(24-w)/2,(w-24)/2);
  const offsetY = clamp(selfieOffset.y,(28-h)/2,(h-28)/2);
  selfieOffset = {x:offsetX,y:offsetY};
  ctx.fillStyle = "#302922";
  ctx.fillRect(0,0,24,28);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(selfieImage, (24-w)/2+offsetX, (28-h)/2+offsetY,w,h);
  const pixels = ctx.getImageData(0,0,24,28).data;
  const reduce = channel => {
    const highContrast = (channel-125)*1.12+125;
    return clamp(Math.round(highContrast/16)*16,0,255).toString(16).padStart(2,"0");
  };
  let face = "";
  for(let i=0;i<24*28;i++){
    const x = i%24;
    const inset = faceInset[Math.floor(i/24)];
    if (x < inset || x >= 24-inset) {
      face += "000000";
      continue;
    }
    const index = i*4;
    face += reduce(pixels[index])+reduce(pixels[index+1])+reduce(pixels[index+2]);
  }
  draftPlayer.face = face;
  stylePreview();
}
function releaseSelfie() {
  photoRequest++;
  selfieImage = null;
  movingFace = null;
  sample.getContext("2d").clearRect(0,0,24,28);
}
byId("new-player").onclick = initStudio;

byId("pick-selfie").onclick = () => byId("player-file").click();
byId("player-file").onchange = async event => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  if(file.size>12*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)){
    const status=event.target.id==="photo-file"?"photo-status":"player-tip";
    byId(status).textContent="Choose a PNG, JPEG or WebP smaller than 12 MB.";
    return;
  }
  const ticket = ++photoRequest;
  const url = URL.createObjectURL(file);
  byId("player-tip").textContent = "Preparing portrait…";
  byId("apply-player").disabled = true;
  try {
    const img = await imageFrom(url);
    if(ticket !== photoRequest || !studio.open) return;
    selfieImage = img;
    selfieOffset = {x:0,y:0};
    byId("portrait-style").value = "pixels";
    byId("face-zoom").disabled = false;
    byId("face-zoom").value = 1.25;
    updateSelfie();
    byId("player-tip").textContent = "Drag and zoom to fit your face. Choose Block character to use the colors of this crop.";
  } catch {
    if(ticket === photoRequest) byId("player-tip").textContent = "Couldn’t open this file. Try a JPEG, PNG or WebP selfie.";
  } finally {
    URL.revokeObjectURL(url);
    if(ticket === photoRequest) byId("apply-player").disabled = false;
  }
};
for (const name of ["portrait-style","cut","coat","hat","specs"]) byId(name).onchange = stylePreview;
byId("face-zoom").oninput = updateSelfie;
pixelPlayer.addEventListener("pointerdown", event => {
  if (!selfieImage || draftPlayer.look === "blocks") return;
  pixelPlayer.setPointerCapture(event.pointerId);
  movingFace = {id:event.pointerId,left:event.clientX,top:event.clientY,offset:selfieOffset};
});
pixelPlayer.addEventListener("pointermove", event => {
  if(!movingFace || movingFace.id!==event.pointerId) return;
  selfieOffset = {
    x:movingFace.offset.x + (event.clientX-movingFace.left)*48/pixelPlayer.clientWidth,
    y:movingFace.offset.y + (event.clientY-movingFace.top)*48/pixelPlayer.clientHeight
  };
  updateSelfie();
});
for(const event of ["pointerup","pointercancel"]) pixelPlayer.addEventListener(event,()=>{ movingFace=null; });
studio.addEventListener("close",releaseSelfie);
byId("reset-player").onclick = () => {
  releaseSelfie();
  draftPlayer.face = null;
  byId("portrait-style").value = "blocks";
  byId("apply-player").disabled = false;
  byId("face-zoom").disabled = true;
  byId("player-tip").textContent = "Save the preset to replace your selfie portrait.";
  stylePreview();
};
byId("apply-player").onclick = () => {
  player = {...draftPlayer};
  const persisted = writeLocal("player-v1",player);
  showBadge();
  studio.close();
  toast(persisted ? "Your player is ready." : "Player updated for this visit.");
};
showBadge();

// Two to six seats. A local rules engine owns each hand and the current trick.
const players = ["You","Zain","Sana","Daniyal","Hamza","Iqra"];
const suits = ["♠","♥","♣","♦"];
const suitNames = ["spades","hearts","clubs","diamonds"];
const ranks = ["2","3","4","5","6","7","8","9","10","J","Q","K","A"];
const suitOf = card => Math.floor(card/13);
const rankOf = card => card%13;
const cardName = card => ranks[rankOf(card)] + " of " + suitNames[suitOf(card)];
function allowedCards(table) {
  if (table.finished || table.closing) return [];
  if (table.number===1 && !table.trick.length) return [12];
  const hand = table.hands[table.turn];
  if (!table.trick.length) return hand;
  const led = suitOf(table.trick[0].card);
  const following = hand.filter(card=>suitOf(card)===led);
  return following.length ? following : hand;
}
function nextOccupied(hands, after) {
  for(let step=1;step<=hands.length;step++) {
    const index = (after+step)%hands.length;
    if (hands[index].length) return index;
  }
  return -1;
}
function layCard(table,card) {
  if(!allowedCards(table).includes(card)) return false;
  const hand = table.hands[table.turn];
  hand.splice(hand.indexOf(card),1);
  table.trick.push({seat:table.turn,card});
  const isOffSuit = suitOf(card)!==suitOf(table.trick[0].card);
  const everyonePlayed = table.trick.length === table.hands.length-table.gone.length;
  if(everyonePlayed || (isOffSuit && table.number>1)) {
    table.closing = true;
  } else {
    table.turn = nextOccupied(table.hands,table.turn);
  }
  return true;
}
function settleTrick(table) {
  const led = suitOf(table.trick[0].card);
  const matching = table.trick.filter(play=>suitOf(play.card)===led);
  const highest = matching.reduce((a,b)=>rankOf(a.card)>rankOf(b.card) ? a : b);
  const collector = highest.seat;
  if (table.number>1 && matching.length < table.trick.length) {
    table.hands[collector].push(...table.trick.map(play=>play.card));
    table.hands[collector].sort((a,b)=>a-b);
    const subject = collector===0 && table.mode==="bots" ? "You picked up" : table.names[collector]+" picked up";
    table.last = "Thulla! "+subject+" "+table.trick.length+" cards.";
  } else {
    table.last = table.names[collector]+" had the high card "+ranks[rankOf(highest.card)]+suits[led]+". Pile cleared.";
  }
  for(const {seat} of table.trick) {
    if(table.hands[seat].length === 0) table.gone.push(seat);
  }
  table.trick = [];
  table.closing = false;
  const left = table.hands.length-table.gone.length;
  if (left<=1) {
    table.finished=true;
    table.turn=table.hands.findIndex(hand=>hand.length>0);
    return;
  }
  table.turn = table.hands[collector].length ? collector : nextOccupied(table.hands,collector);
  table.number++;
}
function pickBotCard(table) {
  const options = allowedCards(table);
  if (options.length === 1) return options[0];
  const ordered = [...options].sort((a,b)=>rankOf(a)-rankOf(b));
  if (!table.trick.length) {
    // Vary the lead so a late-game pair does not repeat the same exchange.
    return ordered[Math.floor(Math.random()*ordered.length)];
  }
  const led = suitOf(table.trick[0].card);
  if (suitOf(ordered[0])!==led) return ordered.at(-1);
  const highest = Math.max(...table.trick.map(play=>rankOf(play.card)));
  const under = ordered.filter(card=>rankOf(card)<highest);
  return under.length ? under.at(-1) : ordered[0];
}


function cardElement(card, selectable) {
  const el = document.createElement(selectable ? "button" : "span");
  const suit = suitOf(card);
  el.className = "playing-card"+(suit%2===1 ? " red" : "");
  el.textContent = ranks[rankOf(card)];
  const mark = document.createElement("span");
  mark.textContent = suits[suit];
  el.append(mark);
  el.setAttribute("aria-label",cardName(card));
  return el;
}

const cardGames = {
  thulla:{
    name:"Thulla",
    rules:"Empty your hand. The ace of spades opens and the first trick is discarded. Follow suit if you can. In later tricks an off-suit card ends the trick immediately. Whoever played the highest card of the led suit collects the pile and leads. If everyone follows, discard the pile and let the high card lead. Empty hands leave after a trick. If the leader has left, the next active seat leads. Last hand loses."
  },
  bluff:{
    name:"Bluff",
    rules:"Each player starts with seven cards. Play one card face down and claim the rank shown, starting with 2 and cycling up to ace. Only the next seat can call your bluff. On a lie you collect the pile. On a truthful claim the challenger collects it. Accepting leaves the pile in play. The challenger or accepting player acts next. Empty your hand and survive the last claim to win. After 52 claims the fewest cards win."
  },
  high:{
    name:"High Cut",
    rules:"Play one of five cards face down. After every seat commits, reveal all cards. Each highest rank earns a point, with aces high. Tied high cards each score. After five tricks the most points win."
  },
  shift:{
    name:"Night Shift",
    rules:"Shed seven cards by matching the top card’s colour or rank. Each colour has its own suit symbol. Once per deal, spend your lantern to play any card, changing the active colour and rank. If you cannot match, you may draw one and end your turn. The discard pile recycles. First empty hand wins. If everyone must pass, the fewest cards win."
  }
};
const colours=["Sky","Coral","Moss","Amber"];
const colourInk=["#15588b","#ab3939","#16694a","#875300"];
function shuffle(list) {
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function newTable(kind,n,mode) {
  const deck=shuffle(Array.from({length:52},(_,i)=>i));
  const hands=Array.from({length:n},()=>[]);
  const size=kind==="thulla" ? 52 : n*(kind==="high"?5:7);
  for(let i=0;i<size;i++) hands[i%n].push(deck.pop());
  for(const hand of hands) hand.sort((a,b)=>a-b);
  const names=mode==="pass" ? hands.map((_,i)=>"Seat "+(i+1)) : players.slice(0,n);
  return {
    kind,mode,hands,names,deck,turn:kind==="thulla"?hands.findIndex(h=>h.includes(12)):0,
    number:1,last:kind==="thulla"?"Ace of spades opens.":"New deal.",finished:false,
    closing:false,gone:[],trick:[],claim:null,pile:kind==="shift"?[deck.pop()]:[],
    rank:0,points:hands.map(()=>0),light:hands.map(()=>true),usingLight:false,emptyTurns:0
  };
}
function legalCards(t) {
  if(t.finished || t.closing || t.claim) return [];
  if(t.kind==="thulla") return allowedCards(t);
  const hand=t.hands[t.turn];
  if(t.kind!=="shift" || t.usingLight) return hand;
  const top=t.pile.at(-1);
  return hand.filter(card=>rankOf(top)===rankOf(card) || suitOf(top)===suitOf(card));
}
function winners(t,indices){
  t.finished=true;
  t.result=indices.map(i=>t.names[i]).join(" & ")+(indices.length>1?" share the win.":indices[0]===0 && t.mode==="bots"?" win!":" wins!");
}
function nextSeat(t){
  t.turn=(t.turn+1)%t.hands.length;
  t.number++;
  t.usingLight=false;
}
function shiftDraw(t) {
  if(t.kind!=="shift" || t.finished || t.usingLight || legalCards(t).length) return;
  if(!t.deck.length && t.pile.length>1) t.deck=shuffle(t.pile.splice(0,t.pile.length-1));
  if(t.deck.length){
    t.hands[t.turn].push(t.deck.pop());
    t.last=t.names[t.turn]+" drew one.";
    t.emptyTurns=0;
  } else {
    t.last=t.names[t.turn]+" passed.";
    t.emptyTurns++;
    if(t.emptyTurns===t.hands.length){
      const least=Math.min(...t.hands.map(hand=>hand.length));
      winners(t,t.hands.flatMap((h,i)=>h.length===least?[i]:[]));
      t.last="Blocked table. Fewest cards win.";
      return;
    }
  }
  nextSeat(t);
}
function decideBluff(t,call) {
  if(!t.claim || t.finished) return;
  const {seat,rank,card}=t.claim;
  if(call) {
    const liar=rankOf(card)!==rank;
    const collect=liar?seat:t.turn;
    t.last=(liar?"Caught":"True claim")+" · "+ranks[rankOf(card)]+suits[suitOf(card)]+" shown. "+t.names[collect]+" took "+t.pile.length+".";
    t.hands[collect].push(...t.pile);
    t.pile=[];
  } else t.last=t.names[t.turn]+" accepted the claim.";
  t.claim=null;
  if(!t.hands[seat].length) winners(t,[seat]);
  else if(t.number>52){
    const fewest=Math.min(...t.hands.map(h=>h.length));
    winners(t,t.hands.flatMap((h,i)=>h.length===fewest?[i]:[]));
    t.last+=" 52 claims reached. Fewest cards win.";
  }
}
function commitCard(t,card) {
  if(!legalCards(t).includes(card)) return false;
  if(t.kind==="thulla") return layCard(t,card);
  const hand=t.hands[t.turn];
  hand.splice(hand.indexOf(card),1);
  if(t.kind==="high") {
    t.trick.push({seat:t.turn,card});
    if(t.trick.length===t.hands.length) t.closing=true;
    else t.turn=(t.turn+1)%t.hands.length;
    return true;
  }
  t.pile.push(card);
  if(t.kind==="bluff"){
    t.claim={seat:t.turn,rank:t.rank,card};
    t.rank=(t.rank+1)%13;
  } else {
    t.emptyTurns=0;
    if(t.usingLight) t.light[t.turn]=false;
    t.last=t.names[t.turn]+(t.usingLight?" used a lantern.":" played a match.");
    if(!hand.length){winners(t,[t.turn]);return true;}
  }
  nextSeat(t);
  return true;
}
function resolveTable(t) {
  if(t.kind==="thulla") {
    settleTrick(t);
    if(t.finished) t.result=t.turn===-1?"Draw. All hands clear.":t.names[t.turn]+" left holding cards. Everyone else is safe.";
    return;
  }
  const high=Math.max(...t.trick.map(p=>rankOf(p.card)));
  const leaders=t.trick.filter(p=>rankOf(p.card)===high);
  leaders.forEach(play=>t.points[play.seat]++);
  t.last=leaders.map(p=>t.names[p.seat]).join(" & ")+" scored with "+ranks[high]+".";
  t.closing=false;
  if(t.number===5){
    const max=Math.max(...t.points);
    winners(t,t.points.flatMap((p,i)=>p===max?[i]:[]));
    return;
  }
  t.trick=[];
  t.number++;
  t.turn=(t.number-1)%t.hands.length;
}
function botStep(t) {
  if(t.closing) {resolveTable(t);return;}
  const hand=t.hands[t.turn];
  if(t.claim){
    const holding=hand.filter(card=>rankOf(card)===t.claim.rank).length;
    decideBluff(t,holding===4 || Math.random()<(t.hands[t.claim.seat].length ? .40 : .72));
    return;
  }
  if(t.kind==="thulla"){commitCard(t,pickBotCard(t));return;}
  let choices=legalCards(t);
  if(t.kind==="shift" && choices.length===0) {
    if(!t.light[t.turn]){shiftDraw(t);return;}
    t.usingLight=true;
    choices=hand;
  }
  if(t.kind==="bluff") {
    const trueCard=choices.find(card=>rankOf(card)===t.rank);
    if(trueCard!==undefined){commitCard(t,trueCard);return;}
  }
  commitCard(t,choices[Math.floor(Math.random()*choices.length)]);
}
const tableSessions={};
const thullaDialog=byId("thulla");
let table;
let turnTimer;
let revealedSeat=-1;
function actionButton(label,fn,primary=false) {
  const button=document.createElement("button");
  button.className=primary?"btn btn-primary":"btn";
  button.textContent=label;
  button.onclick=fn;
  byId("card-actions").append(button);
}
function showPile(t) {
  const pile=byId("trick-pile");
  pile.replaceChildren();
  const faces=t.kind==="shift"?[{card:t.pile.at(-1),seat:null}]:t.trick;
  if(t.kind==="bluff"){
    const back=document.createElement("div");
    back.className="card-back";
    back.textContent=t.pile.length;
    pile.append(back);
  }
  for(const {seat,card} of faces) {
    const item=document.createElement("div");
    item.className="trick-play";
    const label=document.createElement("span");
    label.textContent=seat===null?colours[suitOf(card)]:t.names[seat];
    const hidden=t.kind==="high" && !t.closing && !t.finished;
    const face=hidden?document.createElement("span"):cardElement(card,false);
    if(hidden){face.className="card-back";face.textContent="✦";}
    if(t.kind==="shift") face.style.color=colourInk[suitOf(card)];
    item.append(face,label);
    pile.append(item);
  }
}
function showSeats(t) {
  const row=byId("opponents");
  row.replaceChildren();
  for(let seat=0;seat<t.names.length;seat++){
    const item=document.createElement("div");
    item.className="table-user";
    item.classList.toggle("active",t.turn===seat && !t.finished && !t.closing);
    const name=t.names[seat];
    const avatar=document.createElement(seat===0?"img":"span");
    avatar.className="avatar";
    if(seat===0){avatar.src=playerBadge;avatar.alt="";avatar.className+=" player-portrait";}
    else if(t.mode==="bots" && seat<=3) avatar.className+=" "+identities[name][0];
    else avatar.textContent=t.mode==="bots"?name[0]:String(seat+1);
    const label=document.createElement("div");
    const title=document.createElement("strong");
    title.textContent=name;
    const meta=document.createElement("small");
    const count=t.hands[seat].length;
    meta.textContent=t.kind==="high"?t.points[seat]+" pts":t.gone.includes(seat)?"Out":count+" left";
    label.append(title,meta);
    item.append(avatar,label);
    row.append(item);
  }
}
function cardInstruction(t,choices) {
  if(t.kind==="high") return "Choose one card. Highest rank scores.";
  if(t.kind==="bluff") return "Play a hidden card as a "+ranks[t.rank]+".";
  if(t.kind==="shift"){
    const top=t.pile.at(-1);
    return t.usingLight?"Lantern active. Play any card.":"Match "+colours[suitOf(top)]+" or "+ranks[rankOf(top)]+".";
  }
  if(!t.trick.length) return t.number===1?"Play the ace of spades.":"Lead any card.";
  const led=suitOf(t.trick[0].card);
  return suitOf(choices[0])===led ? "Follow "+suitNames[led]+"." : "Out of "+suitNames[led]+". Play any card.";
}
function showTable(t) {
  showSeats(t);
  showPile(t);
  const pass=t.mode==="pass";
  const concealed=pass && revealedSeat!==t.turn;
  const human=pass || t.turn===0;
  const visible=!t.finished && !t.closing && human && !concealed;
  byId("table-mode").textContent=t.hands.length+" seats · "+(pass?"Pass the phone":"You and "+(t.hands.length-1)+" computer opponent"+(t.hands.length===2?"":"s"));
  byId("trick-counter").textContent=(t.kind==="thulla"||t.kind==="high"?"Trick ":"Turn ")+t.number;
  if(t.kind==="bluff") byId("trick-counter").textContent="Claim "+Math.min(52,t.number-(t.claim || t.finished ? 1:0))+" / 52";
  byId("trick-log").textContent=t.last;
  byId("active-player").textContent=pass?(t.finished?"Final result":t.names[t.turn]):"Your hand";
  byId("my-hand-meta").querySelector("img").hidden=pass && t.turn!==0;
  byId("my-count").textContent=pass && !visible?"":t.hands[pass?t.turn:0].length+" cards";
  byId("card-actions").replaceChildren();
  byId("my-cards").replaceChildren();
  const status=byId("trick-state");
  if(t.finished){status.textContent=t.result;return;}
  if(t.closing){status.textContent="Revealing the trick…";return;}
  if(concealed){
    status.textContent="Pass to "+t.names[t.turn]+".";
    actionButton("Reveal my hand",()=>{revealedSeat=t.turn;showTable(t);},true);
    return;
  }
  const options=legalCards(t);
  if(t.claim){
    status.textContent=t.names[t.claim.seat]+" claimed a "+ranks[t.claim.rank]+".";
    if(visible) for(const call of [true,false]) actionButton(call?"Call bluff":"Accept",()=>{
      decideBluff(t,call);advanceCards();
    },call);
  } else if(visible){
    status.textContent=cardInstruction(t,options);
    if(t.kind==="shift"){
      if(t.light[t.turn]) actionButton(t.usingLight?"Keep lantern":"Use lantern",()=>{t.usingLight=!t.usingLight;showTable(t);});
      if(!options.length) actionButton(t.deck.length || t.pile.length>1?"Draw one":"Pass",()=>{shiftDraw(t);revealedSeat=-1;advanceCards();},true);
    }
  } else status.textContent=t.names[t.turn]+" is playing…";
  if(!pass && t.gone.includes(0)){
    actionButton("You’re safe · Finish round",()=>{
      clearTimeout(turnTimer);
      for(let i=0;!t.finished && i<3000;i++) botStep(t);
      advanceCards();
    });
  }
  for(const card of t.hands[pass?t.turn:0]){
    const el=cardElement(card,true);
    if(t.kind==="shift"){
      el.style.color=colourInk[suitOf(card)];
      el.style.borderColor=colourInk[suitOf(card)];
      el.className+=" colored";
      el.title=colours[suitOf(card)];
    }
    el.disabled=!visible || !options.includes(card);
    el.onclick=()=>{
      if(table===t && commitCard(t,card)){revealedSeat=-1;advanceCards();}
    };
    byId("my-cards").append(el);
  }
}
function advanceCards(){
  clearTimeout(turnTimer);
  if(!thullaDialog.open) return;
  const current=table;
  showTable(current);
  if(current.finished || (!current.closing && (current.mode==="pass" || current.turn===0))) return;
  turnTimer=setTimeout(()=>{
    if(!thullaDialog.open || current!==table) return;
    botStep(current);
    revealedSeat=-1;
    advanceCards();
  },current.closing?1400:540);
}
function startDeal(kind){
  const n=Number(byId("card-count").value);
  table=newTable(kind,n,byId("card-mode").value);
  tableSessions[kind]=table;
  revealedSeat=-1;
  advanceCards();
}
function openCards(kind){
  thullaDialog.showModal();
  byId("thulla-title").textContent=cardGames[kind].name;
  byId("card-rules").textContent=cardGames[kind].rules;
  revealedSeat=-1;
  if(!tableSessions[kind]){startDeal(kind);return;}
  table=tableSessions[kind];
  byId("card-count").value=table.names.length;
  byId("card-mode").value=table.mode;
  advanceCards();
}
for(const tile of document.querySelectorAll("[data-table]")) tile.onclick=()=>openCards(tile.dataset.table);
byId("deal").onclick=()=>startDeal(table.kind);
for(const id of ["card-count","card-mode"]) byId(id).onchange=()=>startDeal(table.kind);
thullaDialog.addEventListener("close",()=>{clearTimeout(turnTimer);revealedSeat=-1;});

function surfacePoint(canvas,event) {
  const area=canvas.getBoundingClientRect();
  return {x:(event.clientX-area.left)*canvas.width/area.width,y:(event.clientY-area.top)*canvas.height/area.height};
}
function disk(p,x,y,r,fill,edge,width=1){
  p.beginPath();
  p.arc(x,y,r,0,2*Math.PI);
  p.fillStyle=fill;
  p.fill();
  if(edge){p.lineWidth=width;p.strokeStyle=edge;p.stroke();}
}
function strokeLine(p,x,y,toX,toY,col,width=1){
  p.beginPath();p.moveTo(x,y);p.lineTo(toX,toY);
  p.strokeStyle=col;p.lineWidth=width;p.stroke();
}
const carromWindow=byId("carrom");
const wood=byId("carrom-board");
const pen=wood.getContext("2d");
const pockets=[[43,43],[497,43],[497,497],[43,497]];
const shotControls=["strike","base-x","base-angle","base-power"];
let coins,shooter,coinPlayers,coinSeat,coinScores,coinShots,shotPoints,foul,rollingCoins,coinFinished,aimCoin;
let coinFrame;
function piece(x,y,type) {
  return {x,y,vx:0,vy:0,type,r:type==="striker"?15:12.4,alive:true};
}
function freshRack() {
  cancelAnimationFrame(coinFrame);
  coinPlayers=Number(byId("carrom-count").value);
  coinSeat=0;coinShots=0;coinScores=[0,0];rollingCoins=false;coinFinished=false;aimCoin=null;
  coins=[piece(270,270,"red")];
  // A hexagonal rack of 19 coins, including the centre queen.
  for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++){
    if((!a&&!b)||Math.abs(a+b)>2) continue;
    coins.push(piece(270+26*(a+b/2),270+22.52*b,coins.length%2?"black":"white"));
  }
  byId("base-x").value=270;
  byId("base-angle").value=0;
  byId("base-power").value=73;
  resetStriker();
  paintCarrom();
  coinMessage("Set your angle or pull the gold disc toward you.");
}
function coinMessage(message) {
  const turn=coinPlayers===1?"Practice":"Seat "+(coinSeat+1)+(coinPlayers===4?" · Team "+(coinSeat%2+1):"");
  byId("coin-turn").textContent=coinFinished?"Board cleared":turn;
  byId("coin-score").textContent=coinPlayers===1?coinScores[0]+" pts · "+coinShots+" shots":(coinPlayers===4?"Teams":"Seats")+"  "+coinScores[0]+"  /  "+coinScores[1];
  byId("coin-result").textContent=message;
  for(const key of shotControls) byId(key).disabled=rollingCoins || coinFinished;
}
function resetStriker(){
  const wanted=Number(byId("base-x").value);
  for(const y of [437,410,465]){
    for(let d=0;d<=330;d+=2){
      for(const x of [wanted+d,wanted-d]){
        if(x<107 || x>433 || coins.some(c=>c.alive && Math.hypot(c.x-x,c.y-y)<28)) continue;
        shooter=piece(x,y,"striker");
        byId("base-x").value=x;
        return;
      }
    }
  }
}
function paintCarrom() {
  pen.fillStyle="#65432b";pen.fillRect(0,0,540,540);
  pen.fillStyle="#ac7a4d";pen.fillRect(9,9,522,522);
  pen.fillStyle="#3e281d";pen.fillRect(20,20,500,500);
  pen.fillStyle="#e5bc83";pen.fillRect(28,28,484,484);
  for(const [x,y] of pockets){
    disk(pen,x,y,21,"#302218","#9b6641",3);
    disk(pen,x,y,16,"#151e1c");
  }
  disk(pen,270,270,75,"#f0cf98","#603123",2);
  disk(pen,270,270,69,"#ecc38e","#b64131",1);
  disk(pen,270,270,15,"#a33729","#63372b");
  for(let i=0;i<4;i++){
    pen.save();pen.translate(270,270);pen.rotate(i*Math.PI/2);
    strokeLine(pen,-163,154,163,154,"#50291f",2);
    strokeLine(pen,-163,178,163,178,"#50291f",1.5);
    for(const x of [-163,163]) disk(pen,x,166,12,"#b44734","#583625",2);
    strokeLine(pen,-198,-198,-134,-134,"#895039",2);
    strokeLine(pen,-198,-198,-190,-176,"#895039",2);
    strokeLine(pen,-198,-198,-176,-190,"#895039",2);
    pen.restore();
  }
  if(!rollingCoins && !coinFinished){
    const a=Number(byId("base-angle").value)*Math.PI/180;
    const distance=60+Number(byId("base-power").value)*1.75;
    pen.setLineDash([7,6]);
    strokeLine(pen,shooter.x,shooter.y,shooter.x+distance*Math.sin(a),shooter.y-distance*Math.cos(a),"#265857",3);
    pen.setLineDash([]);
  }
  const paint={black:"#222827",white:"#fff1ce",red:"#bb3730",striker:"#f5b53e"};
  for(const c of [...coins,shooter]) if(c.alive){
    disk(pen,c.x+2,c.y+3,c.r,"#39271d60");
    disk(pen,c.x,c.y,c.r,paint[c.type],"#4b3428",1.75);
    disk(pen,c.x,c.y,c.r-4,"transparent",c.type==="black"?"#88918b":"#8b5b37",1);
    if(c.type==="striker") disk(pen,c.x,c.y,4,"#203c39");
  }
}
function moveCoins(pieces) {
  for(const c of pieces){
    if(!c.alive) continue;
    c.x+=c.vx;c.y+=c.vy;
    if(pockets.some(([x,y])=>Math.hypot(c.x-x,c.y-y)<20)){
      c.alive=false;
      if(c===shooter) foul=true;
      else shotPoints+=c.type==="red"?3:1;
      continue;
    }
    for(const axis of ["x","y"]) {
      if(c[axis]<28+c.r || c[axis]>512-c.r){
        c[axis]=clamp(c[axis],28+c.r,512-c.r);
        c["v"+axis]*=-.79;
      }
    }
    c.vx*=.987;c.vy*=.987;
    if(Math.hypot(c.vx,c.vy)<.055) c.vx=c.vy=0;
  }
  for(let i=0;i<pieces.length;i++) for(let j=i+1;j<pieces.length;j++){
    const a=pieces[i],b=pieces[j];
    if(!a.alive || !b.alive) continue;
    const dx=b.x-a.x,dy=b.y-a.y;
    const dist=Math.hypot(dx,dy);
    if(dist>=a.r+b.r || dist===0) continue;
    const nx=dx/dist,ny=dy/dist;
    const correction=(a.r+b.r-dist)/2;
    a.x-=nx*correction;a.y-=ny*correction;
    b.x+=nx*correction;b.y+=ny*correction;
    const impulse=((a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.95;
    if(impulse>0){a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;}
  }
}
function settleCoins(){
  rollingCoins=false;
  const side=coinSeat%2;
  coinScores[side]=Math.max(0,coinScores[side]+(foul?-1:shotPoints));
  let note=foul?"Striker foul. One point penalty.":shotPoints?"Scored "+shotPoints+". Shoot again.":"No pocket. Try a bank shot.";
  if(coins.every(c=>!c.alive)){
    coinFinished=true;
    if(coinPlayers===1) note="Cleared in "+coinShots+" shots. Start a new board to try again.";
    else note=coinScores[0]===coinScores[1]?"It’s a draw.":(coinPlayers===4?"Team ":"Seat ")+(coinScores[0]>coinScores[1]?1:2)+" wins the board.";
  } else {
    if(foul || !shotPoints) coinSeat=(coinSeat+1)%coinPlayers;
    resetStriker();
  }
  paintCarrom();
  coinMessage(note);
}
function shootCoin(){
  if(rollingCoins || coinFinished) return;
  const angle=Number(byId("base-angle").value)*Math.PI/180;
  const speed=.9+Number(byId("base-power").value)*.105;
  shooter.vx=speed*Math.sin(angle);
  shooter.vy=-speed*Math.cos(angle);
  rollingCoins=true;coinShots++;shotPoints=0;foul=false;
  coinMessage("Shot in play…");
  rollCoins();
}
function rollCoins(){
  const pieces=[...coins,shooter];
  let prev=null,lag=0;
  function tick(time){
    lag+=prev===null?1:Math.min(8,(time-prev)*.18);prev=time;
    while(lag>=1){moveCoins(pieces);lag--;}
    if(!pieces.some(c=>c.alive && (c.vx || c.vy))){settleCoins();return;}
    paintCarrom();
    coinFrame=requestAnimationFrame(tick);
  }
  coinFrame=requestAnimationFrame(tick);
}
wood.addEventListener("pointerdown",event=>{
  if(rollingCoins || coinFinished) return;
  const p=surfacePoint(wood,event);
  if(Math.hypot(p.x-shooter.x,p.y-shooter.y)>46) return;
  wood.setPointerCapture(event.pointerId);
  aimCoin={...p,id:event.pointerId,d:0};
});
wood.addEventListener("pointermove",event=>{
  if(aimCoin?.id!==event.pointerId) return;
  const p=surfacePoint(wood,event);
  const dx=aimCoin.x-p.x,dy=p.y-aimCoin.y;
  aimCoin.d=Math.hypot(dx,dy);
  byId("base-angle").value=clamp(Math.round(Math.atan2(dx,Math.max(1,dy))*180/Math.PI),-76,76);
  byId("base-power").value=clamp(Math.round(aimCoin.d*1.23),1,100);
  paintCarrom();
});
wood.addEventListener("pointerup",e=>{
  if(aimCoin?.id!==e.pointerId) return;
  if(aimCoin.d>6) shootCoin();
  aimCoin=null;
});
wood.addEventListener("pointercancel",()=>{aimCoin=null;});
byId("carrom-open").onclick=()=>{
  carromWindow.showModal();
  if(!coins) freshRack();
  else if(rollingCoins) rollCoins();
};
carromWindow.addEventListener("close",()=>{cancelAnimationFrame(coinFrame);aimCoin=null;});
byId("carrom-count").onchange=freshRack;
byId("rack").onclick=freshRack;
byId("strike").onclick=shootCoin;
byId("base-x").oninput=()=>{resetStriker();paintCarrom();};
for(const id of ["base-angle","base-power"]) byId(id).oninput=paintCarrom;

// Arcade table tennis uses one independent touch on each side of the net.
const court=byId("court");
const tennis=byId("tennis");
const batCtx=court.getContext("2d");
let bats,ball,tally,rally,hits,tennisFrame,cpu,matchOver;
const keys=new Set();
const activeFingers=new Map();
function drawCourt(){
  batCtx.fillStyle="#113135";batCtx.fillRect(0,0,400,510);
  batCtx.fillStyle="#17505a";batCtx.fillRect(12,12,376,486);
  batCtx.strokeStyle="#d9dfcc";batCtx.lineWidth=2;batCtx.strokeRect(12,12,376,486);
  strokeLine(batCtx,200,12,200,498,"#b3d0ca7d");
  batCtx.setLineDash([6,4]);
  strokeLine(batCtx,6,255,394,255,"#d7e7df",4);
  batCtx.setLineDash([]);
  for(let i=0;i<2;i++){
    const y=i===0?464:36;
    batCtx.fillStyle="#172021";batCtx.fillRect(bats[i]-44,y+4,88,11);
    batCtx.fillStyle=i===0?"#ffc574":"#e78370";batCtx.fillRect(bats[i]-44,y,88,11);
  }
  disk(batCtx,ball.x+3,ball.y+4,7,"#15272d66");
  disk(batCtx,ball.x,ball.y,7,"#fff8dc","#f7dca6");
}
function tennisStatus(note){
  byId("tennis-score").textContent="Bottom "+tally[0]+"  ·  "+(cpu?"CPU ":"Top ")+tally[1];
  byId("rally-state").textContent=note;
  byId("serve").textContent=matchOver?"Play again":rally?"Pause":(ball.vy?"Resume":"Serve");
}
function resetTennis(){
  cancelAnimationFrame(tennisFrame);
  bats=[200,200];ball={x:200,y:395,vx:0,vy:0};
  tally=[0,0];rally=false;matchOver=false;hits=0;
  cpu=byId("rival").value==="cpu";
  keys.clear();activeFingers.clear();
  drawCourt();tennisStatus("Serve to start the rally.");
}
function tennisPoint(index){
  tally[index]++;rally=false;matchOver=tally[index]===7;
  const who=index===0?"Bottom":cpu?"Computer":"Top";
  ball={x:bats[0],y:395,vx:0,vy:0};
  tennisStatus(who+(matchOver?" wins the match.":" scores.")+" Rally of "+hits+" returns.");
  drawCourt();
}
function setBat(index,x){
  bats[index]=clamp(x,56,344);
  if(!rally && !ball.vy && index===0) ball.x=bats[0];
}
function tennisStep(dt) {
  const held=key=>keys.has(key)?1:0;
  setBat(0,bats[0]+dt*425*(held("ArrowRight")-held("ArrowLeft")));
  if(cpu) {
    const chase=ball.x+Math.cos(ball.y/95)*13;
    setBat(1,bats[1]+clamp(chase-bats[1],-dt*229,dt*229));
  } else setBat(1,bats[1]+dt*425*(held("d")-held("a")));
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.x<19 || ball.x>381){ball.x=clamp(ball.x,19,381);ball.vx=-ball.vx;}
  const bottom=ball.vy>0;
  const bat=bottom?bats[0]:bats[1];
  const edge=bottom?457:54;
  const toward=bottom?ball.y>=edge && ball.y<474:ball.y<=edge && ball.y>37;
  if(toward && Math.abs(ball.x-bat)<50){
    ball.y=edge;hits++;
    ball.vy=(bottom?-1:1)*Math.min(530,245+hits*21);
    ball.vx=clamp((ball.x-bat)*6.5+ball.vx*.18,-330,330);
  }
  if(ball.y>504 || ball.y<6) tennisPoint(ball.y>504?1:0);
}
function toggleTennis(){
  if(matchOver){resetTennis();return;}
  if(rally){
    rally=false;cancelAnimationFrame(tennisFrame);tennisStatus("Paused.");return;
  }
  if(!ball.vy){hits=0;ball.vx=Math.random()<.5?-128:128;ball.vy=-245;}
  rally=true;tennisStatus("Rally in play. Hit off-centre to change direction.");
  let last=null;
  function tick(now){
    let dt=last===null?0:Math.min(.06,(now-last)/1000);
    last=now;
    while(dt>0 && rally){const part=Math.min(.01,dt);tennisStep(part);dt-=part;}
    drawCourt();
    if(rally) tennisFrame=requestAnimationFrame(tick);
  }
  tennisFrame=requestAnimationFrame(tick);
}
court.addEventListener("pointerdown",e=>{
  const p=surfacePoint(court,e);
  const seat=p.y>255?0:1;
  if(seat===1 && cpu) return;
  activeFingers.set(e.pointerId,seat);
  court.setPointerCapture(e.pointerId);
  setBat(seat,p.x);drawCourt();
});
court.addEventListener("pointermove",e=>{
  if(!activeFingers.has(e.pointerId))return;
  setBat(activeFingers.get(e.pointerId),surfacePoint(court,e).x);
  drawCourt();
});
for(const name of ["pointerup","pointercancel"]) court.addEventListener(name,e=>activeFingers.delete(e.pointerId));
tennis.addEventListener("keydown",e=>{
  if(["ArrowLeft","ArrowRight","a","d"].includes(e.key) && e.target.tagName!=="SELECT"){
    keys.add(e.key);e.preventDefault();
  }
});
tennis.addEventListener("keyup",e=>keys.delete(e.key));
function pauseTennis(){
  keys.clear();activeFingers.clear();
  if(rally)toggleTennis();
}
tennis.addEventListener("close",pauseTennis);
window.addEventListener("blur",pauseTennis);
byId("tennis-open").onclick=()=>{tennis.showModal();if(!bats)resetTennis();};
byId("rival").onchange=resetTennis;
byId("tennis-reset").onclick=resetTennis;
byId("serve").onclick=toggleTennis;

const huntWindow=byId("hunt");
const photoField=byId("hunt-view");
const clueBrush=photoField.getContext("2d");
const clueInput=byId("hunt-clue");
const huntNext=byId("hunt-next");
let savedHunt=readLocal("photo-hunt",null);
let huntPhase="new",huntPhoto,huntBounds,huntKey,huntClue,huntGuesses=[],huntRequest=0,huntMessage="";
function pin(p,text,exact=false){
  const c=clueBrush;
  disk(c,p.x,p.y,exact?12:9,exact?"#fcca76":"#94e3da","#171c1d",3);
  const x=clamp(p.x,22,578),y=p.y>47?p.y-29:p.y+29;
  disk(c,x,y,15,exact?"#fcca76":"#94e3da","#171c1d",2);
  c.fillStyle="#142124";c.font="bold 18px sans-serif";c.textAlign="center";c.textBaseline="middle";
  if(exact){
    c.beginPath();
    for(let i=0;i<10;i++){
      const theta=i*Math.PI/5-Math.PI/2,r=i%2===0?11:5;
      const px=x+Math.cos(theta)*r,py=y+Math.sin(theta)*r;
      if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
    }
    c.closePath();c.fill();
  }else c.fillText(text,x,y);
}
function refreshHunt(){
  const c=clueBrush;
  const status=byId("hunt-status"),info=byId("hunt-info");
  c.fillStyle="#152625";c.fillRect(0,0,600,420);
  byId("hunt-edit").hidden=huntPhase!=="set";
  byId("hunt-load").disabled=!savedHunt;
  byId("hunt-delete").disabled=!savedHunt;
  huntNext.hidden=huntPhase==="guess" || huntPhase==="loading";
  huntNext.disabled=false;
  info.textContent=huntMessage;
  if(huntPhase==="loading") {status.textContent="Preparing your photo…";return;}
  if(huntPhase==="new"){status.textContent="Choose a wall photo to begin.";huntNext.hidden=true;return;}
  const seat=huntGuesses.length+2;
  if(huntPhase==="pass"){
    status.textContent="Pass the phone to Seat "+seat+". Keep your guesses private.";
    c.fillStyle="#e9c291";c.textAlign="center";c.textBaseline="middle";c.font="40px Georgia, serif";
    c.fillText("Seat "+seat,300,188);
    c.font="23px sans-serif";c.fillStyle="#d1ddd6";c.fillText(Number(byId("hunt-count").value)===2?"One guess · Get within 30 px":"One tap to guess",300,245);
    huntNext.textContent="I’m ready";
    return;
  }
  c.drawImage(huntPhoto,0,0,600,420);
  if(huntPhase==="set"){
    status.textContent="Seat 1 · Tap a small detail, then write a clue.";
    if(huntKey)pin(huntKey,"★",true);
    huntNext.textContent="Save & hide";
    huntNext.disabled=!huntKey || !clueInput.value.trim();
    info.textContent=huntKey?"Tap again to adjust your mark.":"Keep your screen hidden.";
  } else if(huntPhase==="guess"){
    status.textContent="Seat "+seat+" · "+huntClue;
    info.textContent="Tap once on the photo. Closest guess wins.";
  } else {
    const near=Math.min(...huntGuesses.map(p=>p.distance));
    const leaders=huntGuesses.filter(p=>p.distance===near);
    const soloGuess=huntGuesses.length===1;
    status.textContent=(soloGuess?(near<=30?"Found it!":"Missed it."):(leaders.map(p=>"Seat "+p.seat).join(" & ")+" closest."))+"  "+huntClue;
    for(const p of huntGuesses){
      strokeLine(c,p.x,p.y,huntKey.x,huntKey.y,"#fcedc7",2);
      pin(p,String(p.seat));
    }
    pin(huntKey,"★",true);
    info.textContent="★ Answer · Distance in px — "+huntGuesses.map(p=>"S"+p.seat+"  "+p.distance).join("  /  ");
    huntNext.textContent="New clue";
  }
}
async function prepareHunt(useSaved){
  const token=++huntRequest;
  const source=useSaved?savedHunt:null;
  const photo={...wallPhoto};
  huntPhase="loading";huntMessage="";huntGuesses=[];huntKey=null;clueInput.value="";refreshHunt();
  try{
    const img=await imageFrom(source?source.image:photo.src);
    if(token!==huntRequest)return;
    if(source){
      huntPhoto=img;huntBounds=source.bounds;huntKey=source.key;huntClue=source.clue;huntPhase="pass";
    }else{
      const snapshot=document.createElement("canvas");
      snapshot.width=600;snapshot.height=420;
      paintPhoto(snapshot.getContext("2d"),img,photo,600,420);
      huntPhoto=snapshot;
      const turned=photo.rotation%180!==0;
      const w=turned?img.height:img.width,h=turned?img.width:img.height;
      const scale=(photo.mode==="fit"?Math.min(600/w,420/h):Math.max(600/w,420/h))*photo.zoom;
      huntBounds={x:600*(.5+photo.x),y:420*(.5+photo.y),rx:w*scale/2,ry:h*scale/2};
      huntPhase="set";
    }
  }catch{if(token!==huntRequest)return;huntPhase="new";huntMessage="Photo unavailable. Try another from the wall.";}
  refreshHunt();
}
function saveMark(){
  if(!huntKey || !clueInput.value.trim())return;
  huntClue=clueInput.value.trim();
  savedHunt={key:huntKey,clue:huntClue,image:huntPhoto.toDataURL("image/jpeg",.86),bounds:huntBounds};
  huntMessage=writeLocal("photo-hunt",savedHunt)?"Saved on this device.":"Available only for this visit.";
  huntPhase="pass";refreshHunt();
}
photoField.addEventListener("pointerdown",event=>{
  if(huntPhase!=="set" && huntPhase!=="guess")return;
  const p=surfacePoint(photoField,event);
  if(Math.abs(p.x-huntBounds.x)>huntBounds.rx || Math.abs(p.y-huntBounds.y)>huntBounds.ry){
    byId("hunt-info").textContent="Tap inside the picture.";return;
  }
  if(huntPhase==="set")huntKey=p;
  else{
    huntGuesses.push({...p,seat:huntGuesses.length+2,distance:Math.round(Math.hypot(p.x-huntKey.x,p.y-huntKey.y))});
    huntPhase=huntGuesses.length+1>=Number(byId("hunt-count").value)?"result":"pass";
    huntMessage="Guess recorded.";
  }
  refreshHunt();
});
clueInput.oninput=refreshHunt;
huntNext.onclick=()=>{
  if(huntPhase==="set")saveMark();
  else if(huntPhase==="pass"){huntPhase="guess";refreshHunt();}
  else if(huntPhase==="result")prepareHunt(false);
};
byId("hunt-open").onclick=()=>{huntWindow.showModal();if(huntPhase==="new")prepareHunt(false);};
byId("hunt-load").onclick=()=>{if(savedHunt)prepareHunt(true);};
byId("hunt-new").onclick=()=>prepareHunt(false);
byId("hunt-count").onchange=()=>{
  if(huntPhase==="set" || huntPhase==="loading")return;
  if(savedHunt)prepareHunt(true);else prepareHunt(false);
};
byId("hunt-delete").onclick=()=>{
  savedHunt=null;writeLocal("photo-hunt",null);prepareHunt(false);
};
const prompts={
  truth:[
    "What was your first impression of the person on your left? What changed it?",
    "Which five minutes from a night with this group would you live again?",
    "What’s a tiny thing a friend did for you that you still remember?",
    "Which excuse do you use when you’re actually still in bed?",
    "What harmless lie did you tell that became too awkward to correct?",
    "Which group plan did you secretly hope would get cancelled?",
    "What song would give away your entire search history in one chorus?",
    "Which person here would you trust to talk you out of a bad decision? Why?",
    "What’s the most ridiculous purchase you’ve defended as essential?",
    "If we met again in ten years, what habit would instantly give you away?",
    "Which group joke made no sense to you the first time?",
    "What do you pretend to understand but actually find confusing?"
  ],
  dare:[
    "Give a 15-second wedding speech for two objects on the table.",
    "Commentate the next person taking a sip of water like a cricket final.",
    "Pitch this rooftop as a luxury apartment. Explain away the missing ceiling.",
    "Recreate your walk into an exam you forgot to study for.",
    "Give a breaking news report about the last game this group played.",
    "Explain a group in-joke like a very serious history professor.",
    "Sell us the last thing in your pocket as the invention of the year.",
    "Give the person on your right a movie title and narrate the trailer.",
    "Act out your usual ‘I’m almost there’ message without saying a word.",
    "You’ve just won an award for cancelling plans. Give your acceptance speech.",
    "Persuade us that the last slice of pizza belongs in a museum.",
    "Imitate a GPS giving directions from your chair to the nearest cup."
  ]
};
let partyIndex=0,partyPlayed=0,partyComplete=0,partyCard="",decks={};
function paintParty(){
  const count=Number(byId("party-count").value);
  byId("party-turn").textContent="Round "+(1+Math.floor(partyPlayed/count))+" · Seat "+(partyIndex+1);
  byId("party-prompt").textContent=partyCard || "Truth or dare?";
  byId("party-choices").hidden=!!partyCard;
  byId("party-done").hidden=!partyCard;
  byId("party-stats").textContent=partyComplete+" completed · No skips counted against you. Answers stay in the room.";
}
function partyPick(which){
  if(partyCard)return;
  if(!decks[which]?.length)decks[which]=shuffle([...prompts[which]]);
  partyCard=decks[which].pop();paintParty();
}
function partyPass(done){
  if(done && partyCard)partyComplete++;
  partyPlayed++;
  partyIndex=(partyIndex+1)%Number(byId("party-count").value);
  partyCard="";paintParty();
}
function newCircle(){
  partyIndex=partyPlayed=partyComplete=0;
  partyCard="";decks={};paintParty();
}
byId("party-open").onclick=()=>{byId("party").showModal();paintParty();};
byId("truth").onclick=()=>partyPick("truth");
byId("dare").onclick=()=>partyPick("dare");
byId("party-done").onclick=()=>partyPass(true);
byId("party-skip").onclick=()=>partyPass(false);
byId("party-new").onclick=newCircle;
byId("party-count").onchange=newCircle;


const shortcut=location.hash.slice(1);
if (["bluff","high","shift"].includes(shortcut)) {
  byId("card-mode").value="pass";openCards(shortcut);
} else if(["thulla-open","carrom-open","tennis-open","hunt-open","practice","party-open","open-wall","new-player"].includes(shortcut)){
  byId(shortcut).click();
}
history.replaceState(null,"",location.pathname);
