'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Opening picture: needs become products ---------- */
{
  const cv = $('flow'), cx = cv.getContext('2d');
  const INK = '#22364d', C = ['#ffffff', '#dcc9ae', '#8b9bab', '#a9523e'];
  // Each product is a set of blocks [x, y, w, h, colour] in a 100 x 62 space
  const five = [0, 1, 2, 3, 4], bars = [10, 16, 13, 22, 18, 27, 31, 24];
  const P = [
    { name: 'Settlement platform', b: [
      ...five.map(i => [6 + i * 19, 10, 12, 11, i === 2 ? 1 : 0]), ...five.slice(1).map(i => [-1 + i * 19, 14.7, 7, 1.6, 2]),
      ...five.slice(1).flatMap(r => [[6, 23 + r * 7.6, 20, 4.6, 2], [30, 23 + r * 7.6, 40, 4.6, 0], [74, 23 + r * 7.6, 20, 4.6, r === 2 ? 3 : 1]])] },
    { name: 'Workflow automation', b: [
      ...five.map(r => [5, 8 + r * 10.2, 22, 7.8, r ? 0 : 3]), ...five.slice(1).map(r => [32, -5 + r * 13, 24, 9, 2]),
      [61, 8, 34, 11, 0], [66, 22, 29, 10, 1], [61, 35, 34, 9, 0], [61, 47, 20, 10, 1], [84, 47, 11, 10, 2]] },
    { name: 'Field dashboard', b: [
      ...five.slice(0, 4).map(i => [5 + i * 23.3, 7, 20, 12, i === 1 ? 1 : 0]), ...bars.map((h, i) => [6 + i * 6.6, 57 - h, 4.8, h, i === 6 ? 1 : 2]),
      ...five.map(r => [64, 24 + r * 6.8, 31, 4.6, 0])] },
    { name: 'Your next product', phone: true, b: [
      [39, 7, 22, 4, 0], [39, 14, 22, 13, 1], [39, 30, 10, 8, 2], [51, 30, 10, 8, 2], [39, 41, 22, 3.4, 0], [39, 46.4, 22, 3.4, 0],
      ...five.slice(0, 4).map(i => [39 + i * 6, 53, 4, 4, i ? 2 : 1])] }
  ];
  const M = Math.max(...P.map(p => p.b.length)), T = [1.5, 3.8, 3, 1.5]; // gather, build, hold, release (seconds)
  let W = 0, H = 0, gate = 0, S = 30, sc = 1, ox = 0, oy = 0, loose = [], work = [], now = 0, phase = 2, at = 0, raf = 0, seen = true, last = 0, step = -1;
  const mouse = { x: -999, y: -999 }, rnd = (a, b) => a + Math.random() * (b - a);
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2;
  const need = () => ({ x: rnd(S, gate - S), y: rnd(S * .7, H - S * 1.2), vx: rnd(-.3, .3), vy: rnd(-.3, .3), a: rnd(-.5, .5), va: rnd(-.004, .004), k: Math.floor(rnd(0, 5)), z: rnd(.8, 1.2) });

  function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return;
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    gate = W * (W < 700 ? .38 : .46); S = W < 700 ? 22 : 34;
    const pad = Math.max(W * .05, 18), rw = W - gate - pad - (W < 700 ? 16 : 50), rh = H - 64;
    sc = Math.min(rw / 100, rh / 62); ox = W - pad - rw + (rw - 100 * sc) / 2; oy = 10 + (rh - 62 * sc) / 2;
    loose = Array.from({ length: W < 700 ? 13 : 42 }, need); work = Array.from({ length: M }, need); draw();
  }
  function drift(b) {
    const dx = b.x - mouse.x, dy = b.y - mouse.y, q = dx * dx + dy * dy;
    if (q < 12000) { const f = (1 - q / 12000) / (Math.sqrt(q) || 1); b.vx += dx * f; b.vy += dy * f; }
    b.vx = b.vx * .98 + rnd(-.02, .02); b.vy = b.vy * .98 + rnd(-.02, .02); b.x += b.vx; b.y += b.vy; b.a += b.va;
    if (b.x < S * .7) b.vx += .06; if (b.x > gate - S * .8) b.vx -= .06 + (b.x - gate + S * .8) * .02;
    if (b.y < S * .7) b.vy += .06; if (b.y > H - S) b.vy -= .06;
  }
  function tick(dt) {
    at += dt;
    if (at > T[phase]) { at = 0; phase = (phase + 1) % 4; if (phase === 0) { now = (now + 1) % P.length; $('prodName').textContent = P[now].name; } }
    loose.forEach(drift); work.forEach(drift);
    const s = phase === 0 ? 0 : phase === 1 ? 1 + Math.min(2, Math.floor(at / T[1] * 3)) : phase === 2 ? 4 : 0;
    if (s !== step) { step = s; [...$('steps').children].forEach((li, i) => li.classList.toggle('on', i === s)); }
  }
  function icon(k, s) { // speech, envelope, list, chart, question
    cx.fillStyle = '#fff'; cx.strokeStyle = INK; cx.lineWidth = s * .07; cx.lineCap = cx.lineJoin = 'round';
    const h = s * .76; cx.beginPath(); cx.roundRect(-s / 2, -h / 2, s, h, s * .16); cx.fill();
    if (k === 0) { cx.beginPath(); cx.moveTo(-s * .25, h * .4); cx.lineTo(-s * .3, h * .8); cx.lineTo(s * .05, h * .4); cx.fill(); }
    cx.beginPath();
    if (k === 0) { cx.moveTo(-s * .28, -h * .14); cx.lineTo(s * .28, -h * .14); cx.moveTo(-s * .28, h * .14); cx.lineTo(s * .08, h * .14); }
    if (k === 1) { cx.moveTo(-s * .42, -h * .36); cx.lineTo(0, h * .1); cx.lineTo(s * .42, -h * .36); }
    if (k === 2) for (const y of [-.22, 0, .22]) { cx.moveTo(-s * .3, h * y); cx.lineTo(-s * .26, h * y); cx.moveTo(-s * .12, h * y); cx.lineTo(s * .3, h * y); }
    if (k === 3) { cx.moveTo(-s * .24, h * .26); cx.lineTo(-s * .24, 0); cx.moveTo(0, h * .26); cx.lineTo(0, -h * .24); cx.moveTo(s * .24, h * .26); cx.lineTo(s * .24, -h * .1); }
    if (k === 4) { cx.arc(0, -h * .1, s * .13, Math.PI, Math.PI * 2.4); cx.lineTo(0, h * .12); cx.moveTo(0, h * .29); cx.lineTo(0, h * .3); }
    cx.stroke();
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    const p = P[now], on = phase === 0 ? 0 : phase === 1 ? Math.min(1, at / .7) : phase === 2 ? 1 : Math.max(0, 1 - at / .7);
    cx.globalAlpha = on; cx.strokeStyle = '#fff'; cx.lineWidth = 2.5; cx.fillStyle = '#ffffff1a';
    const f = p.phone ? [35.5, 1, 29, 60] : [1, 1, 98, 60];
    cx.beginPath(); cx.roundRect(ox + f[0] * sc, oy + f[1] * sc, f[2] * sc, f[3] * sc, (p.phone ? 4 : 2) * sc); cx.fill(); cx.stroke();
    cx.globalAlpha = 1; cx.fillStyle = '#dcc9ae'; cx.fillRect(gate - 2, 0, 4, H);
    for (const b of loose) { cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.scale(b.z, b.z); cx.globalAlpha = .5 + (b.z - .8); icon(b.k, S); cx.restore(); }
    work.forEach((b, i) => {
      const t = p.b[i], d = i / p.b.length;
      let e = 0;
      if (t) e = phase === 0 ? 0 : phase === 1 ? ease(Math.max(0, Math.min(1, (at / T[1] - d * .66) / .34))) : phase === 2 ? 1 : 1 - ease(Math.max(0, Math.min(1, (at / T[3] - d * .4) / .6)));
      cx.save(); cx.globalAlpha = 1;
      if (e <= 0) { cx.translate(b.x, b.y); cx.rotate(b.a); cx.scale(b.z, b.z); icon(b.k, S); cx.restore(); return; }
      const w = t[2] * sc, h = t[3] * sc, x1 = ox + t[0] * sc + w / 2, y1 = oy + t[1] * sc + h / 2;
      const cw = S + (w - S) * e, ch = S * .76 + (h - S * .76) * e;
      cx.translate(b.x + (x1 - b.x) * e, b.y + (y1 - b.y) * e - Math.sin(e * Math.PI) * 26); cx.rotate(b.a * (1 - e));
      cx.fillStyle = e > .45 ? C[t[4]] : '#fff'; cx.beginPath(); cx.roundRect(-cw / 2, -ch / 2, cw, ch, Math.min(5, ch / 2)); cx.fill();
      cx.restore();
    });
  }
  function loop(t) {
    raf = 0; if (!seen || document.hidden) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t; tick(dt); draw(); raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!calm && !raf) raf = requestAnimationFrame(loop); };
  const sizeWatch = new ResizeObserver(size); sizeWatch.observe(cv);
  const seenWatch = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); }); seenWatch.observe(cv);
  document.addEventListener('visibilitychange', wake);
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  cv.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  size(); wake();
}

