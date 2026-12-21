function clean(value, length = 100) { return String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, length); }
function appShell(title, content, script) {
  const safeTitle = clean(title, 50).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle}</title><style>*{box-sizing:border-box}body{font-family:system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#0c1730;color:#f4f8ff}.card{width:min(92vw,520px);padding:28px;background:#152644;border:1px solid #385785;border-radius:20px;box-shadow:0 20px 50px #0005}h1{margin-top:0}button,input,textarea{font:inherit}button{border:0;border-radius:10px;background:#598bff;color:white;padding:11px 16px;cursor:pointer}button:hover{background:#73a0ff}input,textarea{width:100%;background:#0c1930;color:white;border:1px solid #46608a;border-radius:9px;padding:11px;margin:8px 0}.row{display:flex;gap:9px;align-items:center}.row button{flex:1}.value{font-size:3rem;font-weight:800;text-align:center;margin:20px}.item{display:flex;justify-content:space-between;align-items:center;padding:10px;border-bottom:1px solid #334b70}</style></head><body><main class="card"><h1>${safeTitle}</h1>${content}</main><script>${script}<\/script></body></html>`;
}
function knownApp(prompt) {
  const lower = prompt.toLowerCase();
  if (/counter|counting|increment|decrement/.test(lower)) return appShell('Counter App', '<div id="count" class="value">0</div><div class="row"><button id="minus">−</button><button id="reset">Reset</button><button id="plus">+</button></div>', 'let count=0;const display=document.getElementById("count");function render(){display.textContent=String(count)}document.getElementById("plus").onclick=()=>{count++;render()};document.getElementById("minus").onclick=()=>{count--;render()};document.getElementById("reset").onclick=()=>{count=0;render()};');
  if (/todo|to-do|task list|checklist/.test(lower)) return appShell('Task List', '<form id="form" class="row"><input id="task" aria-label="New task" placeholder="Add a task" required><button>Add</button></form><div id="list"></div>', 'const tasks=[];const form=document.getElementById("form"),input=document.getElementById("task"),list=document.getElementById("list");function render(){list.replaceChildren();tasks.forEach((task,i)=>{const row=document.createElement("div");row.className="item";const label=document.createElement("span");label.textContent=task;const remove=document.createElement("button");remove.textContent="Done";remove.onclick=()=>{tasks.splice(i,1);render()};row.append(label,remove);list.append(row)})}form.onsubmit=e=>{e.preventDefault();tasks.push(input.value.trim());input.value="";render()};');
  if (/notes|notepad|journal/.test(lower)) return appShell('Notes', '<textarea id="note" rows="10" aria-label="Your note" placeholder="Write your note..."></textarea><p id="saved">Ready to write</p>', 'const note=document.getElementById("note"),status=document.getElementById("saved");try{note.value=localStorage.getItem("thinkbro-note")||"";status.textContent="Saved in this browser"}catch{status.textContent="Preview only: download the HTML file to save notes"}note.oninput=()=>{try{localStorage.setItem("thinkbro-note",note.value);status.textContent="Saved in this browser"}catch{status.textContent="Preview only: download the HTML file to save notes"}};');
  if (/timer|countdown|pomodoro/.test(lower)) return appShell('Focus Timer', '<label for="minutes">Minutes</label><input id="minutes" type="number" min="1" max="180" value="25"><div id="clock" class="value">25:00</div><div class="row"><button id="start">Start</button><button id="pause">Pause</button><button id="reset">Reset</button></div>', 'const minutes=document.getElementById("minutes"),clock=document.getElementById("clock");let total=1500,interval=null;function paint(){clock.textContent=String(Math.floor(total/60)).padStart(2,"0")+":"+String(total%60).padStart(2,"0")}document.getElementById("start").onclick=()=>{if(interval)return;interval=setInterval(()=>{if(total>0){total--;paint()}else{clearInterval(interval);interval=null}},1000)};document.getElementById("pause").onclick=()=>{clearInterval(interval);interval=null};document.getElementById("reset").onclick=()=>{clearInterval(interval);interval=null;total=Math.max(1,Math.min(180,Number(minutes.value)||25))*60;paint()};minutes.onchange=()=>document.getElementById("reset").click();');
  if (/calculator|calculate|arithmetic/.test(lower)) return appShell('Calculator', '<label for="expression">Expression</label><input id="expression" placeholder="12 * (3 + 4)"><button id="calculate">Calculate</button><div id="answer" class="value">0</div>', 'const input=document.getElementById("expression"),answer=document.getElementById("answer");document.getElementById("calculate").onclick=()=>{const expression=input.value.trim();if(!/^[0-9+\\-*/().%\\s]+$/.test(expression)){answer.textContent="Invalid expression";return}try{const value=Function("return ("+expression+")")();answer.textContent=Number.isFinite(value)?String(value):"Invalid expression"}catch{answer.textContent="Invalid expression"}};');
  if (/stopwatch|stop watch/.test(lower)) return appShell('Stopwatch', '<div id="clock" class="value">00:00.0</div><div class="row"><button id="start">Start</button><button id="pause">Pause</button><button id="reset">Reset</button></div>', 'const clock=document.getElementById("clock");let elapsed=0,started=0,timer=null;function paint(){const ms=elapsed+(timer?performance.now()-started:0);const tenths=Math.floor(ms/100)%10,seconds=Math.floor(ms/1000)%60,minutes=Math.floor(ms/60000);clock.textContent=String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0")+"."+tenths}document.getElementById("start").onclick=()=>{if(timer)return;started=performance.now();timer=setInterval(paint,100)};document.getElementById("pause").onclick=()=>{if(!timer)return;elapsed+=performance.now()-started;clearInterval(timer);timer=null;paint()};document.getElementById("reset").onclick=()=>{clearInterval(timer);timer=null;elapsed=0;paint()};');
  if (/flashcards?|study cards?/.test(lower)) return appShell('Flashcards', '<form id="form"><label for="front">Question</label><input id="front" required placeholder="What do you want to remember?"><label for="back">Answer</label><input id="back" required placeholder="Answer"><button>Add card</button></form><div id="card" class="value" style="font-size:1.6rem;min-height:110px">Add your first card</div><div class="row"><button id="flip">Flip</button><button id="next">Next</button></div><p id="count">0 cards</p>', 'const cards=[],form=document.getElementById("form"),front=document.getElementById("front"),back=document.getElementById("back"),card=document.getElementById("card"),count=document.getElementById("count");let index=0,flipped=false;function paint(){card.textContent=cards.length?(flipped?cards[index].back:cards[index].front):"Add your first card";count.textContent=cards.length?"Card "+(index+1)+" of "+cards.length:"0 cards"}form.onsubmit=e=>{e.preventDefault();cards.push({front:front.value.trim(),back:back.value.trim()});form.reset();index=cards.length-1;flipped=false;paint()};document.getElementById("flip").onclick=()=>{if(!cards.length)return;flipped=!flipped;paint()};document.getElementById("next").onclick=()=>{if(!cards.length)return;index=(index+1)%cards.length;flipped=false;paint()};');
  return null;
}

