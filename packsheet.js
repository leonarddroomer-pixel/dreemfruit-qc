/* =====================================================================
   DAILY PACK SHEET + DELECTA PACKING INSTRUCTIONS
   Every morning Leonard or Christiaan picks the cultivar, the markets of the day and which count goes to which market.
   Box, packaging, inside and boxes per pallet come from Master Data – Farm (Pack Specs); every line can be changed.
   The sheet is printed (A4 landscape, usually 6 copies) for the pack line and signed "read & understood".
   Rules and Delecta PIs arrive with 'lists' (APP.lists.pack). Saved sheets: record type 'packsheet'.
   ===================================================================== */
var PK = null;          // draft being made on this device
var PKTAB = 'sheet';    // sheet | pis | specs
var toastPk = '';

(function () {
  var s = document.createElement('style');
  s.textContent =
    '#pkPrint{display:none}' +
    '.pkgrid td{height:46px;font-size:17px}.pkgrid td.on{background:#1f5f2e;color:#fff;font-weight:bold}' +
    '.pkgrid th{font-size:14px}.pkl td{font-size:15px;height:40px;text-align:center}.pkl td.l{text-align:left;padding:2px 6px}' +
    '.pkm-0{background:#e6f0ff}.pkm-1{background:#ffe9e9}.pkm-2{background:#e9f7e9}.pkm-3{background:#f3f3f3}.pkm-4{background:#fff4d6}.pkm-5{background:#efe6ff}' +
    '.k.sel .sub{color:#e5f2e7}' +
    '.pkx{border-collapse:collapse;width:100%;table-layout:auto}.pkx th,.pkx td{border:1px solid #555;padding:5px 4px;font-size:14px;height:auto;text-align:center}.pkx td{cursor:pointer}' +
    '.pkx th.pkmh{font-size:16px;letter-spacing:.5px}.pkx .pkg{border-left:3px solid #111}.pkx td.pkn{background:#e9e7e1;cursor:default}.pkx tr.pkoff td{color:#999}.pkx .pkc{width:48px;font-size:17px}.pkx .pks{width:62px}.pkdd{color:#1f5f2e;font-size:11px}.pkchg{color:#b3261e}' +
    '.pktabs{display:flex;gap:8px;margin-bottom:10px}.pktabs .k{flex:1;height:50px;font-size:17px}' +
    '.pis div{padding:9px 0;border-top:1px solid #eee;font-size:15px}.pis a{color:#1f5f2e;font-weight:bold}' +
    '@media print{@page{size:A4 landscape;margin:9mm}body{background:#fff}.bar,.view,#ov{display:none!important}#pkPrint{display:block}' +
    '#pkPrint .pg{page-break-after:always}#pkPrint .pg:last-child{page-break-after:auto}}' +
    '#pkPrint{font-family:Arial,Helvetica,sans-serif;color:#000}#pkPrint h1{font-size:28px;text-align:left;margin:0 0 6px}' +
    '#pkPrint .ph{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px 18px;font-size:16px;margin:0 0 10px}#pkPrint .ph b{font-size:20px}' +
    '#pkPrint table{width:100%;border-collapse:collapse;table-layout:auto}#pkPrint th,#pkPrint td{border:1px solid #000;padding:9px 5px;font-size:17px;height:auto;text-align:center;cursor:default}' +
    '#pkPrint .pkx th,#pkPrint .pkx td{font-size:13px;padding:7px 3px}#pkPrint .pkx .pkc{font-size:20px}#pkPrint .pkx th.pkmh{font-size:17px}#pkPrint .pkx td.pkn{background:#ddd}#pkPrint *{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '#pkPrint th{background:#e4e4e4}#pkPrint td.c{font-weight:bold;font-size:22px}#pkPrint .pf{display:flex;gap:10px;margin-top:10px;align-items:flex-start}' +
    '#pkPrint .pf table td,#pkPrint .pf table th{font-size:13px;padding:4px}#pkPrint .st{font-size:11px;margin-top:8px;border-top:1px dashed #555;padding-top:5px}';
  document.head.appendChild(s);
  var p = document.createElement('div'); p.id = 'pkPrint'; document.body.appendChild(p);
  var v = document.createElement('div'); v.className = 'view'; v.id = 'v-pk';
  v.innerHTML = '<div class="paper"><h1>Packing instructions</h1><div id="pkBody"></div></div>';
  var before = document.getElementById('v-out'); before.parentNode.insertBefore(v, before);
  var tiles = document.querySelector('#v-home .tiles');
  if (tiles) {
    var b = document.createElement('button'); b.className = 'tile'; b.onclick = function () { openPack(); };
    b.innerHTML = '<b>Packing instructions</b><span>Today\'s pack sheet (counts → markets, print for the line) and the latest Delecta instructions</span>';
    tiles.insertBefore(b, tiles.firstChild);
  }
})();

function pkRules() { var p = APP.lists && APP.lists.pack; return p && p.rules ? p.rules : null; }
function pkPis() { var p = APP.lists && APP.lists.pack; return p && p.pis ? p.pis : []; }
function pkTomorrow() { var d = new Date(); d.setDate(d.getDate() + 1); return iso(d); }
function pkCurPI() { var c = pkPis().filter(function (p) { return p.current; }); return c.length ? c[0] : null; } // newest week first
function pkPiTxt(p) { return p ? 'WK' + p.week + ' V' + p.ver + (p.cult ? ' – ' + p.cult : '') : ''; }
function pkMarketIx(m) { var r = pkRules(); var i = r ? r.markets.indexOf(m) : -1; return i < 0 ? 5 : i % 6; }

function pkBlank() {
  var r = pkRules();
  return { id: uid('PS'), date: iso(), cult: '', block: '', markets: r ? r.markets.slice(0, 1) : [], assign: {}, sel: {}, notes: '', pi: '', saved: false, ver: 1, prev: null, fresh: true };
}
/* drafts from version 9 kept one market per count (a string) – turn them into lists */
function pkFix(X) {
  if (!X) return X;
  X.sel = X.sel || {};
  Object.keys(X.assign || {}).forEach(function (c) { if (typeof X.assign[c] === 'string') X.assign[c] = X.assign[c] ? [X.assign[c]] : []; if (!X.assign[c].length) delete X.assign[c]; });
  if (X.edits) { Object.keys(X.edits).forEach(function (c) { var e = X.edits[c]; if (e && e.market) X.sel[c + '|' + e.market] = { edit: e }; }); delete X.edits; }
  return X;
}
function pkSave() { lsSet('dfqcPack', PK); }
function openPack(tab) {
  if (!needUser()) return;
  if (!PK) PK = pkFix(lsGet('dfqcPack', null)) || pkBlank();
  if (PK.saved && PK.date < iso()) PK = pkBlank();
  if (tab) PKTAB = tab;
  go('pk'); pkDraw();
}

