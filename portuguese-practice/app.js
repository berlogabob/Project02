{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pt = s => `<span lang="pt-PT">${esc(s)}</span>`;
// *word* in the unit file marks Portuguese inside an English sentence.
const text = s => esc(s).replace(/\*(.+?)\*/g, '<b lang="pt-PT">$1</b>');
const view = $('#view'), pond = $('#pond');
const UNIT = 'introduce-yourself', DIR = `units/${UNIT}/`, KEY = `pt-practice:${UNIT}`;
let unit, times, config = {};

/* ---------- Progress: this browser first, then the account copy when there is one ---------- */
const blank = () => ({ts: 0, done: {}, answers: {}, missed: [], showScript: false, showEnglish: false, note: ''});
let state = blank(), cloud = null, cloudReady = false, writing = false, dirty = false;
try { state = {...state, ...JSON.parse(localStorage.getItem(KEY) || '{}')}; } catch {}

function save(quiet) {
  state.ts = Date.now();
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { ok = false; }
  dirty = true; push();
  if (!quiet) flash(ok || cloudReady ? 'Saved' : 'Not saved: this browser is blocking storage');
}
async function push() {
  if (!cloudReady || writing || !dirty) return;
  writing = true; dirty = false;
  try { await cloud.set(JSON.parse(JSON.stringify(state))); }
  catch { dirty = true; flash('Saved on this device only'); writing = false; return; }
  writing = false; push();
}
function flash(text) {
  const el = $('#saved'); el.textContent = text; el.classList.add('show');
  clearTimeout(flash.t); flash.t = setTimeout(() => el.classList.remove('show'), 1600);
}
async function connect() {
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    cloud = db.doc(`data/users/${await user.id()}/${UNIT}`);
    const snap = await cloud.get();
    if (snap.metadata?.fromCache) return;
    const remote = snap.exists ? snap.data() : null;
    cloudReady = true;
    if (remote && remote.ts > state.ts) {
      state = {...blank(), ...JSON.parse(JSON.stringify(remote))};
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
      if (unit) route();
    } else if (state.ts) { dirty = true; push(); }
  } catch {}
}

/* ---------- Pond ---------- */
const PAD = done => `<svg viewBox="0 0 120 62" aria-hidden="true"><ellipse cx="60" cy="36" rx="58" ry="24" fill="#0b5a69" opacity=".55"/><path d="M60 31 112 19A57 23 0 1 1 92 11Z" fill="${done ? '#93d35c' : '#4f9f7f'}"/>${done ? '<circle cx="30" cy="30" r="10" fill="#fff"/><path d="m25 30 4 4 7-8" fill="none" stroke="#2c6e1f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg>`;
const FROG = `<svg class="frog" viewBox="0 0 100 82" aria-hidden="true"><ellipse cx="17" cy="66" rx="16" ry="11" fill="#5fae35"/><ellipse cx="83" cy="66" rx="16" ry="11" fill="#5fae35"/><ellipse cx="50" cy="52" rx="35" ry="27" fill="#93d35c"/><ellipse cx="50" cy="62" rx="22" ry="15" fill="#dff3c4"/><circle cx="31" cy="21" r="14" fill="#93d35c"/><circle cx="69" cy="21" r="14" fill="#93d35c"/><circle cx="31" cy="20" r="9" fill="#fff"/><circle cx="69" cy="20" r="9" fill="#fff"/><circle cx="33" cy="21" r="5" fill="#0b2f38"/><circle cx="71" cy="21" r="5" fill="#0b2f38"/><path d="M33 43q17 13 34 0" fill="none" stroke="#0b2f38" stroke-width="3" stroke-linecap="round"/></svg>`;
const DUCK = `<svg class="duck" viewBox="0 0 110 90" aria-hidden="true"><path d="M20 52q2-10 14-10h34q22 0 36-16 4 34-20 48-34 12-56-2-10-8-8-20Z" fill="#ffd23f"/><path d="M48 54q22-6 38 0-8 18-26 14-10-3-12-14Z" fill="#e9b41f"/><circle cx="33" cy="27" r="19" fill="#ffd23f"/><path d="M17 26q-15 0-17 6 7 7 19 4Z" fill="#f0691f"/><circle cx="29" cy="22" r="3.6" fill="#0b2f38"/></svg>`;