export async function buildApp(prompt, generate) {
  const template = knownApp(prompt);
  if (template) return template;
  const instruction = 'You are ThinkBro App Maker. Create a complete, small, working single-file web app in HTML, CSS, and vanilla JavaScript. Return ONLY the HTML source, starting with <!doctype html>. No markdown fences. Include clear labels and responsive styling. Keep it under 150 lines. Do not use external libraries or network APIs.';
  const result = await generate([{ role: 'system', content: instruction }, { role: 'user', content: `Build this app: ${prompt}` }], 1600);
  const start = result.search(/<!doctype html|<html\b/i);
  const closing = result.toLowerCase().lastIndexOf('</html>');
  if (start < 0 || closing < start) throw new Error('The model did not return a complete HTML app. Try a shorter, simpler prompt.');
  const html = result.slice(start, closing + 7).trim();
  if (!/<body\b/i.test(html)) throw new Error('The generated app is missing its HTML body. Try again with a simpler prompt.');
  return html;
}

export async function buildGame(prompt, generate) {
  const idea = String(prompt || '').toLowerCase();
  if (/tic[ -]?tac[ -]?toe|noughts? and crosses/.test(idea)) {
    return appShell('Tic Tac Toe', '<style>#board{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#board button{aspect-ratio:1;font-size:2.4rem;background:#213b64}#status{min-height:1.5em}</style><p id="status">X goes first</p><div id="board"></div><p><button id="reset">New game</button></p>', 'const board=document.getElementById("board"),status=document.getElementById("status");let cells,turn,over;const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];function draw(){board.replaceChildren();cells.forEach((value,i)=>{const button=document.createElement("button");button.textContent=value||"·";button.setAttribute("aria-label","Cell "+(i+1)+(value?" "+value:" empty"));button.onclick=()=>{if(over||cells[i])return;cells[i]=turn;const won=wins.some(line=>line.every(j=>cells[j]===turn));if(won){status.textContent=turn+" wins!";over=true}else if(cells.every(Boolean)){status.textContent="Draw!";over=true}else{turn=turn==="X"?"O":"X";status.textContent=turn+" goes next"}draw()};board.append(button)})}function reset(){cells=Array(9).fill("");turn="X";over=false;status.textContent="X goes first";draw()}document.getElementById("reset").onclick=reset;reset();');
  }
  if (/flappy|bird|flying|tap|jump|arcade|^\s*(make|build|create)?\s*(me\s+)?(a\s+)?(simple\s+)?game\s*$/.test(idea)) {
    const content = '<p id="score">Score: 0</p><canvas id="game" width="320" height="480" aria-label="Flappy Flight game" style="display:block;width:100%;max-width:320px;margin:auto;border-radius:12px;touch-action:none;background:#86d9ed"></canvas><p>Tap the game or press Space to flap.</p><button id="start">Start / Restart</button>';
    const script = `const canvas=document.getElementById("game"),ctx=canvas.getContext("2d"),scoreText=document.getElementById("score");let y=220,velocity=0,pipes=[],frame=0,score=0,playing=false;function reset(){y=220;velocity=0;pipes=[];frame=0;score=0;playing=true;scoreText.textContent="Score: 0"}function flap(){if(!playing)reset();velocity=-5.5}document.getElementById("start").onclick=reset;canvas.addEventListener("pointerdown",flap);document.addEventListener("keydown",e=>{if(e.code==="Space"){e.preventDefault();flap()}});function loop(){ctx.fillStyle="#8bdcf0";ctx.fillRect(0,0,320,480);ctx.fillStyle="#dcf8ff";for(let i=0;i<3;i++){ctx.beginPath();ctx.arc((i*130+frame*.25)%430-45,70+i*45,25,0,Math.PI*2);ctx.fill()}if(playing){frame++;velocity+=.31;y+=velocity;if(frame%105===0)pipes.push({x:340,top:70+Math.random()*200,passed:false});for(const pipe of pipes){pipe.x-=2.2;if(!pipe.passed&&pipe.x+48<72){pipe.passed=true;score++;scoreText.textContent="Score: "+score}if(72+19>pipe.x&&72-19<pipe.x+48&&(y-17<pipe.top||y+17>pipe.top+132))playing=false}pipes=pipes.filter(p=>p.x>-55);if(y<15||y>450)playing=false}for(const pipe of pipes){ctx.fillStyle="#25916b";ctx.fillRect(pipe.x,0,48,pipe.top);ctx.fillRect(pipe.x,pipe.top+132,48,480-pipe.top-132);ctx.fillStyle="#1d745a";ctx.fillRect(pipe.x-4,pipe.top-13,56,13);ctx.fillRect(pipe.x-4,pipe.top+132,56,13)}ctx.fillStyle="#ffdc5a";ctx.beginPath();ctx.arc(72,y,18,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(79,y-6,5,0,Math.PI*2);ctx.fill();ctx.fillStyle="#14253b";ctx.beginPath();ctx.arc(81,y-6,2,0,Math.PI*2);ctx.fill();if(!playing){ctx.fillStyle="#152842c9";ctx.fillRect(0,185,320,100);ctx.fillStyle="#fff";ctx.font="bold 24px system-ui";ctx.fillText(frame?"Game over":"Flappy Flight",80,225);ctx.font="15px system-ui";ctx.fillText("Tap or press Start to play",72,254)}requestAnimationFrame(loop)}loop();`;
    return appShell('Flappy Flight', content, script);
  }
  return buildApp(`Create a playable 2D browser game. ${prompt}`, generate);
}