/* ---------- Three readers ---------- */
{
  const R = [
    [['Role', 'Product Manager. Currently AVP, Product Development, Securities Services at J.P. Morgan.'],
     ['Experience', '9+ years: product, business analysis and software engineering, across custody, lending and government.'],
     ['Location', 'Bengaluru, India.'],
     ['Certification', 'Professional Scrum Product Owner I (PSPO I), Scrum.org.'],
     ['Contact', '<a href="tel:+917889600611">+91 78896 00611</a><br><a href="mailto:sanna.esd@gmail.com">sanna.esd@gmail.com</a>'],
     ['Next step', '<a href="Sanna_Syed_Resume.pdf" target="_blank" rel="noopener">Open my résumé</a> or <a href="#match">check me against your job description</a>.']],
    [['I find the real problem first', 'I learn how people work before I suggest a product.', 'mapped how five lending teams ran their day in Outlook before designing their workflow.'],
     ['I decide what not to build', 'Scope is a choice. Each item needs a reason to be there.', 'moved only data with a confirmed business use, not a copy of everything.'],
     ['I write it so others can build it', 'Clear requirements, user stories and acceptance criteria.', 'BRDs and PRDs signed off jointly with the product lead and tech lead.'],
     ['I bring people along', 'Operations, technology, leadership and users each need a different conversation.', 'worked with several product managers at a bank, and reported weekly to a state Mission Director.'],
     ['I agree what success looks like', 'A launch is not a result. I pick the measure and check it.', 'straight-through processing had to stay level after each migration, and it did.'],
     ['I learn new domains', 'The method stays the same when the business changes.', 'factoring, rural livelihoods, commercial lending, then securities settlement.']],
    [['You get requirements you can build from', 'Process maps, validation rules and acceptance criteria, not one-line requests.', 'BPMN workflows with dynamic forms and rules.'],
     ['I bring you in early', 'Feasibility is part of discovery, not a surprise later.', 'worked through feasibility with tech leads on a low-code workflow platform.'],
     ['I look at the data myself', 'I check the facts before I raise a question.', 'studied account data field by field, with automated Alteryx flows.'],
     ['I plan the release with you', 'Order, risk, testing and go-live readiness are my job too.', 'owned sequencing and go-live readiness for 18 migrations.'],
     ['I have been an engineer', 'I know what a late change costs.', 'three and a half years building and integrating software for Royal Bank of Canada and GE Capital.'],
     ['I automate my own admin', 'Tickets should not wait for me to type them.', 'AI connected to Jira through MCP creates epics and stories. <a href="#ai">See how</a>.']]
  ];
  const tabs = [0, 1, 2].map(i => $('r' + i));
  const show = i => {
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; });
    $('readerPanel').setAttribute('aria-labelledby', 'r' + i);
    $('readerPanel').innerHTML = '<div class="answers">' + R[i].map(([a, b, c]) => `<div><b>${a}</b>${b}${c ? `<p class="eg"><span>For example:</span> ${c}</p>` : ''}</div>`).join('') + '</div>';
  };
  tabs.forEach((t, i) => {
    t.onclick = () => show(i);
    t.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 2 : 0; if (d) { const n = (i + d) % 3; show(n); tabs[n].focus(); } };
  });
  show(0);
}