function nextStep() { return unit.steps.find(s => !state.done[s.id]) || unit.steps.at(-1); }
function drawPond(current) {
  const at = current || nextStep().id, count = unit.steps.filter(s => state.done[s.id]).length;
  pond.innerHTML = `<div class="top"><div><h1><a href="#home">${esc(unit.title)}</a></h1>
    <p class="intro">${count === 6 ? 'You crossed the pond. The unit is finished.' : count ? `${count} of 6 done. Carry on where you left off.` : 'Help Sapo cross the pond: six short steps, any order.'}</p></div></div>
    <ol>${unit.steps.map((s, i) => `<li><a class="pad" href="#${s.id}"${current === s.id ? ' aria-current="page"' : ''}>${PAD(state.done[s.id])}${s.name}<small>${s.time}</small><span hidden>${state.done[s.id] ? 'done' : ''}</span></a>${s.id === at ? FROG : ''}${i === 5 && at !== s.id ? DUCK : ''}</li>`).join('')}</ol>`;
}
function finish(id) {
  if (!state.done[id]) { state.done[id] = true; save(); }
  const next = unit.steps[unit.steps.findIndex(s => s.id === id) + 1];
  location.hash = next ? next.id : 'home';
}
const doneBtn = (id, text) => `<div class="row"><button data-finish="${id}">${text}</button></div>`;

/* ---------- Steps ---------- */
const pairs = list => `<ul class="pairs">${list.map(([a, b]) => `<li class="pair"><b>${pt(a)}</b><span class="soft">${esc(b)}</span></li>`).join('')}</ul>`;
const goals = list => `<ul class="pairs">${list.map(([a, b]) => `<li class="pair"><span class="soft">${esc(a)}</span><b>${pt(b)}</b></li>`).join('')}</ul>`;