function extractJson(text) {
  const first = text.indexOf('{'), last = text.lastIndexOf('}');
  if (first < 0 || last <= first) throw new Error('The model did not return a video plan. Try again.');
  return JSON.parse(text.slice(first, last + 1));
}
export async function buildVideo(prompt) {
  const idea = clean(prompt.replace(/^(make|create|generate)\s+(a\s+)?(short\s+)?(video|clip|animation)\s+(of|about|showing)?\s*/i, ''), 44) || 'Your idea in motion';
  const theme = /ocean|wave|beach|sea|water/i.test(prompt) ? 'ocean' : /space|galaxy|planet|moon|stars?/i.test(prompt) ? 'space' : /forest|tree|nature|flower|garden/i.test(prompt) ? 'nature' : /sunset|sunrise|sun|fire|warm/i.test(prompt) ? 'sunset' : /city|street|urban|neon|future/i.test(prompt) ? 'city' : 'abstract';
  const themes = {
    ocean: { palette: ['#115f8d','#148b9f','#164c85'], phrases: ['Across the waves','A new horizon'] },
    space: { palette: ['#262e79','#4d348b','#1a4073'], phrases: ['Beyond the stars','An endless horizon'] },
    nature: { palette: ['#1e745e','#4b995c','#2c665c'], phrases: ['Nature in motion','A world in bloom'] },
    sunset: { palette: ['#a64557','#df793f','#683f86'], phrases: ['Follow the light','A brighter tomorrow'] },
    city: { palette: ['#233574','#763c8f','#145d8a'], phrases: ['The city comes alive','Tomorrow starts here'] },
    abstract: { palette: ['#2441a3','#0c746d','#603d97'], phrases: ['An idea takes shape','See where it goes'] }
  };
  const { palette, phrases } = themes[theme];
  const plan = { title: idea, scenes: [
    { text: idea, color: palette[0], shape: 'circle' },
    { text: phrases[0], color: palette[1], shape: 'square' },
    { text: phrases[1], color: palette[2], shape: 'triangle' }
  ] };
  const validColor = /^#[0-9a-f]{6}$/i;
  return {
    title: clean(plan.title || prompt, 50),
    theme,
    scenes: plan.scenes.slice(0, 3).map((scene, index) => ({
      text: clean(scene.text || `Scene ${index + 1}`, 50),
      color: validColor.test(scene.color) ? scene.color : ['#2441a3','#0c746d','#603d97'][index],
      shape: ['circle','square','triangle'].includes(scene.shape) ? scene.shape : 'circle'
    }))
  };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function drawSceneArt(ctx, theme, width, height, t) {
  if (theme === 'ocean') {
    ctx.fillStyle = '#c3eafd'; ctx.globalAlpha = .72; ctx.beginPath(); ctx.arc(width * .78, height * .24, 62, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    for (let band = 0; band < 4; band++) {
      const base = height * (.59 + band * .12);
      ctx.beginPath(); ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 10) ctx.lineTo(x, base + Math.sin(x * .012 + t * (1.5 + band * .15) + band) * (12 + band * 3));
      ctx.lineTo(width, height); ctx.closePath(); ctx.fillStyle = ['#41b4c5','#2386a6','#196483','#0d466b'][band]; ctx.fill();
    }
  } else if (theme === 'space') {
    for (let i = 0; i < 95; i++) { const x = (i * 157 + 53) % width, y = (i * i * 73 + 31) % height; ctx.globalAlpha = .25 + .7 * Math.abs(Math.sin(t * 1.7 + i)); ctx.fillStyle = '#d9edff'; ctx.fillRect(x, y, i % 7 ? 2 : 4, i % 7 ? 2 : 4); }
    ctx.globalAlpha = 1; const planet = ctx.createRadialGradient(width * .75, height * .39, 5, width * .75, height * .39, 145); planet.addColorStop(0,'#9cdee9'); planet.addColorStop(.55,'#5686cf'); planet.addColorStop(1,'#172b75'); ctx.fillStyle = planet; ctx.beginPath(); ctx.arc(width * .75, height * .39, 145, 0, Math.PI * 2); ctx.fill();
  } else if (theme === 'nature') {
    ctx.fillStyle = '#c7efc9'; ctx.globalAlpha = .45; ctx.beginPath(); ctx.arc(width * .78, height * .23, 100, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#143c38'; ctx.fillRect(0, height * .79, width, height * .21);
    for (let i = 0; i < 12; i++) { const x = i * 92 + 25, h = 100 + (i * 41) % 140; ctx.fillStyle = '#193f3b'; ctx.fillRect(x - 5, height * .8 - h * .35, 10, h); ctx.fillStyle = i % 2 ? '#2f7855' : '#377f65'; ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 4, height * .8 - h, h * .52, 0, Math.PI * 2); ctx.fill(); }
  } else if (theme === 'sunset') {
    const sun = ctx.createRadialGradient(width * .77, height * .56, 15, width * .77, height * .56, 190); sun.addColorStop(0,'#fff4b1'); sun.addColorStop(.5,'#ffb56d'); sun.addColorStop(1,'#ffb56d00'); ctx.fillStyle = sun; ctx.fillRect(width * .5, height * .15, width * .5, height * .8);
    ctx.fillStyle = '#ffdc9a'; ctx.beginPath(); ctx.arc(width * .77, height * .56, 78, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#452d63'; ctx.fillRect(0, height * .72, width, height * .28);
  } else if (theme === 'city') {
    for (let i = 0; i < 16; i++) { const x = i * 67, h = 120 + (i * 61) % 210; ctx.fillStyle = i % 2 ? '#10284d' : '#1b355f'; ctx.fillRect(x, height - h, 57, h); ctx.fillStyle = '#8ce6dc'; for (let y = height - h + 22; y < height - 15; y += 28) for (let k = 0; k < 3; k++) if ((i + k + y) % 4) ctx.fillRect(x + 9 + k * 15, y, 5, 8); }
  }
}
function draw(canvas, plan, time) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width, height = canvas.height, duration = plan.scenes.length * 3;
  const t = Math.max(0, Math.min(duration - 0.001, time));
  const index = Math.floor(t / 3), local = t % 3, scene = plan.scenes[index];
  const fade = Math.min(1, local * 2, (3 - local) * 2);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#071321'); gradient.addColorStop(1, scene.color);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
  drawSceneArt(ctx, plan.theme, width, height, t);
  const veil = ctx.createLinearGradient(0, 0, width * .72, 0); veil.addColorStop(0, '#071321dd'); veil.addColorStop(1, '#07132100'); ctx.fillStyle = veil; ctx.fillRect(0, 0, width * .72, height);
  ctx.save(); ctx.translate(width * .72, height * .48); ctx.rotate(local * .28); ctx.globalAlpha = .12 + fade * .28;
  ctx.fillStyle = '#d6f8ff'; const size = 135 + Math.sin(local * 2) * 22;
  if (scene.shape === 'square') roundedRect(ctx, -size, -size, size * 2, size * 2, 44);
  else if (scene.shape === 'triangle') { ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size, size); ctx.lineTo(-size, size); ctx.closePath(); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.globalAlpha = fade;
  ctx.font = '700 58px system-ui, sans-serif';
  const words = scene.text.split(/\s+/); const lines = []; let line = '';
  for (const word of words) { const next = line ? `${line} ${word}` : word; if (ctx.measureText(next).width > 660 && line) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((part, i) => ctx.fillText(part, 70, 240 + i * 72));
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#b8d4f5'; ctx.fillText('THINKBRO · MADE BY JAZIB', 70, 63);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(70, 487, (width - 140) * (t / duration), 5);
  ctx.globalAlpha = 1;
}

export async function playVideo(canvas, plan, options = {}) {
  if (options.previewOnly) { draw(canvas, plan, 1.5); return; }
  const duration = plan.scenes.length * 3;
  return new Promise(resolve => {
    const start = performance.now();
    function frame(now) { const elapsed = (now - start) / 1000; draw(canvas, plan, elapsed); if (elapsed < duration) requestAnimationFrame(frame); else resolve(); }
    requestAnimationFrame(frame);
  });
}
export async function recordVideo(canvas, plan, button) {
  if (!canvas.captureStream || !window.MediaRecorder) { button.textContent = 'Recording unsupported'; return; }
  const mimeType = ['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) { button.textContent = 'WebM unsupported'; return; }
  const stream = canvas.captureStream(30), chunks = [];
  const recorder = new MediaRecorder(stream, { mimeType });
  button.disabled = true; button.textContent = 'Recording 9-second clip…';
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  const finished = new Promise(resolve => { recorder.onstop = resolve; });
  recorder.start();
  try { await playVideo(canvas, plan); } finally { recorder.stop(); await finished; stream.getTracks().forEach(track => track.stop()); button.disabled = false; button.textContent = 'Record & download WebM'; }
  const blob = new Blob(chunks, { type: mimeType });
  if (!blob.size) return;
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = 'thinkbro-video.webm'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function setupVoice(button, input, hint) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) { button.disabled = true; button.title = 'Voice dictation is unavailable in this browser'; return; }
  const recognition = new Recognition();
  recognition.lang = navigator.language || 'en-US'; recognition.interimResults = true; recognition.continuous = false;
  let startText = '', listening = false;
  recognition.onstart = () => { listening = true; startText = input.value; button.classList.add('voice-active'); button.setAttribute('aria-label','Stop voice dictation'); hint.textContent = 'Listening… speak your message.'; };
  recognition.onresult = event => { const words = Array.from(event.results).map(item => item[0]?.transcript || '').join(' '); input.value = `${startText}${startText ? ' ' : ''}${words}`; };
  recognition.onerror = event => { hint.textContent = `Voice input stopped: ${event.error}`; };
  recognition.onend = () => { listening = false; button.classList.remove('voice-active'); button.setAttribute('aria-label','Start voice dictation'); if (!hint.textContent.startsWith('Voice input stopped')) hint.textContent = 'Voice dictation ready. Review your text, then send.'; input.focus(); };
  button.addEventListener('click', () => { try { if (listening) recognition.stop(); else recognition.start(); } catch (error) { hint.textContent = `Voice input unavailable: ${error.message}`; } });
}