/* ---------- One trade, five steps ---------- */
{
  const J = [
    ['Trade', 'An investor buys shares', 'A pension fund agrees to buy 100 shares through its broker. At this point it is only a promise. No shares and no cash have moved.'],
    ['Instruction', 'The investor tells the bank', 'The investor sends the bank a message over SWIFT, the secure network banks use: receive these shares, and pay this amount.'],
    ['Validation', 'The bank checks the details', 'Is this a broker we know? Are the details complete? On the new platform, broker details are checked as soon as the instruction arrives, so problems show up early.', 'This is the part I led: 18 migrations of broker checks.'],
    ['Processing', 'Both sides are matched', 'The bank compares the instruction with what the seller\'s side has sent. If they agree, the trade is ready to settle.'],
    ['Settlement', 'Shares and cash change hands', 'The exchange happens at DTC for most US shares, or through Fedwire for US government bonds. When nobody had to step in, that is straight-through processing.']
  ];
  const K = [['Agreed with', 'Broker (sample)'], ['Shares', '100'], ['Broker details', 'Checked'], ['Seller\'s side', 'Matched'], ['Shares and cash', 'Exchanged']];
  let i = 2, timer = 0;
  $('jSteps').innerHTML = J.map((s, n) => `<button data-n="${n}"><i></i>${s[0]}</button>`).join('');
  const show = n => {
    i = n;
    [...$('jSteps').children].forEach((b, m) => { b.setAttribute('aria-pressed', m === n); b.classList.toggle('past', m < n); });
    $('jText').innerHTML = `<h4>${J[n][1]}</h4><p>${J[n][2]}</p>${J[n][3] ? `<p class="mine">${J[n][3]}</p>` : ''}`;
    $('ticket').innerHTML = `<b>${n === 4 ? 'Settled' : 'Buy 100 shares'}</b>` + K.map((k, m) => `<div class="${m <= n ? 'ok' : ''} ${m === n ? 'now' : ''}"><span>${k[0]}</span><em>${m <= n ? k[1] : 'Waiting'}</em></div>`).join('');
    $('ticket').classList.toggle('done', n === 4);
  };
  $('jSteps').onclick = e => { const b = e.target.closest('button'); if (b) { clearInterval(timer); show(+b.dataset.n); } };
  $('jPlay').onclick = () => { clearInterval(timer); show(0); timer = setInterval(() => { if (i >= 4) { clearInterval(timer); return; } show(i + 1); }, 3200); };
  show(2);
}