/* ---- spec lookup: every Pack Specs row for this market and count is a choice (cultivar rows first) ---- */
function pkOpts(market, count, cult) {
  var r = pkRules(); if (!r) return [];
  var c = String(cult || '').toLowerCase(), own = [], all = [];
  r.specs.forEach(function (s) {
    if (s.market !== market || String(s.count) !== String(count)) return;
    if (s.cult && s.cult.toLowerCase() === c) own.push(s); else if (!s.cult) all.push(s);
  });
  // a general row with the same box and packaging as a cultivar row is the same choice
  all = all.filter(function (a) { return !own.some(function (o) { return o.box === a.box && o.pack === a.pack; }); });
  return own.concat(all);
}
/* inner packaging choices: the Inside column may list several, split by ";" – the first is the usual one */
function pkSplit(x) { return String(x || '').split(/\s*;\s*/).filter(String); }
function pkInsides(market, count, cult) {
  var r = pkRules(), out = [];
  pkOpts(market, count, cult).forEach(function (o) { pkSplit(o.inside).forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); }); });
  (r ? r.specs : []).forEach(function (o) { if (o.market === market) pkSplit(o.inside).forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); }); });
  return out;
}
function pkSizes() { var r = pkRules(); return r && r.sizes.length ? r.sizes : [30, 28, 25, 23, 20, 18, 15].map(function (c) { return { count: String(c), min: '', max: '' }; }); }
function pkLine(X, z, m) {
  var k = z.count + '|' + m, opts = pkOpts(m, z.count, X.cult), sel = (X.sel && X.sel[k]) || {}, o = opts[sel.opt || 0] || opts[0] || {}, e = sel.edit || {};
  var ins = sel.inside != null ? sel.inside : (pkSplit(o.inside)[0] || '');
  var g = function (f, v) { return e[f] != null ? e[f] : v; };
  var pl = X.prev && X.prev.lines ? X.prev.lines.filter(function (q) { return q.count + '|' + q.market === k; })[0] : null;
  var ln = { box: g('box', o.box || ''), pack: g('pack', o.pack || ''), inside: g('inside', ins), cpp: g('cpp', o.cpp || ''), code: g('code', o.code || '') };
  var chg = !!(X.prev && (!pl || ['box', 'pack', 'inside', 'cpp', 'code'].some(function (f) { return String(pl[f] || '') !== String(ln[f] || ''); })));
  return { chg: chg, key: k, count: z.count, size: z.min && z.max ? z.min + '-' + z.max : '', market: m, code: g('code', o.code || ''), box: g('box', o.box || ''), pack: g('pack', o.pack || ''),
    inside: g('inside', ins), cpp: g('cpp', o.cpp || ''), nospec: !opts.length, nopts: opts.length, nins: pkInsides(m, z.count, X.cult).length };
}
function pkLines(X) {
  X = X || PK; var out = [], r = pkRules(), order = r ? r.markets : [];
  pkSizes().forEach(function (z) {
    var ms = (X.assign[z.count] || []).slice().sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    ms.forEach(function (m) { out.push(pkLine(X, z, m)); });
  });
  return out;
}