const screens = {
  home() {
    const next = nextStep(), answered = Object.keys(state.answers).length, all = unit.steps.every(s => state.done[s.id]);
    const mid = next.id === 'quiz' && answered && answered < unit.quiz.length;
    view.innerHTML = `<div class="row"><a class="btn" href="#${all ? 'quiz' : next.id}">${all ? 'Look at the quiz again' : mid ? `Carry on with the quiz, question ${answered + 1}` : `${Object.keys(state.done).length ? 'Next' : 'Start'}: ${next.name}`}</a>
      ${state.missed.length ? `<button class="quiet" data-review>Practise ${state.missed.length} you missed</button>` : ''}</div>
      <p class="soft">By the end you can greet someone, swap names, and say where you are from, to a friend or formally.</p>`;
  },

  explain() {
    view.innerHTML = `<h2>Say hello, say who you are</h2>` + unit.explain.map(s => `<section><h3>${esc(s.h)}</h3>${s.p.map(p => `<p>${text(p)}</p>`).join('')}
      ${s.table ? `<table><thead><tr>${s.table.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(r => `<tr>${r.map(c => /^(How|What|Where|And|do$|da$|dos$|de$|no )/.test(c) ? `<td>${esc(c)}</td>` : `<td lang="pt-PT">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}
      ${s.ex ? pairs(s.ex) : ''}<p class="note">${text(s.note)}</p></section>`).join('') + doneBtn('explain', 'Go to the quiz');
  },

  quiz() {
    const review = quizMode === 'review';
    const list = review ? state.missed.map(id => unit.quiz.find(q => q.id === id)).filter(Boolean) : unit.quiz;
    const q = review ? list[0] : list.find(q => !(q.id in state.answers));
    if (!q) return quizEnd();
    const n = review ? 0 : Object.keys(state.answers).length;
    const body = {
      choice: () => `<div class="opts">${q.options.map(o => `<button data-pick="${esc(o)}" lang="pt-PT">${esc(o)}</button>`).join('')}</div>`,
      listen: () => `<div class="row"><button data-clip>Play the line</button></div><div class="opts">${q.options.map(o => `<button data-pick="${esc(o)}">${esc(o)}</button>`).join('')}</div>`,
      type: () => `<form class="row"><input id="typed" lang="pt-PT" aria-label="Your answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button>Check</button></form>`,
      order: () => `<div class="row tray" aria-label="Your sentence"></div><div class="row tiles">${q.tiles.map((t, i) => `<button data-tile="${i}" lang="pt-PT">${esc(t)}</button>`).join('')}</div><div class="row"><button data-check disabled>Check</button></div>`
    }[q.type]();
    view.innerHTML = `<div class="meter" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="${unit.quiz.length}" aria-valuenow="${n}"><i style="width:${review ? 0 : n / unit.quiz.length * 100}%"></i></div>
      <p class="soft">${review ? `${list.length} left to fix` : `Question ${n + 1} of ${unit.quiz.length}. You can leave at any time.`}</p>
      <h2 class="ask">${esc(q.ask)}</h2>${body}<div id="verdict" aria-live="polite"></div>`;

    let answered = false;
    const answer = (given, shown) => {
      if (answered) return; answered = true;
      const right = clean(given) === clean(q.answer), near = !right && plain(given) === plain(q.answer), ok = right || near;
      if (!review) state.answers[q.id] = ok ? 1 : 0;
      state.missed = ok ? (review ? state.missed.filter(x => x !== q.id) : state.missed) : [...new Set([...state.missed.filter(x => x !== q.id), q.id])];
      save();
      const answerText = q.type === 'order' ? 'Não sou portuguesa, sou canadiana.' : q.answer;
      $('#verdict').innerHTML = `<div class="verdict ${ok ? '' : 'miss'}"><b>${right ? 'Certo!' : near ? `Yes. Watch the accent: ${esc(q.answer)}` : `The answer is ${esc(answerText)}`}</b><p>${text(q.why)}</p></div><div class="row" style="margin-top:14px"><button data-next>${review ? 'Carry on' : 'Next'}</button></div>`;
      view.querySelectorAll('[data-pick],[data-tile],[data-check],form *').forEach(b => {
        b.disabled = true;
        if (b.dataset.pick === q.answer) b.classList.add('yes'); else if (b.dataset.pick === shown && shown) b.classList.add('no');
      });
      $('[data-next]').onclick = () => { screens.quiz(); window.scrollTo(0, 0); view.focus({preventScroll: true}); };
      $('[data-next]').focus();
    };
    view.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => answer(b.dataset.pick, b.dataset.pick));
    if (q.type === 'type') { $('form', view).onsubmit = e => { e.preventDefault(); if ($('#typed').value.trim()) answer($('#typed').value); }; $('#typed').focus({preventScroll: true}); }
    if (q.type === 'listen') { const a = new Audio(DIR + q.clip); a.preload = 'auto'; clip = a; $('[data-clip]').onclick = () => { a.currentTime = 0; a.play().catch(() => flash('The audio did not play. Try again.')); }; }
    if (q.type === 'order') {
      const picked = [], tray = $('.tray');
      const draw = () => {
        tray.innerHTML = picked.map(i => `<button data-drop="${i}" lang="pt-PT">${esc(q.tiles[i])}</button>`).join('');
        view.querySelectorAll('[data-tile]').forEach(b => b.classList.toggle('used', picked.includes(+b.dataset.tile)));
        tray.querySelectorAll('button').forEach(b => b.onclick = () => { if (!answered) { picked.splice(picked.indexOf(+b.dataset.drop), 1); draw(); } });
        $('[data-check]').disabled = !picked.length;
      };
      view.querySelectorAll('[data-tile]').forEach(b => b.onclick = () => { picked.push(+b.dataset.tile); draw(); });
      $('[data-check]').onclick = () => answer(picked.map(i => q.tiles[i]).join(' '));
    }
  },

  listen() {
    const L = unit.listen;
    view.innerHTML = `<h2>At the next table</h2><p>${text(L.intro)}</p>
      <div class="player"><div class="row"><button data-play>Play</button><button class="quiet" data-shadow>Shadow 8 lines</button><button class="quiet" data-slow aria-pressed="false">Slower</button></div>
      <input type="range" id="seek" min="0" max="${times.at(-1)[1]}" step="0.1" value="0" aria-label="Position in the audio"><p class="now" aria-live="off">Listen once without reading.</p></div>
      <p class="soft">Shadowing: you hear a line, then get a gap to say it aloud, copying the rhythm.</p>
      <div class="row"><button class="quiet" data-script></button><button class="quiet" data-english></button></div>
      <ol class="script"></ol>${doneBtn('listen', 'Done listening')}`;
    const now = $('.now'), list = $('.script'), play = $('[data-play]'), seek = $('#seek');
    const a = clip = new Audio(); a.preload = 'auto';
    // A blob makes seeking reliable on hosts that do not serve byte ranges.
    const loaded = fetch(DIR + L.audio).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { a.src = URL.createObjectURL(b); a.playbackRate = rate; });
    loaded.catch(() => { now.textContent = 'The audio did not load. Check your connection and open this step again.'; });
    let stopAt = null, onStop = null, timer, rate = 1, run = 0;
    const halt = () => { run++; clearTimeout(timer); stopAt = null; onStop = null; a.pause(); };
    stopAll = halt;
    const start = () => a.play().catch(() => { now.textContent = 'The audio is still loading. Press play again in a moment.'; });
    const segment = (i, then) => { stopAt = times[i][1]; onStop = then || null; a.currentTime = times[i][0]; start(); };
    const draw = () => {
      $('[data-script]').textContent = state.showScript ? 'Hide transcript' : 'Show transcript';
      $('[data-english]').textContent = state.showEnglish ? 'Hide English' : 'Show English';
      $('[data-english]').hidden = !state.showScript;
      list.innerHTML = state.showScript ? L.lines.map((l, i) => `<li data-i="${i}"><button aria-label="Play line ${i + 1}">▶</button><div><em>${esc(l[0])}</em>${pt(l[1])}${state.showEnglish ? `<small>${esc(l[2])}</small>` : ''}</div></li>`).join('') : '';
      list.querySelectorAll('button').forEach((b, i) => b.onclick = () => { halt(); segment(i); });
    };
    $('[data-script]').onclick = () => { state.showScript = !state.showScript; save(true); draw(); };
    $('[data-english]').onclick = () => { state.showEnglish = !state.showEnglish; save(true); draw(); };
    play.onclick = () => { if (a.paused) { halt(); if (a.currentTime >= times.at(-1)[1] - .2) a.currentTime = 0; start(); } else halt(); };
    $('[data-slow]').onclick = e => { rate = rate === 1 ? .8 : 1; a.playbackRate = rate; e.target.setAttribute('aria-pressed', rate !== 1); e.target.textContent = rate === 1 ? 'Slower' : 'Normal speed'; };
    $('[data-shadow]').onclick = () => {
      halt();
      const queue = L.lines.map((l, i) => l[3] ? i : -1).filter(i => i >= 0), mine = run;
      const step = k => {
        if (mine !== run) return;
        if (k === queue.length) { now.textContent = 'That was all eight. Go again, or carry on.'; return; }
        const i = queue[k], line = L.lines[i], length = (times[i][1] - times[i][0]) / rate;
        now.innerHTML = `${pt(line[1])}<small>${k + 1} of ${queue.length}. Listen.</small>`;
        segment(i, () => { now.innerHTML = `${pt(line[1])}<small>${k + 1} of ${queue.length}. Your turn, say it aloud.</small>`; timer = setTimeout(() => step(k + 1), (length * 1.5 + 1.2) * 1000); });
      };
      step(0);
    };
    seek.oninput = () => { halt(); a.currentTime = +seek.value; };
    a.onplay = a.onpause = a.onended = () => { play.textContent = a.paused ? 'Play' : 'Pause'; };
    const tick = () => {
      if (clip !== a) return;
      if (!a.paused) {
        seek.value = a.currentTime;
        const i = times.findIndex(t => a.currentTime >= t[0] && a.currentTime <= t[1]);
        list.querySelectorAll('li').forEach((li, j) => li.classList.toggle('on', j === i));
        if (stopAt !== null && a.currentTime >= stopAt) { const f = onStop; stopAt = null; onStop = null; a.pause(); f?.(); }
      }
      requestAnimationFrame(tick);
    };
    draw(); tick();
  },

  talk() {
    const T = unit.talk;
    view.innerHTML = `<h2>Meet Duarte, then the professor</h2><p>${text(T.intro)}</p>
      <section class="note"><p>The agent opens as the café waiter. To switch to introductions, say:</p><p class="say" lang="pt-PT">${esc(T.start)}</p><p class="soft">${esc(T.startEn)}</p></section>
      <section><h3>What to do in the conversation</h3>${goals(T.goals)}</section><section><h3>If you get stuck</h3>${pairs(T.help)}</section>
      ${agentLink('Open the café agent')}<p class="soft">It opens in a new tab and asks for your microphone. Aim for about 4 minutes, it uses your ElevenLabs agent time.</p>${doneBtn('talk', 'I had the conversation')}`;
  },

  story() {
    const S = unit.story;
    view.innerHTML = `<h2 lang="pt-PT">${esc(S.title)}</h2><p>Read it aloud. Tap any line to see it in English.</p><div class="story">${S.lines.map((l, i) => `<button data-line="${i}" aria-expanded="false">${pt(l[0])}<small hidden>${esc(l[1])}</small></button>`).join('')}</div>
      <section class="note"><p>${esc(S.after)}</p><details><summary>Check</summary><p>${text(S.answers)}</p></details></section>${doneBtn('story', 'Finished the story')}`;
    view.querySelectorAll('[data-line]').forEach(b => b.onclick = () => { const s = $('small', b); s.hidden = !s.hidden; b.setAttribute('aria-expanded', !s.hidden); });
  },

  mission() {
    const M = unit.mission;
    view.innerHTML = `<h2>Say it to one real person</h2><p>${esc(M.intro)}</p>${goals(M.steps)}<p>${text(M.extra)}</p>
      <section><h3><label for="note">What happened?</label></h3><p class="soft">Who you met, what they said, a word you missed. It saves as you type.</p><textarea id="note" rows="4"></textarea></section>
      <section class="note"><p>Then tell the agent about it. Open it and say:</p><p class="say" lang="pt-PT">${esc(M.report)}</p><p class="soft">${esc(M.reportEn)}</p></section>
      ${agentLink('Tell the café agent')}${doneBtn('mission', 'Mission done')}`;
    const n = $('#note'); n.value = state.note;
    n.oninput = () => { state.note = n.value; clearTimeout(n.t); n.t = setTimeout(() => { n.t = 0; save(); }, 500); };
    n.onblur = () => { if (n.t) { clearTimeout(n.t); n.t = 0; save(); } };
  }
};
function agentLink(text) {
  return /^https:\/\//.test(config.agentUrl || '') ? `<div class="row"><a class="btn" target="_blank" rel="noopener" href="${esc(config.agentUrl)}">${text}</a></div>`
    : `<p class="note">The agent link is not set up on this copy. Add it to config.json, as shown in config.example.json.</p>`;
}
function quizEnd() {
  const right = Object.values(state.answers).filter(Boolean).length, left = state.missed.length;
  if (!state.done.quiz) { state.done.quiz = true; save(true); drawPond('quiz'); }
  view.innerHTML = `<h2>${quizMode === 'review' ? 'All fixed' : `${right} of ${unit.quiz.length} right`}</h2><p>${left ? 'The ones you missed are saved. Practise only those, now or later.' : 'Nothing left to review.'}</p>
    <div class="row">${left ? `<button data-review>Practise ${left} you missed</button>` : ''}<a class="btn" href="#listen">Go to listening</a><button class="quiet" data-again>Start the quiz again</button></div>`;
  $('[data-again]').onclick = () => { quizMode = 'all'; state.answers = {}; save(); screens.quiz(); };
}
const clean = s => s.toLowerCase().normalize('NFC').replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
const plain = s => clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ---------- Routing ---------- */
let clip = null, stopAll = null, quizMode = 'all';
function route() {
  stopAll?.(); clip?.pause(); clip = stopAll = null;
  const id = location.hash.slice(1), known = unit.steps.some(s => s.id === id);
  document.body.classList.toggle('home', !known);
  if (id !== 'quiz') quizMode = 'all';
  drawPond(known ? id : null);
  screens[known ? id : 'home']();
}
addEventListener('hashchange', () => { if (!unit) return; route(); window.scrollTo(0, 0); view.focus({preventScroll: true}); });
view.addEventListener('click', e => {
  const f = e.target.closest('[data-finish]'); if (f) finish(f.dataset.finish);
  if (e.target.closest('[data-review]')) { quizMode = 'review'; if (location.hash === '#quiz') screens.quiz(); else location.hash = 'quiz'; }
});
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
connect();
Promise.all([json(DIR + 'unit.json'), json(DIR + 'times.json'), json('config.json').catch(() => ({}))])
  .then(([u, t, c]) => { unit = u; times = t; config = c; route(); })
  .catch(() => { view.innerHTML = '<p>The unit did not load. Check your connection and reload the page.</p>'; });
}