/* ---------- Shared mailbox against WorkAssist ---------- */
{
  const F = {
    Flow: ['Borrower', 'Facility', 'Request type', 'Amount', 'Value date'],
    Structured: ['Deal name', 'Tranche', 'Request type', 'Agent', 'Notice date'],
    CRE: ['Property', 'Borrower', 'Request type', 'Reserve account', 'Draw amount'],
    Collateral: ['Collateral ID', 'Asset type', 'Document', 'Lien status', 'Expiry date'],
    Specialty: ['Client', 'Programme', 'Request type', 'Batch', 'Due date']
  };
  const mk = (id, team, from, subject, body, vals, sla, age, extra) => ({ id, team, from, subject, sla, age, vals, done: false, log: [], thread: [{ who: from, text: body }, ...(extra || [])] });
  const cases = [
    mk(1041, 'Flow', 'Maple Foods', 'Drawdown request', 'Please process our drawdown for Thursday. Notice attached.', ['Maple Foods', 'Term loan A', 'Drawdown', '$2,400,000', 'Thursday'], 1, 1, [{ who: 'Maple Foods', text: 'Following up on this. Has anyone picked it up?' }]),
    mk(1042, 'CRE', 'Harbour Point', 'Reserve release for roof repair', 'Invoices are attached for the roof repair. Please release the reserve.', ['Harbour Point', 'HP Holdings', 'Reserve release', 'Repairs', '$180,000'], 2, 1),
    mk(1043, 'Collateral', 'Northgate Motors', 'Insurance certificate renewed', 'Our new insurance certificate is attached. The old one expires soon.', ['C-2210', 'Equipment', 'Insurance certificate', 'Active', '30 days'], 2, 0),
    mk(1044, 'Structured', 'Alder Agency', 'Rate notice for tranche B', 'Please confirm the rate set for tranche B.', ['Project Alder', 'Tranche B', 'Rate notice', 'Alder Agency', 'Monday'], 1, 0)
  ];
  const queue = [
    () => mk(0, 'Specialty', 'Juniper Supply', 'Invoice batch for funding', 'This month\'s invoice batch is attached for funding.', ['Juniper Supply', 'Receivables', 'Funding', 'Batch 14', 'Friday'], 1, 0),
    () => mk(0, 'Flow', 'Cedar Mills', 'Change of payment date', 'Can we move the payment to the last working day?', ['Cedar Mills', 'Revolver', 'Date change', '$650,000', 'Month end'], 2, 0),
    () => mk(0, 'Structured', 'Birch Partners', 'Fee query', 'We do not recognise the agency fee on the latest notice.', ['Project Birch', 'Tranche A', 'Query', 'Birch Partners', 'Wednesday'], 1, 0),
    () => mk(0, 'CRE', 'Lakeside Offices', 'Tenant change', 'A new tenant has signed. The lease is attached.', ['Lakeside Offices', 'LS Realty', 'Lease update', 'None', 'None'], 2, 0)
  ];
  let mode = 'old', open = 1041, day = 1, added = 0, gone = new Set(), seen = new Set(['1041-0', '1042-0']), sel = '1041-1';
  const late = c => !c.done && c.age >= c.sla;
  const say = (t, bad) => { $('appMsg').textContent = t; $('appMsg').classList.toggle('bad', !!bad); };

  function pill(c) {
    if (c.done) return '<span class="pill done">Closed</span>';
    if (late(c)) return '<span class="pill late">Past SLA</span>';
    const n = c.sla - c.age; return `<span class="pill">${n} day${n > 1 ? 's' : ''} left</span>`;
  }
  function draw() {
    $('day').textContent = 'Day ' + day;
    $('modeOld').setAttribute('aria-pressed', mode === 'old'); $('modeNew').setAttribute('aria-pressed', mode === 'new');
    if (mode === 'old') {
      const rows = [];
      cases.forEach(c => c.thread.forEach((m, i) => { const k = c.id + '-' + i; if (!gone.has(k)) rows.push({ k, who: m.who, s: (i ? 'RE: ' : '') + c.subject, t: m.text, }); }));
      rows.reverse(); const r = rows.find(x => x.k === sel) || rows[0]; if (r) sel = r.k;
      const ini = w => w.split(' ').map(x => x[0]).join('').slice(0, 2);
      $('appBody').innerHTML = `<div class="olk">
        <div class="folders"><b>Loan servicing</b><span class="on">Inbox <em>${rows.length}</em></span><span>Drafts</span><span>Sent items</span><span>Deleted items</span><small>A shared mailbox. Everyone on the team opens the same inbox.</small></div>
        <div class="list"><h4>Inbox</h4>${rows.map(x => `<button data-mail="${x.k}" aria-current="${r === x}" class="${seen.has(x.k) ? '' : 'unread'}"><i>${esc(ini(x.who))}</i><span><b>${esc(x.who)}</b><u>${esc(x.s)}</u><small>${esc(x.t)}</small></span></button>`).join('')}</div>
        <div class="read">${r ? `<div class="tools"><button data-del="${r.k}">Delete</button><button data-seen="${r.k}">${seen.has(r.k) ? 'Mark as unread' : 'Mark as read'}</button></div><h4>${esc(r.s)}</h4><div class="from"><i>${esc(ini(r.who))}</i><span><b>${esc(r.who)}</b><small>To: Loan servicing</small></span></div><p>${esc(r.t)}</p>` : '<p>Nothing left. Nobody can tell what was here.</p>'}</div></div>`;
      return;
    }
    const c = cases.find(x => x.id === open), old = document.querySelector('.cases'), top = old ? old.scrollTop : 0;
    const list = [...cases].sort((a, b) => a.done - b.done || late(b) - late(a) || (a.sla - a.age) - (b.sla - b.age));
    $('appBody').innerHTML = `<div class="desk">
      <div class="cases">${list.map(x => `<button data-open="${x.id}" aria-current="${x.id === open}"><b>${esc(x.subject)}</b><small>${x.id}, ${x.team}</small><br>${pill(x)}</button>`).join('')}</div>
      <div class="fields"><h4>${c.team} fields</h4>${F[c.team].map((f, i) => `<label for="f${i}">${f}<input id="f${i}" data-f="${i}" value="${esc(c.vals[i])}"></label>`).join('')}</div>
      <div class="thread"><h4>${esc(c.subject)}</h4>
        ${c.thread.map(m => `<div class="bubble ${m.me ? 'me' : ''}"><small>${esc(m.who)}</small>${esc(m.text)}</div>`).join('')}
        ${c.log.length ? `<p class="fine">History: ${c.log.map(esc).join('. ')}.</p>` : ''}
        <div class="reply"><label for="replyBox">Reply without leaving the case</label><textarea id="replyBox" rows="2"></textarea>
        <p class="actions"><button class="btn small blue" data-act="send">Send reply</button><button class="btn small line-d" data-act="close">${c.done ? 'Reopen' : 'Close case'}</button><button class="btn small line-d" data-act="del">Delete email</button></p></div>
      </div></div>`;
    document.querySelector('.cases').scrollTop = top;
  }

  $('app').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const c = cases.find(x => x.id === open);
    if (b.id === 'modeOld') { mode = 'old'; say('One inbox, many people. Can you tell who is handling what, or what is late?'); }
    else if (b.id === 'modeNew') {
      mode = 'new'; const n = cases.filter(late).length;
      say(gone.size ? `The ${gone.size > 1 ? gone.size + ' emails' : 'email'} you deleted from the mailbox would still be here, inside ${gone.size > 1 ? 'their cases' : 'its case'}.` : `Same emails, now cases. ${n} ${n === 1 ? 'is' : 'are'} past SLA and marked in red.`);
    }
    else if (b.id === 'nextDay') {
      day++; cases.forEach(x => { if (!x.done) x.age++; }); const n = cases.filter(late).length;
      if (mode === 'old') say(`A day has passed. ${n} of these requests ${n === 1 ? 'is' : 'are'} late, but the mailbox does not show which.`, true);
      else say(n ? `${n} case${n > 1 ? 's' : ''} past SLA, marked in red at the top of the list.` : 'Nothing is late.', n > 0);
    }
    else if (b.id === 'addMail') {
      if (cases.length > 14) { say('That is enough email for one day. Try closing some cases.'); return; }
      const n = queue[added % queue.length](); n.id = 1045 + added++; cases.push(n);
      if (mode === 'new') { open = n.id; say(`The email became case ${n.id}, with ${n.team} fields and a ${n.sla}-day SLA.`); }
      else say(`An email from ${n.from} arrived. Has anyone picked it up? The mailbox does not say.`);
    }
    else if (b.dataset.del) { gone.add(b.dataset.del); sel = ''; say('Deleted. No record of who did it, or that it ever arrived.', true); }
    else if (b.dataset.mail) { sel = b.dataset.mail; seen.add(sel); say('Opened. Nobody else can see that you are looking at it.'); }
    else if (b.dataset.seen) { const k = b.dataset.seen; if (seen.has(k)) seen.delete(k); else seen.add(k); say('Changed for the whole team, with no sign that it was you.', true); }
    else if (b.dataset.open) { open = +b.dataset.open; const o = cases.find(x => x.id === open); say(`${o.team} case. The fields on the left change by team, the workflow stays the same.`); }
    else if (b.dataset.act === 'send') {
      const t = $('replyBox').value.trim(); if (!t) { say('Type a reply first.'); $('replyBox').focus(); return; }
      c.thread.push({ who: 'You', text: t, me: true }); c.log.push('Reply sent on day ' + day); say('Reply sent, and kept with the case.');
    }
    else if (b.dataset.act === 'close') { c.done = !c.done; c.log.push((c.done ? 'Closed' : 'Reopened') + ' on day ' + day); say(c.done ? 'Case closed. Its full history stays.' : 'Case reopened.'); }
    else if (b.dataset.act === 'del') { c.log.push('Delete blocked on day ' + day); say('Emails cannot be deleted here, so the audit trail stays complete.', true); }
    else return;
    const key = b.dataset.mail ? `[data-mail="${b.dataset.mail}"]` : b.dataset.open ? `[data-open="${b.dataset.open}"]` : b.dataset.act ? `[data-act="${b.dataset.act}"]` : '';
    draw(); if (key) { const n = $('app').querySelector(key); if (n) n.focus({ preventScroll: true }); }
  });
  $('app').addEventListener('input', e => { if (e.target.dataset.f) cases.find(x => x.id === open).vals[e.target.dataset.f] = e.target.value; });
  say('One inbox, many people. Can you tell who is handling what, or what is late?'); draw();
}