/* ---- one row per count, a group of columns per market (like the Excel sheet the packers know) ---- */
function pkIsExp(m) { return /export|delecta/i.test(m); }
function pkGrid(lines, cult, click) {
  var r = pkRules(), order = r ? r.markets : [];
  var mk = []; lines.forEach(function (l) { if (mk.indexOf(l.market) < 0) mk.push(l.market); });
  mk.sort(function (a, b) { var x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
  var cols = {}; mk.forEach(function (m) {
    var ls = lines.filter(function (l) { return l.market === m; }), f = [];
    if (pkIsExp(m) || ls.some(function (l) { return l.code; })) f.push(['code', 'Code']);
    f.push(['box', 'Box'], ['pack', 'Packaging']);
    if (pkIsExp(m) || ls.some(function (l) { return l.inside; })) f.push(['inside', 'Inside']);
    f.push(['cpp', 'Per pallet']);
    cols[m] = f;
  });
  var sizes = (r && r.sizes.length ? r.sizes : []).map(function (z) { return { count: String(z.count), size: z.min && z.max ? z.min + '-' + z.max : '' }; });
  lines.forEach(function (l) { if (!sizes.some(function (z) { return z.count === String(l.count); })) sizes.push({ count: String(l.count), size: l.size || '' }); });
  var h = '<table class="pkx"><tr><th rowspan="2" class="pkc">Count</th><th rowspan="2" class="pks">Size mm</th>' +
    mk.map(function (m) { return '<th colspan="' + cols[m].length + '" class="pkm-' + pkMarketIx(m) + ' pkmh">' + esc(pkIsExp(m) ? 'EXPORT' : m) + '</th>'; }).join('') + '</tr><tr>' +
    mk.map(function (m) { return cols[m].map(function (f, i) { return '<th class="pkm-' + pkMarketIx(m) + (i === 0 ? ' pkg' : '') + '">' + f[1] + '</th>'; }).join(''); }).join('') + '</tr>';
  sizes.forEach(function (z) {
    var any = lines.some(function (l) { return String(l.count) === z.count; });
    if (!any && !click) return; // the printout shows packed counts only
    h += '<tr' + (any ? '' : ' class="pkoff"') + '><td class="pkc"><b>' + esc(z.count) + '</b></td><td class="pks">' + esc(z.size) + '</td>';
    mk.forEach(function (m) {
      var l = lines.filter(function (x) { return String(x.count) === z.count && x.market === m; })[0];
      cols[m].forEach(function (f, i) {
        var cls = 'pkm-' + pkMarketIx(m) + (i === 0 ? ' pkg' : '');
        if (!l) { h += '<td class="pkn' + (i === 0 ? ' pkg' : '') + '"></td>'; return; }
        var v = l[f[0]] || '', txt = (i === 0 && l.chg ? '<span class="pkchg">●</span> ' : '') + (v ? esc(v) : (f[0] === 'box' && l.nospec ? '<span style="color:#b00">choose</span>' : '–'));
        h += click ? '<td class="' + cls + '" onclick="pkCell(\'' + esc(l.key) + '\',\'' + f[0] + '\')">' + txt + ' <span class="pkdd">▾</span></td>' : '<td class="' + cls + '">' + txt + '</td>';
      });
    });
    h += '</tr>';
  });
  return h + '</table>';
}

/* ---- screen ---- */
function pkDraw() {
  var b = el('pkBody'); if (!b) return;
  var tabs = '<div class="pktabs">' + [['sheet', 'Today\'s pack sheet'], ['pis', 'Delecta instructions'], ['specs', 'Fixed specs']].map(function (t) {
    return '<button class="k' + (PKTAB === t[0] ? ' sel' : '') + '" onclick="PKTAB=\'' + t[0] + '\';pkDraw()">' + t[1] + '</button>';
  }).join('') + '</div>';
  if (!pkRules()) { b.innerHTML = tabs + '<div class="banner amber">The pack rules are not loaded yet. Open the app once with signal.' + (APP.lists && APP.lists.pack && APP.lists.pack.error ? '<br>' + esc(APP.lists.pack.error) : '') + '</div>'; return; }
  if (PKTAB === 'pis') { b.innerHTML = tabs + pkPisHtml(); return; }
  if (PKTAB === 'specs') { b.innerHTML = tabs + pkSpecsHtml(); return; }
  b.innerHTML = tabs + pkSheetHtml();
}

function pkSheetHtml() {
  var r = pkRules(), cur = pkCurPI(), h = '';
  if (PK.saved) h += '<div class="banner green">Saved ' + esc(dmy(PK.date)) + ' ' + esc(PK.cult) + '. Changing it makes a new version that must be signed again.</div>';
  if (PK.prev) h += '<div class="banner grey"><b>Version ' + esc(PK.ver) + '</b> for ' + esc(PK.cult) + ' – started from the ' + esc(dmy(PK.prev.date)) + ' sheet (version ' + esc(PK.prev.ver) + (PK.prev.block ? ', ' + esc(PK.prev.block) : '') + '). Lines that differ are marked ●.' +
    (PK.saved ? '' : ' <a href="#" onclick="pkCopyUndo();return false">Start empty instead</a>') + '</div>';
  else if (PK.cult && !PK.saved) { var pv = pkPrevFor(PK.cult, PK.block); if (pv) h += '<div class="banner grey">Last ' + esc(PK.cult) + ' sheet: ' + esc(dmy(pv.date)) + ' (version ' + esc(Number(pv.ver) || 1) + '). <a href="#" onclick="pkCopyPrev(pkPrevFor(PK.cult, PK.block));pkDraw();return false">Start from it</a></div>'; }
  if (toastPk) { h += '<div class="banner green">' + esc(toastPk) + '</div>'; toastPk = ''; }
  h += notToday(PK.date).replace('not today', PK.date > iso() ? 'tomorrow' : 'not today');
  h += '<div class="head2">' +
    '<div class="hf"><b>Date</b><div class="v" onclick="pkAskDate()">' + esc(dmy(PK.date)) + '</div></div>' +
    '<div class="hf"><b>Block</b><div class="v' + (PK.block ? '' : ' empty') + '" onclick="pkPickBlock()">' + esc(PK.block || 'Tap to choose') + '</div></div>' +
    '<div class="hf"><b>Cultivar</b><div class="v' + (PK.cult ? ' ro' : ' empty') + '" onclick="pkPickBlock()">' + esc(PK.cult || 'comes with the block') + '</div></div>' +
    '<div class="hf"><b>Made by</b><div class="v ro">' + esc(APP.user ? APP.user.name : '') + '</div></div></div>';
  h += '<h2>1. Markets today</h2><div class="chips">' + r.markets.map(function (m, i) {
    return '<button class="k' + (PK.markets.indexOf(m) >= 0 ? ' sel' : '') + '" onclick="pkTogMarket(' + i + ')">' + esc(m) + '</button>';
  }).join('') + '</div>';
  var hasExp = PK.markets.some(function (m) { return /export|delecta/i.test(m); });
  if (hasExp) h += cur ? '<div class="banner ' + (PK.pi && PK.pi !== pkPiTxt(cur) ? 'amber' : 'grey') + '">Export follows Delecta <b>' + esc(pkPiTxt(cur)) + '</b> (received ' + esc(cur.received) + ')' +
    (PK.pi && PK.pi !== pkPiTxt(cur) ? '. This sheet was made with ' + esc(PK.pi) + ' – check it and save again.' : '') + ' · <a href="' + esc(cur.url) + '" target="_blank">open PDF</a></div>'
    : '<div class="banner amber">No Delecta packing instruction found for this season.</div>';
  if (!PK.markets.length) return h + '<div class="banner amber">Tap at least one market.</div>';
  h += '<h2>2. Which markets get each count? <span class="sub">Tick more than one market if a count is split.</span></h2><table class="pkgrid"><tr><th style="width:80px">Count</th><th style="width:90px">Size mm</th>' +
    PK.markets.map(function (m) { return '<th>' + esc(m) + '</th>'; }).join('') + '<th style="width:110px">Not packed</th></tr>' +
    pkSizes().map(function (z) {
      var a = PK.assign[z.count] || [];
      return '<tr><td class="nr">' + esc(z.count) + '</td><td class="nr" style="font-size:15px">' + esc(z.min ? z.min + '-' + z.max : '') + '</td>' +
        PK.markets.map(function (m, i) { var on = a.indexOf(m) >= 0; return '<td class="' + (on ? 'on' : '') + '" onclick="pkSet(\'' + z.count + '\',' + i + ')">' + (on ? '✓' : '') + '</td>'; }).join('') +
        '<td class="' + (!a.length ? 'ok' : '') + '" onclick="pkSet(\'' + z.count + '\',-1)">' + (!a.length ? '–' : '') + '</td></tr>';
    }).join('') + '</table>';
  var L = pkLines();
  h += '<h2>3. Box and packaging <span class="sub">Tap a box, packaging, inside or per-pallet cell to see the choices (e.g. count 18: single layer 82mm or 35A double layer 127mm).</span></h2>';
  h += L.length ? '<div style="overflow-x:auto">' + pkGrid(L, PK.cult, true) + '</div><p class="note">One row per count, a group of columns per market – the same layout as the printout. Tap a cell to choose. ● = changed since the last version.</p>' : '<div class="banner amber">Tick at least one count.</div>';
  h += '<h2>4. Notes for the line</h2><textarea id="pkNotes" oninput="PK.notes=this.value;pkSave()" placeholder="e.g. airfreight: shrivel sheets; colour up to PL3 photo 4">' + esc(PK.notes) + '</textarea>';
  h += '<div class="foot"><div class="msg" id="pkMsg"></div><button class="btn ghost" onclick="pkNew()">New sheet</button>' +
    '<button class="btn send" onclick="pkFinish()"' + (L.length && PK.cult ? '' : ' disabled') + '>Save &amp; print</button></div>';
  h += '<p class="note">In the print window choose your printer and set <b>Copies: 6</b>. Landscape A4 is set by the app.</p>';
  h += pkRecentHtml();
  return h;
}

function pkRecentHtml() {
  var list = pkAllSheets();
  if (!list.length) return '';
  return '<h2>Saved pack sheets</h2><div class="list">' + list.slice(0, 12).map(function (s) {
    var st = s.status && s.status !== 'Current' ? '<span class="pill y">' + esc(s.status.replace(/ by .*/, '')) + '</span> ' : '';
    var ack = s.ackBy ? '<span class="pill g">read: ' + esc(s.ackBy) + '</span>' : (s.status === 'Current' || !s.status ? '<span class="pill r">not signed yet</span>' : '');
    return '<div>' + st + '<b>' + esc(dmy(s.date)) + ' · ' + esc(s.cult) + (s.block ? ' ' + esc(s.block) : '') + ' · v' + esc(Number(s.ver) || 1) + '</b> · ' + esc((s.markets || []).join(', ')) + ' · by ' + esc(s.by) + ' ' + ack +
      (s.local ? ' <span class="pill y">on this device</span>' : '') +
      '<div class="row" style="margin-top:6px"><button class="btn ghost" onclick="pkPrintId(\'' + esc(s.id) + '\')">Print</button>' +
      (!s.ackBy && (s.status === 'Current' || !s.status) ? '<button class="btn send" style="font-size:17px;padding:12px 18px" onclick="pkAck(\'' + esc(s.id) + '\')">Read &amp; understood – ' + esc(APP.user ? APP.user.name : '') + '</button>' : '') +
      (s.date >= iso() ? '<button class="btn ghost" onclick="pkOpenId(\'' + esc(s.id) + '\')">Change</button>' : '') + '</div></div>';
  }).join('') + '</div>';
}

/* saved sheets from the sheet + ones saved here that have not arrived yet */
function pkAllSheets() {
  var srv = (APP.lists && APP.lists.pack && APP.lists.pack.sheets) || [], loc = lsGet('dfqcPackLocal', []), ids = {};
  var acks = lsGet('dfqcPackAck', {});
  srv.forEach(function (s) { ids[s.id] = 1; });
  var all = srv.concat(loc.filter(function (s) { return !ids[s.id] || s.savedAt > (srv.filter(function (x) { return x.id === s.id; })[0] || {}).savedAt; }).map(function (s) { var c = JSON.parse(JSON.stringify(s)); c.local = true; return c; }));
  var seen = {}; all = all.filter(function (s) { if (seen[s.id] && s.local) return false; seen[s.id] = 1; return true; });
  all.forEach(function (s) { if (!s.ackBy && acks[s.id]) s.ackBy = acks[s.id]; });
  return all.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
}

/* ---- actions ---- */
function pkAskDate() {
  popShow('<div class="ptop"><div class="ptitle">Packing date</div></div><input type="date" id="pkD" value="' + esc(PK.date) + '" max="' + pkTomorrow() + '" style="font-size:24px;padding:10px;width:100%">' +
    '<div class="pbar"><button class="btn ghost" onclick="closePop()">Cancel</button><button class="btn ghost" onclick="pkSetDate(iso())">Today</button><button class="btn ghost" onclick="pkSetDate(pkTomorrow())">Tomorrow</button>' +
    '<button class="btn send" onclick="pkSetDate(el(\'pkD\').value)">OK</button></div>');
}
function pkSetDate(v) { if (!v || v > pkTomorrow()) v = iso(); PK.date = v; pkChanged(); closePop(); pkDraw(); }
function pkCults() { var r = pkRules(), n = {}; (r ? r.blocks : []).forEach(function (b) { n[b.cult] = 1; }); return Object.keys(n).sort(); }
/* ---- versions: the same cultivar is often packed 3-6 days in a row – start from the last sheet and change only what differs ---- */
function pkPrevFor(cult, block) {
  if (!cult) return null;
  var mine = (block || '').split(/\s*\+\s*/).filter(String), last = lsGet('dfqcPackLast', {});
  var all = pkAllSheets().concat(last[cult] ? [last[cult]] : []).filter(function (x) { return x.cult === cult && x.id !== PK.id && (x.lines || []).length && !/^Replaced/.test(x.status || ''); });
  var ov = function (x) { return String(x.block || '').split(/\s*\+\s*/).some(function (b) { return mine.indexOf(b) >= 0; }); };
  var newest = function (a, b) { return (b.date + (b.savedAt || '')) > (a.date + (a.savedAt || '')) ? 1 : -1; };
  var same = all.filter(ov).sort(newest);
  return same[0] || all.sort(newest)[0] || null;
}
function pkCopyPrev(x) {
  if (!x) return;
  var assign = {}, sel = {}, r = pkRules();
  (x.lines || []).forEach(function (l) { (assign[l.count] = assign[l.count] || []).push(l.market); sel[l.count + '|' + l.market] = { edit: { box: l.box, pack: l.pack, inside: l.inside, cpp: l.cpp, code: l.code } }; });
  PK.markets = (r ? r.markets : []).filter(function (m) { return (x.markets || []).indexOf(m) >= 0; });
  PK.assign = assign; PK.sel = sel; PK.notes = x.notes || '';
  PK.ver = (Number(x.ver) || 1) + 1;
  PK.prev = { id: x.id, ver: Number(x.ver) || 1, date: x.date, block: x.block, lines: x.lines };
  PK.fresh = false; pkChanged();
}
function pkCopyUndo() { var b = PK.block, c = PK.cult, d = PK.date; PK = pkBlank(); PK.block = b; PK.cult = c; PK.date = d; PK.fresh = false; pkSave(); pkDraw(); }
function pkPickBlock() {
  var r = pkRules(), bl = r ? r.blocks : [], cur = PK.block ? PK.block.split(/\s*\+\s*/) : [];
  var h = '<div class="ptop"><div class="ptitle">Block</div><button class="btn ghost" onclick="closePop();pkDraw()">Done</button></div>' +
    (PK.cult ? '<p class="note">One cultivar per sheet: <b>' + esc(PK.cult) + '</b>. You can add more ' + esc(PK.cult) + ' blocks. To pack another cultivar, tap <b>Change cultivar</b> (or make a new sheet).</p>' +
      '<div class="pbar" style="max-width:420px"><button class="btn ghost" onclick="pkClearBlocks()">Change cultivar</button></div>'
      : '<p class="note">The cultivar comes with the block. After the first block you can only add blocks of the same cultivar.</p>');
  var list = PK.cult ? [PK.cult] : pkCults();
  h += list.map(function (c) {
    var mine = bl.filter(function (b) { return b.cult === c; });
    return '<p style="margin:10px 0 4px;font-weight:bold">' + esc(c) + '</p><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">' +
      mine.map(function (b) { return '<button class="k sm' + (cur.indexOf(b.block) >= 0 ? ' sel' : '') + '" style="height:56px;font-size:19px" onclick="pkTogBlock(' + bl.indexOf(b) + ')">' + esc(b.block) + '</button>'; }).join('') + '</div>';
  }).join('');
  popShow(h);
}
function pkTogBlock(i) {
  var b = pkRules().blocks[i], a = PK.block ? PK.block.split(/\s*\+\s*/) : [];
  if (PK.cult && b.cult !== PK.cult) return; // one cultivar per sheet
  var k = a.indexOf(b.block); if (k >= 0) a.splice(k, 1); else a.push(b.block);
  PK.block = a.join(' + '); PK.cult = a.length ? b.cult : '';
  if (PK.fresh && PK.cult && !PK.saved) { var pv = pkPrevFor(PK.cult, PK.block); if (pv) { pkCopyPrev(pv); toastPk = 'Copied from the ' + dmy(pv.date) + ' sheet (version ' + (Number(pv.ver) || 1) + '). Change only what is different.'; } }
  pkChanged(); pkPickBlock();
}
function pkClearBlocks() {
  if (pkLines().some(function (l) { return PK.sel[l.key]; }) && !confirm('Change cultivar? The box and packaging choices on this sheet go back to the usual.')) return;
  PK.block = ''; PK.cult = ''; PK.sel = {}; pkChanged(); pkPickBlock();
}
function pkTogMarket(i) {
  var m = pkRules().markets[i], k = PK.markets.indexOf(m);
  if (k >= 0) { PK.markets.splice(k, 1); Object.keys(PK.assign).forEach(function (c) { PK.assign[c] = PK.assign[c].filter(function (x) { return x !== m; }); if (!PK.assign[c].length) delete PK.assign[c]; }); }
  else PK.markets.push(m);
  pkChanged(); pkDraw();
}
function pkSet(count, i) {
  if (i < 0) { delete PK.assign[count]; }
  else {
    var m = PK.markets[i], a = PK.assign[count] || [], k = a.indexOf(m);
    if (k >= 0) a.splice(k, 1); else a.push(m);
    if (a.length) PK.assign[count] = a; else delete PK.assign[count];
  }
  pkChanged(); pkDraw();
}
/* one line = count + market: choose the box option and the inside packaging; "by hand" types anything */
function pkEdit(key) {
  var l = pkLines().filter(function (x) { return x.key === key; })[0]; if (!l) return;
  var opts = pkOpts(l.market, l.count, PK.cult), sel = PK.sel[key] || {}, ins = pkInsides(l.market, l.count, PK.cult);
  var h = '<div class="ptop"><div class="ptitle">Count ' + esc(l.count) + ' → ' + esc(l.market) + '</div><button class="btn ghost" onclick="closePop();pkDraw()">Done</button></div>';
  h += '<p style="margin:6px 0;font-weight:bold">Box</p>' + (opts.length ? '<div class="grid" style="grid-template-columns:1fr">' + opts.map(function (o, i) {
    var on = !sel.edit && (sel.opt || 0) === i;
    return '<button class="k sm' + (on ? ' sel' : '') + '" style="height:auto;min-height:56px;text-align:left;padding:8px 12px;font-size:17px" onclick="pkPickOpt(\'' + esc(key) + '\',' + i + ')">' +
      '<b>' + esc(o.box) + '</b> · ' + esc(o.pack) + (o.cpp ? ' · ' + esc(o.cpp) + ' per pallet' : '') + (o.code ? ' · code ' + esc(o.code) : '') + (o.cult ? ' · ' + esc(o.cult) + ' only' : '') + (o.note ? '<span class="sub">' + esc(o.note) + '</span>' : '') + '</button>';
  }).join('') + '</div>' : '<p class="note">No box in Pack Specs for this market and count – use "Type it by hand".</p>');
  h += '<p style="margin:12px 0 6px;font-weight:bold">Inside packaging</p><div class="chips">' + ins.concat(['None']).map(function (x) {
    var v = x === 'None' ? '' : x, on = !sel.edit && l.inside === v;
    return '<button class="k' + (on ? ' sel' : '') + '" onclick="pkPickIns(\'' + esc(key) + '\',' + JSON.stringify(v).replace(/"/g, '&quot;') + ')">' + esc(x) + '</button>';
  }).join('') + '</div>';
  h += '<div class="pbar"><button class="btn ghost" onclick="pkEditHand(\'' + esc(key) + '\')">Type it by hand</button>' + (sel.edit || sel.opt || sel.inside != null ? '<button class="btn ghost" onclick="pkEditReset(\'' + esc(key) + '\')">Back to the usual</button>' : '') + '</div>' +
    (sel.edit ? '<p class="note">Typed by hand for this sheet: ' + esc([l.box, l.pack, l.inside, l.cpp].filter(String).join(', ')) + '</p>' : '') +
    '<p class="note">Choices come from Pack Specs in Master Data – Farm: each row for this market and count is a box choice; the Inside column can list several, split by ";".</p>';
  popShow(h);
}
/* tap one cell → the choices for that column; the box carries its usual packaging, count code and boxes per pallet with it */
var PKF = { box: 'Box', pack: 'Packaging', inside: 'Inside packaging', cpp: 'Boxes per pallet', code: 'Export count code' };
function pkCellOpts(l, f) {
  var r = pkRules(), opts = pkOpts(l.market, l.count, PK.cult), mk = (r ? r.specs : []).filter(function (o) { return o.market === l.market; });
  var out = [], add = function (v, note) { v = String(v || ''); if (v && !out.some(function (x) { return x.v === v; })) out.push({ v: v, note: note || '' }); };
  if (f === 'inside') { pkInsides(l.market, l.count, PK.cult).forEach(function (x) { add(x); }); out.push({ v: '', note: 'None' }); return out; }
  if (f === 'box') { opts.forEach(function (o) { add(o.box, [o.pack, o.cpp ? o.cpp + ' per pallet' : '', o.code ? 'code ' + o.code : ''].filter(String).join(' · ')); }); mk.forEach(function (o) { add(o.box, 'used for other counts'); }); return out; }
  if (f === 'pack') { opts.filter(function (o) { return o.box === l.box; }).forEach(function (o) { add(o.pack, 'usual with ' + o.box); }); opts.forEach(function (o) { add(o.pack, 'with ' + o.box); }); return out; }
  if (f === 'cpp') { opts.filter(function (o) { return o.box === l.box; }).forEach(function (o) { add(o.cpp, 'usual for ' + o.box); }); mk.forEach(function (o) { add(o.cpp, o.box); }); (r ? r.pallets : []).forEach(function (q) { add(q.cpp, q.box + ' pallet'); }); return out; }
  if (f === 'code') { opts.forEach(function (o) { add(o.code, o.box); }); (r ? r.sizes : []).forEach(function () {}); out.push({ v: '', note: 'No code' }); return out; }
  return out;
}
function pkCell(key, f) {
  var l = pkLines().filter(function (x) { return x.key === key; })[0]; if (!l) return;
  var list = pkCellOpts(l, f);
  PKC = { key: key, f: f, list: list };
  popShow('<div class="ptop"><div class="ptitle">Count ' + esc(l.count) + ' → ' + esc(l.market) + ' · ' + PKF[f] + '</div><button class="btn ghost" onclick="closePop()">Close</button></div>' +
    '<div class="grid" style="grid-template-columns:1fr">' + list.map(function (o, i) {
      var on = String(l[f] || '') === o.v;
      return '<button class="k sm' + (on ? ' sel' : '') + '" style="height:auto;min-height:56px;text-align:left;padding:8px 12px;font-size:18px" onclick="pkCellSet(' + i + ')"><b>' + esc(o.v || o.note) + '</b>' + (o.v && o.note ? '<span class="sub">' + esc(o.note) + '</span>' : '') + '</button>';
    }).join('') + '</div>' +
    '<p style="margin:12px 0 4px;font-weight:bold">Or type it</p><div class="row"><input type="text" id="pkCellTxt" style="flex:1" value="' + esc(l[f]) + '"><button class="btn send" onclick="pkCellType()">OK</button></div>' +
    '<p class="note">Only changes this sheet. Choices come from Pack Specs in Master Data – Farm.</p>');
}
var PKC = null;
function pkCellSet(i) { pkCellApply(PKC.list[i].v); }
function pkCellType() { pkCellApply(el('pkCellTxt').value.trim()); }
function pkCellApply(v) {
  var key = PKC.key, f = PKC.f, l = pkLines().filter(function (x) { return x.key === key; })[0]; if (!l) return closePop();
  var s = PK.sel[key] || {};
  if (f === 'box') { // a box with its own Pack Specs row brings its packaging, code and boxes per pallet; the inside stays
    var opts = pkOpts(l.market, l.count, PK.cult), i = -1;
    opts.forEach(function (o, k) { if (i < 0 && o.box === v) i = k; });
    if (i >= 0) { PK.sel[key] = { opt: i, inside: l.inside }; pkChanged(); closePop(); pkDraw(); return; }
  }
  var e = { box: l.box, pack: l.pack, inside: l.inside, cpp: l.cpp, code: l.code }; e[f] = v;
  s.edit = e; PK.sel[key] = s; pkChanged(); closePop(); pkDraw();
}
function pkPickOpt(key, i) { var s = PK.sel[key] || {}; s.opt = i; delete s.edit; delete s.inside; PK.sel[key] = s; pkChanged(); pkEdit(key); }
function pkPickIns(key, v) { var s = PK.sel[key] || {}; s.inside = v; delete s.edit; PK.sel[key] = s; pkChanged(); pkEdit(key); }
function pkEditHand(key) {
  var l = pkLines().filter(function (x) { return x.key === key; })[0]; if (!l) return;
  var f = [['box', 'Box'], ['pack', 'Packaging'], ['inside', 'Inside'], ['cpp', 'Boxes per pallet'], ['code', 'Export count code']];
  popShow('<div class="ptop"><div class="ptitle">Count ' + esc(l.count) + ' → ' + esc(l.market) + ' – by hand</div></div>' +
    f.map(function (x) { return '<p style="margin:8px 0 2px;font-weight:bold">' + x[1] + '</p><input type="text" id="pkE_' + x[0] + '" value="' + esc(l[x[0]]) + '">'; }).join('') +
    '<p class="note">Only changes this sheet. To add a choice for good, add a row to Pack Specs in Master Data – Farm.</p>' +
    '<div class="pbar"><button class="btn ghost" onclick="pkEdit(\'' + esc(key) + '\')">Back</button><button class="btn send" onclick="pkEditOk(\'' + esc(key) + '\')">OK</button></div>');
}
function pkEditOk(key) {
  var e = {}; ['box', 'pack', 'inside', 'cpp', 'code'].forEach(function (k) { e[k] = el('pkE_' + k).value.trim(); });
  var s = PK.sel[key] || {}; s.edit = e; PK.sel[key] = s; pkChanged(); closePop(); pkDraw();
}
function pkEditReset(key) { delete PK.sel[key]; pkChanged(); closePop(); pkDraw(); }
function pkChanged() { if (PK.saved) PK.saved = false; pkSave(); }
function pkNew() { if (!PK.saved && pkLines().length && !confirm('Start a new sheet? This one has not been saved.')) return; PK = pkBlank(); pkSave(); pkDraw(); }

function pkFinish() {
  var L = pkLines(); if (!PK.cult) return alert('Choose the cultivar.'); if (!L.length) return alert('Tick at least one count.');
  var miss = L.filter(function (l) { return !l.box && !l.pack; });
  if (miss.length && !confirm('Count ' + miss.map(function (l) { return l.count; }).join(', ') + ' has no box or packaging. Save anyway?')) return;
  var cur = pkCurPI(), exp = PK.markets.some(function (m) { return /export|delecta/i.test(m); }) && L.some(function (l) { return /export|delecta/i.test(l.market); });
  PK.pi = exp && cur ? pkPiTxt(cur) : '';
  var d = { op: 'save', id: PK.id, date: PK.date, cult: PK.cult, block: PK.block, markets: PK.markets.filter(function (m) { return L.some(function (l) { return l.market === m; }); }),
    pi: PK.pi, lines: L.map(function (l) { return { count: l.count, size: l.size, market: l.market, code: l.code, box: l.box, pack: l.pack, inside: l.inside, cpp: l.cpp, chg: l.chg }; }),
    notes: PK.notes || '', by: APP.user.name, savedAt: new Date().toISOString(), ver: PK.ver || 1, prevId: PK.prev ? PK.prev.id : '', prevVer: PK.prev ? PK.prev.ver : '' };
  var loc = lsGet('dfqcPackLocal', []).filter(function (s) { return s.id !== d.id && s.date >= iso(new Date(Date.now() - 10 * 864e5)); });
  var mine = { id: d.id, date: d.date, cult: d.cult, block: d.block, markets: d.markets, pi: d.pi, status: 'Current', by: d.by, ackBy: '', notes: d.notes, lines: d.lines, savedAt: d.savedAt, ver: d.ver, prevVer: d.prevVer };
  loc.push(mine); lsSet('dfqcPackLocal', loc);
  var last = lsGet('dfqcPackLast', {}); last[d.cult] = mine; lsSet('dfqcPackLast', last); // kept for good: the next sheet of this cultivar starts from it
  var ack = lsGet('dfqcPackAck', {}); delete ack[d.id]; lsSet('dfqcPackAck', ack);
  // a changed sheet is sent again under the same ID; the outbox needs a fresh record ID each time
  var rec = JSON.parse(JSON.stringify(d)); rec.id = d.id; var qid = uid('PSV');
  PK.saved = true; pkSave();
  outPut({ id: qid, type: 'packsheet', data: rec, label: 'Pack sheet ' + dmy(d.date) + ' ' + d.cult, saved: new Date().toISOString(), status: 'waiting', error: '' }).then(badge).then(function () { syncNow(false); });
  pkDraw(); pkPrintId(d.id);
}
function pkAck(id) {
  if (!APP.user) return;
  if (!confirm(APP.user.name + ': I have read and understood this pack sheet.')) return;
  var ack = lsGet('dfqcPackAck', {}); ack[id] = APP.user.name; lsSet('dfqcPackAck', ack);
  var qid = uid('PSA');
  outPut({ id: qid, type: 'packsheet', data: { op: 'ack', id: qid, sheet: id, by: APP.user.name, savedAt: new Date().toISOString() }, label: 'Pack sheet signed by ' + APP.user.name, saved: new Date().toISOString(), status: 'waiting', error: '' })
    .then(badge).then(function () { syncNow(false); });
  pkDraw();
}
function pkOpenId(id) {
  var s = pkAllSheets().filter(function (x) { return x.id === id; })[0]; if (!s) return;
  var assign = {}, sel = {};
  (s.lines || []).forEach(function (l) { (assign[l.count] = assign[l.count] || []).push(l.market); sel[l.count + '|' + l.market] = { edit: { box: l.box, pack: l.pack, inside: l.inside, cpp: l.cpp, code: l.code } }; });
  var r = pkRules(), mk = (r ? r.markets : []).filter(function (m) { return (s.markets || []).indexOf(m) >= 0; });
  PK = { id: s.id, date: s.date, cult: s.cult, block: s.block, markets: mk.length ? mk : (s.markets || []), assign: assign, sel: sel, notes: s.notes || '', pi: s.pi, saved: true, ver: Number(s.ver) || 1, prev: null, fresh: false };
  pkSave(); PKTAB = 'sheet'; pkDraw(); window.scrollTo(0, 0);
}

/* ---- print ---- */
function pkPrintId(id) {
  var s = pkAllSheets().filter(function (x) { return x.id === id; })[0]; if (!s) return;
  el('pkPrint').innerHTML = pkPrintHtml(s);
  setTimeout(function () { window.print(); }, 150);
}
function pkPrintHtml(s) {
  var r = pkRules() || { maturity: [], pallets: [] }, days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], p = s.date.split('-'), dd = new Date(+p[0], +p[1] - 1, +p[2]);
  var mat = r.maturity.filter(function (m) { return m.cult.toLowerCase() === String(s.cult).toLowerCase(); })[0];
  var mm = {}; (s.lines || []).forEach(function (l) { var x = String(l.box).match(/(\d{2,3})\s*mm/i); if (x) mm[x[1]] = 1; });
  var exp = (s.lines || []).some(function (l) { return /export|delecta/i.test(l.market); }), loc = (s.lines || []).some(function (l) { return !/export|delecta/i.test(l.market); });
  var pal = r.pallets.filter(function (q) { var x = String(q.box).match(/(\d{2,3})/); var isExp = /export/i.test(q.use); return (isExp ? exp : loc) && (!x || mm[x[1]]); });
  var h = '<div class="pg"><h1>Packing Instruction</h1><div class="ph"><span>Date: <b>' + days[dd.getDay()] + ' ' + esc(dmy(s.date)) + '</b></span><span>Cultivar: <b>' + esc(s.cult) + '</b></span>' +
    '<span>Block: <b>' + esc(s.block || '–') + '</b></span><span>Version: <b>' + esc(Number(s.ver) || 1) + '</b></span>' + (s.pi ? '<span>Export: <b>Delecta ' + esc(s.pi) + '</b></span>' : '') + '<span>Made by: <b>' + esc(s.by) + '</b></span></div>' +
    pkGrid(s.lines || [], s.cult, false) + '<div class="pf">';
  if (mat) h += '<table style="width:auto"><tr><th colspan="5">' + esc(s.cult) + ' – maturity (' + esc(mat.head) + ' head)</th></tr><tr><td>Brix ≥ ' + esc(mat.brix) + '</td><td>Min ' + esc(mat.pmin) + ' kg</td><td>Max ' + esc(mat.pmax) + ' kg</td><td>Optimum ' + esc(mat.popt) + ' kg</td></tr></table>';
  if (pal.length) h += '<table style="width:auto"><tr><th>Pallet</th><th>Barcode</th><th>Box</th><th>Boxes</th><th>Layers</th><th>Safety sheets</th><th>Strapping</th></tr>' +
    pal.map(function (q) { return '<tr><td>' + esc(q.pallet) + '</td><td>' + esc(q.barcode) + '</td><td>' + esc(q.box) + '</td><td>' + esc(q.cpp) + '</td><td>' + esc(q.layers) + '</td><td>' + esc(q.safety) + '</td><td>' + esc(q.strap) + '</td></tr>'; }).join('') + '</table>';
  if (s.notes) h += '<table style="width:auto;max-width:40%"><tr><th>Notes</th></tr><tr><td style="text-align:left">' + esc(s.notes).replace(/\n/g, '<br>') + '</td></tr></table>';
  h += '</div><div class="st">Sheet ' + esc(s.id) + ' · read &amp; understood: ' + esc(s.ackBy || '____________________') + (s.prevVer ? ' · ● = changed since version ' + esc(s.prevVer) : '') + ' · this sheet replaces any earlier sheet for this date and cultivar · printed ' + esc(new Date().toLocaleString('en-GB').slice(0, 17)) + '</div></div>';
  return h;
}

/* ---- Delecta PIs and fixed specs ---- */
function pkPisHtml() {
  var pis = pkPis(), g = APP.lists && APP.lists.pack && APP.lists.pack.guide;
  if (!pis.length) return '<div class="banner amber">No Delecta packing instructions found this season.</div>';
  var cur = pkCurPI();
  var h = cur ? '<div class="banner green">Current: Delecta ' + esc(pkPiTxt(cur)) + ' · received ' + esc(cur.received) + ' <a style="color:#fff" href="' + esc(cur.url) + '" target="_blank">open PDF</a></div>' : '';
  h += '<p class="note">Newest first. Only the newest version of the newest week is current. Opening a PDF needs signal.</p><div class="pis">' + pis.map(function (p) {
    return '<div>' + (p.current ? '<span class="pill g">current</span> ' : (pis[0] && p.week < pis[0].week ? '<span class="pill y">old week</span> ' : '<span class="pill r">replaced</span> ')) + '<b style="' + (p.current ? '' : 'text-decoration:line-through;color:#888') + '">Week ' + esc(p.week) + ' · version ' + esc(p.ver) + '</b> · ' + esc(p.cult) +
      ' · received ' + esc(p.received) + ' · <a href="' + esc(p.url) + '" target="_blank">PDF</a></div>';
  }).join('') + '</div>';
  if (g) h += '<h2>Delecta packing guide</h2><div class="pis"><div><a href="' + esc(g.url) + '" target="_blank">' + esc(g.name) + '</a></div></div>';
  return h;
}
function pkSpecsHtml() {
  var r = pkRules();
  return '<p class="note">These come from Master Data – Farm (Pack Specs). A line with a cultivar is used instead of the general line for that cultivar.</p>' + r.markets.map(function (m) {
    var rows = r.specs.filter(function (s) { return s.market === m; });
    return '<h2>' + esc(m) + '</h2><table class="pkl"><tr><th style="width:60px">Count</th><th>Cultivar</th><th>Code</th><th>Box</th><th>Packaging</th><th>Inside</th><th>Per pallet</th></tr>' +
      rows.map(function (s) { return '<tr class="pkm-' + pkMarketIx(m) + '"><td><b>' + esc(s.count) + '</b></td><td>' + esc(s.cult || 'all') + '</td><td>' + esc(s.code) + '</td><td>' + esc(s.box) + '</td><td>' + esc(s.pack) + '</td><td>' + esc(s.inside) + '</td><td>' + esc(s.cpp) + '</td></tr>'; }).join('') + '</table>';
  }).join('');
}

/* home banner: a newer Delecta version than the one on today's sheet */
function pkHomeNote() {
  var cur = pkCurPI(); if (!cur) return '';
  var today = pkAllSheets().filter(function (s) { return s.date === iso() && (s.status === 'Current' || !s.status) && s.pi; });
  var old = today.filter(function (s) { return s.pi !== pkPiTxt(cur); });
  if (old.length) return '<div class="banner amber">Delecta sent <b>' + esc(pkPiTxt(cur)) + '</b> (' + esc(cur.received) + '). Today\'s pack sheet ' + esc(old[0].cult) + ' uses ' + esc(old[0].pi) + ' – <a href="#" onclick="openPack(\'sheet\');pkOpenId(\'' + esc(old[0].id) + '\');return false">check and save it again</a>.</div>';
  var unsigned = pkAllSheets().filter(function (s) { return s.date === iso() && (s.status === 'Current' || !s.status) && !s.ackBy; });
  if (unsigned.length) return '<div class="banner amber">Today\'s pack sheet ' + esc(unsigned[0].cult) + ' is not signed "read &amp; understood" yet – <a href="#" onclick="openPack(\'sheet\');return false">open it</a>.</div>';
  return '';
}