/* ---------- 18 migrations ---------- */
{
  const N = 18, r = $('mig'); let timer = 0;
  $('oldTiles').innerHTML = $('newTiles').innerHTML = '<i></i>'.repeat(N);
  const set = n => {
    r.value = n; $('migN').textContent = n; $('stpDot').style.left = n / N * 100 + '%';
    [...$('oldTiles').children].forEach((t, i) => t.classList.toggle('on', i >= n));
    [...$('newTiles').children].forEach((t, i) => t.classList.toggle('on', i < n));
  };
  const play = () => { clearInterval(timer); if (calm) { set(N); return; } let n = 0; set(0); timer = setInterval(() => { set(++n); if (n >= N) clearInterval(timer); }, 210); };
  r.oninput = () => { clearInterval(timer); set(+r.value); };
  $('migPlay').onclick = play; set(N);
  const once = new IntersectionObserver(e => { if (e[0].isIntersecting) { once.disconnect(); if (!calm) play(); } }, { threshold: .6 });
  once.observe(document.querySelector('.mig-pic'));
}

/* ---------- Move the attribute or not ---------- */
{
  const a = [true, false, true], b = [...document.querySelectorAll('[data-q]')];
  const show = () => {
    b.forEach((x, i) => { x.textContent = a[i] ? 'Yes' : 'No'; x.setAttribute('aria-pressed', a[i]); });
    const v = a[1] ? (a[2] ? ['Move it', 'There is a confirmed need, today and later.'] : ['Question it', 'The need is real but temporary. Agree how long it lasts before building for it.'])
      : a[0] ? ['Do not move it yet', 'Being used is not the same as being needed. Find out who relies on it and why.']
      : ['Leave it behind', 'No use and no confirmed need. Do not carry it into the new platform.'];
    $('verdict').innerHTML = `<b>${v[0]}</b>${v[1]}`;
  };
  b.forEach((x, i) => x.onclick = () => { a[i] = !a[i]; show(); }); show();
}

/* ---------- Requirement to Jira ---------- */
{
  const J = [
    ['Check broker details on arrival', 'Check the broker details as soon as a settlement instruction arrives, so problems surface before processing starts.', [
      ['epic', 'Epic', 'Broker validation on instruction arrival', ''],
      ['', 'Story', 'Validate broker details on receipt', 'Given an instruction arrives, when its broker details do not match reference data, then it is flagged before processing.'],
      ['', 'Story', 'Show the reason for a failed check', 'Given a check fails, when an analyst opens the instruction, then the failing field and reason are shown.'],
      ['', 'Deliverable', 'Before-and-after comparison report', 'Shows that the new check catches everything the old one did.']]],
    ['Show cases past their SLA', 'Users need to see at a glance which cases have gone past their SLA, without opening each one.', [
      ['epic', 'Epic', 'SLA visibility on the case dashboard', ''],
      ['', 'Story', 'Turn a case red after its SLA', 'Given a case is open, when its SLA passes, then it shows in red on the dashboard.'],
      ['', 'Story', 'Sort late cases to the top', 'Given some cases are late, when the dashboard loads, then they are listed first.'],
      ['', 'Deliverable', 'SLA rules by team', 'The agreed time limit for each request type.']]],
    ['Track a refund (online shop)', 'Shoppers keep calling to ask where their refund is. They should be able to see it for themselves.', [
      ['epic', 'Epic', 'Refund tracking for shoppers', ''],
      ['', 'Story', 'Show refund status on the order page', 'Given a refund has started, when the shopper opens the order, then the current step and expected date are shown.'],
      ['', 'Story', 'Tell the shopper when it is paid', 'Given a refund is paid, when the bank confirms it, then the shopper gets a message.'],
      ['', 'Deliverable', 'Baseline of refund calls', 'How many calls come in before launch, to compare with after.']]]
  ];
  $('req').innerHTML = J.map((j, i) => `<option value="${i}">${j[0]}</option>`).join('');
  const board = $('board'), link = document.querySelector('.ai-link');
  const fill = run => {
    const j = J[$('req').value]; $('reqText').textContent = j[1];
    board.classList.remove('run'); link.classList.remove('run');
    board.innerHTML = j[2].map(([c, t, h, d], i) => `<div class="item ${c}" style="--i:${i}"><small>${t}</small><b>${h}</b>${d}</div>`).join('');
    if (run) { void board.offsetWidth; board.classList.add('run'); link.classList.add('run'); }
  };
  $('req').onchange = () => fill(true); $('aiRun').onclick = () => fill(true); fill(false);
}

/* ---------- Self-Help Group view ---------- */
{
  const G = [
    ['Chinar group (sample)', ['12 women', '7 of 12', '₹48,000 a year', 'Walnut trees, weekly market', 'Bank loan for a shared store']],
    ['Lotus group (sample)', ['10 women', '4 of 10', '₹62,000 a year', 'Lake access, embroidery skills', 'Bank loan for materials']],
    ['Saffron group (sample)', ['15 women', '9 of 15', '₹39,000 a year', 'Farm land, cold storage nearby', 'Training, then a loan']]
  ];
  const L = ['Members', 'Below poverty line', 'Average livelihood income', 'Local resources', 'Support to plan'];
  $('shgPick').innerHTML = G.map((g, i) => `<option value="${i}">${g[0]}</option>`).join('');
  const show = () => { $('shgData').innerHTML = G[$('shgPick').value][1].map((v, i) => `<div><dt>${L[i]}</dt><dd>${v}</dd></div>`).join(''); };
  $('shgPick').onchange = show; show();
}

/* ---------- 3 seconds against 2 hours ---------- */
{
  const btn = $('raceGo');
  btn.onclick = () => {
    btn.disabled = true; const t0 = performance.now();
    const tick = () => {
      const s = Math.min(3, (performance.now() - t0) / 1000);
      $('laneA').style.width = s / 3 * 100 + '%'; $('laneB').style.width = s / 7200 * 100 + '%';
      $('txtA').textContent = s < 3 ? s.toFixed(1) + ' seconds' : 'Done in 3 seconds';
      $('txtB').textContent = s < 3 ? 'Opening the first files' : 'After those 3 seconds: 0.04% done. 1 hour, 59 minutes and 57 seconds to go';
      if (s < 3) requestAnimationFrame(tick); else { btn.disabled = false; btn.textContent = 'Run it again'; }
    };
    tick();
  };
}

/* ---------- Job description matcher ---------- */
{
  const S = [
    ['Product strategy and roadmap', /roadmap|product (strategy|vision)/i, 'Own scope and sequencing for broker validation migrations. Set requirements for Aurora Studio from user feedback, process analysis and market research.'],
    ['Product discovery', /discovery|user research|customer (needs|research|insight)|user needs/i, 'Mapped how five lending teams worked in Outlook before designing WorkAssist.'],
    ['BRDs, PRDs and requirements', /\bbrds?\b|\bprds?\b|requirement/i, 'Wrote the BRDs and PRDs for legacy settlement controls, signed off jointly with the product lead and tech lead.'],
    ['User stories and backlog', /user stor|backlog|acceptance criteria|epics?\b/i, 'Wrote user stories and acceptance criteria for Aurora. Now creates epics and stories in Jira with AI through MCP.'],
    ['Prioritization', /prioriti[sz]/i, 'Value-based prioritization on Aurora. Separated urgent security data fixes from a longer backfill in custody.'],
    ['Scrum and agile', /\bagile\b|\bscrum\b|sprint/i, 'PSPO I certified. Ran sprint ceremonies on Aurora, and daily scrums at JKSRLM and iGATE.'],
    ['Stakeholder management', /stakeholder|cross[- ]functional/i, 'Work with Operations, Technology and other product managers. Reported weekly to a State Project Manager and Mission Director.'],
    ['Legacy modernization', /legacy|moderni[sz]|transformation/i, 'Lead the reference data and legacy control scope in moving US custody settlement off a mainframe.'],
    ['Data migration', /migrat/i, 'Led 18 migrations of broker validation and enrichment, with STP held level.'],
    ['Process improvement and mapping', /process (re-?engineering|improvement|mapping|design|optimi[sz]ation)|\bbpmn?\b|as-is|operational efficiency/i, 'As-is and to-be mapping in BPMN for five lending verticals, and for JKSRLM.'],
    ['Workflow and automation', /workflow|automat|camunda|low[- ]code/i, 'Camunda BPMN workflows, dynamic forms and validation rules on Aurora, a Workflow-as-a-Service platform.'],
    ['SaaS and platform products', /\bsaas\b|platform/i, 'Aurora: one configurable platform, five lending verticals, 3,000+ users.'],
    ['AI', /\bai\b|artificial intelligence|\bllms?\b|generative|machine learning|\bmcp\b/i, 'Connected AI to Jira through MCP to create epics, stories and deliverables. Use AI to troubleshoot Alteryx flows.'],
    ['Metrics and KPIs', /\bkpis?\b|metrics|\bokrs?\b/i, 'Tracked KPIs and adoption on Aurora. Used STP as the pass mark for custody migrations.'],
    ['Data analysis', /data analy|analytic|alteryx|data[- ]driven/i, 'Attribute-level analysis of account data, with automated Alteryx flows.'],
    ['SQL (basic)', /\bsql\b/i, 'Basic level.'],
    ['Risk and controls', /\brisks?\b|controls?\b|complian|regulat|audit/i, 'Decided which legacy settlement checks to keep, redesign or retire. Aurora keeps a full audit trail for every case.'],
    ['Securities, custody and settlement', /custod|settlement|securities|capital markets|post[- ]trade|\bswift\b/i, 'US custody settlement across DTC and Fedwire at J.P. Morgan since July 2025.'],
    ['Lending and banking', /lending|\bloans?\b|banking|financial services|fintech/i, 'Loan servicing in Commercial Banking, custody at J.P. Morgan, and factoring for GE Capital.'],
    ['Reference data and data quality', /reference data|data quality|master data/i, 'Broker, account and security reference data for the custody transformation.'],
    ['Go-live and releases', /go-?live|release|launch|rollout|roll-out/i, 'Go-live readiness for custody migrations. Production releases and mock runs on Aurora.'],
    ['Testing and UAT', /\buat\b|acceptance testing|quality assurance|\btesting\b/i, 'Wrote the test strategy and coordinated UAT at JKSRLM. Ran UAT to sign-off for GE Capital onboarding.'],
    ['Adoption and user training', /adoption|onboarding|change management|user training/i, 'User education and adoption on Aurora. Client onboarding to Factorlink for GE Capital.'],
    ['UI/UX and Figma', /figma|\bux\b|\bui\b|wireframe|prototyp/i, 'Worked through interface specifications with UI/UX architects on Aurora.'],
    ['Jira and Confluence', /\bjira\b|confluence/i, 'Daily tools, with Jira board management automated through AI.'],
    ['Engineering background', /technical background|engineering background|computer science|engineering degree|technical (skills|understanding)|software (engineer|development)/i, 'Three and a half years as a software engineer, and an M.Tech in Embedded Systems.']
  ];
  const X = [['A/B testing', /a\/b test/i], ['Pricing', /pricing/i], ['P&L ownership', /p&l|profit and loss/i], ['Growth marketing', /growth (marketing|hacking)|\bseo\b/i], ['People management', /people manage|direct reports|manage a team/i], ['Python', /\bpython\b/i], ['Tableau or Power BI', /tableau|power bi/i], ['Mobile apps', /mobile app|\bios\b|\bandroid\b/i], ['Payments', /\bpayments?\b/i], ['Cloud platforms', /\baws\b|\bazure\b|\bgcp\b/i], ['CSPO or SAFe certification', /\bcspo\b|\bsafe\b(?= (agile|cert|frame|po))|\bpopm\b/i]];
  const sample = 'Senior Product Manager, Workflow Platform\n\nYou will own the roadmap for our B2B SaaS workflow platform and lead the move from a legacy system. You will run discovery with operations users, write PRDs and user stories, and prioritize the backlog with engineering in an agile team. You will define KPIs, manage risk and controls, and drive adoption after launch.\n\nExperience with AI automation and financial services is a plus. A/B testing experience is useful.';
  const run = () => {
    const t = $('jd').value.trim(), out = $('jdOut');
    if (!t) { out.innerHTML = '<h3>Your result will appear here</h3><p>Paste a job description on the left, then press Check the fit.</p>'; return; }
    const hit = S.filter(s => s[1].test(t)), miss = X.filter(x => x[1].test(t)), all = hit.length + miss.length;
    out.innerHTML = (t === sample ? '<p class="note">This is an example, using a sample job description. Clear it and paste your own.</p>' : '')
      + (hit.length ? `<h3>${hit.length} of the ${all} skills it found are in my experience</h3><div class="meter"><i style="width:${hit.length / all * 100}%"></i></div><ul>${hit.map(h => `<li><b>${h[0]}</b><span>${h[2]}</span></li>`).join('')}</ul>` : '<h3>No clear matches found</h3><p>This looks for product, transformation and finance skills. Try pasting the full requirements section.</p>')
      + (miss.length ? `<p><b>Not on my rÃ©sumÃ©:</b> ${miss.map(m => m[0]).join(', ')}. Please ask me about ${miss.length > 1 ? 'these' : 'this'}.</p>` : '')
      + '<p class="fine">It looks for keywords, so read it as a starting point and not a score.</p>';
  };
  $('jdGo').onclick = run; $('jdClear').onclick = () => { $('jd').value = ''; run(); $('jd').focus(); };
  $('jd').value = sample; run();
}
/* ---------- Skills wall ---------- */
{
  // S = trade settlement, A = workflow automation, J = JKSRLM, I = iGATE
  const N = { S: 'Trade settlement', A: 'Workflow automation', J: 'Rural livelihoods', I: 'Software engineering' };
  const K = {
    'Product': [['Product strategy', 'A'], ['Roadmapping', 'A'], ['Discovery', 'A'], ['MVP to enterprise rollout', 'A'], ['BRDs and PRDs', 'S'], ['Prioritization', 'SA'], ['Stakeholder management', 'SAJ'], ['KPI tracking', 'A'], ['User adoption', 'A']],
    'Transformation': [['Legacy modernization', 'S'], ['Process re-engineering', 'A'], ['As-is and to-be mapping', 'AJ'], ['Data migration', 'S'], ['Control rationalization', 'S'], ['Go-live readiness', 'S']],
    'AI and automation': [['Jira automation through MCP', 'S'], ['AI-assisted stories', 'S'], ['AI for data flows', 'S'], ['Workflow automation', 'A']],
    'Agile delivery': [['Scrum', 'AJI'], ['Backlog management', 'A'], ['Sprint planning', 'A'], ['User stories', 'SA'], ['Release management', 'A'], ['Demos', 'A'], ['Retrospectives', 'A']],
    'Tools': [['Jira', 'S'], ['Confluence', 'S'], ['Figma', ''], ['Camunda BPMN', 'A'], ['MS Visio', 'J'], ['Alteryx', 'S'], ['Excel macros', 'JI'], ['SQL (basic)', ''], ['UNIX scripting', 'I'], ['UAT and regression testing', 'JI']],
    'Domain': [['Custody', 'S'], ['US settlement', 'S'], ['SWIFT', 'S'], ['Reference data', 'S'], ['Straight-through processing', 'S'], ['Commercial lending', 'A'], ['Loan servicing', 'A'], ['Factoring', 'I']]
  };
  let cur = '', timer = 0;
  $('skillSeg').innerHTML = `<button data-p="">All skills</button>` + Object.entries(N).map(([k, v]) => `<button data-p="${k}">${v}</button>`).join('');
  $('skillWall').innerHTML = Object.entries(K).map(([g, a]) => `<div class="row"><h3>${g}</h3><p>${a.map(([s, p]) => `<button data-s="${s}" data-in="${p}">${s}</button>`).join('')}</p></div>`).join('');
  const words = [...$('skillWall').querySelectorAll('button')];
  const show = p => {
    cur = p; let n = 0;
    [...$('skillSeg').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p));
    words.forEach((w, i) => { const on = !!p && w.dataset.in.includes(p); n += on; w.classList.toggle('lit', on); w.classList.toggle('dim', !!p && !on); w.classList.remove('pick'); w.style.transitionDelay = i * 9 + 'ms'; });
    $('skillMsg').textContent = p ? `${N[p]}: ${n} of ${words.length} skills lit up.` : `${words.length} skills. Choose a project to light up the ones I used there, or press any skill.`;
  };
  const stop = () => { clearInterval(timer); timer = 0; once.disconnect(); };
  $('skillSeg').onclick = e => { const b = e.target.closest('button'); if (b) { stop(); show(b.dataset.p); } };
  $('skillWall').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; stop(); show('');
    b.classList.add('pick'); const u = [...b.dataset.in].map(k => N[k]);
    $('skillMsg').textContent = `${b.dataset.s}: ` + (u.length ? 'used in ' + u.join(', ') + '.' : 'part of my general toolkit.');
  };
  show('');
  const once = new IntersectionObserver(e => {
    if (!e[0].isIntersecting) return; once.disconnect(); if (calm) return;
    const order = ['S', 'A', 'J', 'I', '']; let i = 0;
    show(order[0]); timer = setInterval(() => { show(order[++i]); if (i === order.length - 1) stop(); }, 2600);
  }, { threshold: .35 });
  once.observe($('skillWall'));
}
/* ---------- Copy email ---------- */
$('copyMail').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('sanna.esd@gmail.com'); b.textContent = 'Copied'; }
  catch { b.textContent = 'Press and hold the address to copy'; }
  setTimeout(() => { b.textContent = 'Copy email'; }, 2200);
};
