// app.js — toàn bộ logic (tĩnh, chạy phía client)
"use strict";

/* ---------- Tiện ích chung ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function log1(msg, cls = "info") {
  const d = document.createElement("div");
  d.className = cls;
  d.textContent = `[${new Date().toLocaleTimeString("vi-VN")}] ${msg}`;
  const box = $("log1");
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}

function switchTab(n) {
  $("tab1").hidden = n !== 1;
  $("tab2").hidden = n !== 2;
  $("tabbtn1").className = n === 1 ? "on" : "";
  $("tabbtn2").className = n === 2 ? "on" : "";
}

/* ---------- Tab 2: dựng nhóm engine ---------- */
(function buildTab2() {
  const host = $("enggroups");
  TAB2_GROUPS.forEach((g, gi) => {
    const fs = document.createElement("fieldset");
    const lg = document.createElement("legend");
    lg.textContent = g.name;
    fs.appendChild(lg);
    const bar = document.createElement("div");
    bar.innerHTML = `<button onclick="setGroup(${gi},true)">Chọn hết</button><button onclick="setGroup(${gi},false)">Bỏ chọn</button>`;
    fs.appendChild(bar);
    const grid = document.createElement("div");
    grid.className = "grid";
    g.engines.forEach(e => {
      const l = document.createElement("label");
      l.innerHTML = `<input type="checkbox" class="e2 g${gi}" value="${esc(e.name)}" checked> ${esc(e.name)}`;
      grid.appendChild(l);
    });
    fs.appendChild(grid);
    host.appendChild(fs);
  });
})();

function setGroup(gi, on) { document.querySelectorAll(`.e2.g${gi}`).forEach(c => c.checked = on); }
function setAllTab2(on) { document.querySelectorAll(".e2").forEach(c => c.checked = on); }
function setAllEng(on) { document.querySelectorAll(".eng").forEach(c => c.checked = on); }

/* ---------- Masking CCCD ---------- */
function maskCccd(v) {
  const d = v.replace(/\D/g, "");
  if (d.length < 7) return v;
  return d.slice(0, 3) + "*".repeat(d.length - 6) + d.slice(-3);
}
let cccdFocused = false;
function refreshCccdField() {
  const el = $("f_cccd");
  if (cccdFocused) return;
  el.value = maskCccd(el.value);
}
$("f_cccd").addEventListener("focus", () => {
  cccdFocused = true;
  const el = $("f_cccd");
  const raw = sessionStorage.getItem("cccd_raw") || "";
  if (raw) el.value = raw;
});
$("f_cccd").addEventListener("blur", () => {
  cccdFocused = false;
  sessionStorage.setItem("cccd_raw", $("f_cccd").value.replace(/\D/g, ""));
  refreshCccdField();
});
$("f_cccd").addEventListener("input", refreshCccdField);

// Giá trị raw của CCCD (dùng cho truy vấn), giữ mask khi hiển thị
function rawCccd() { return sessionStorage.getItem("cccd_raw") || $("f_cccd").value.replace(/\D/g, ""); }

/* ---------- Card Guard ---------- */
function luhnOk(digits) {
  let sum = 0, alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = +digits[i];
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}
function cardGuardCheck() {
  const texts = [rawCccd(), $("f_phone").value, $("f_name").value, $("f_email").value, $("f_kw").value].join(" ");
  const candidates = [
    ...(texts.match(/\d[\d\- ]{11,}\d/g) || []),
    ...(texts.match(/(?<!\d)\d{13,19}(?!\d)/g) || [])
  ];
  for (const c of candidates) {
    const d = c.replace(/\D/g, "");
    if (d.length >= 13 && d.length <= 19 && luhnOk(d)) return c;
  }
  return null;
}
function runCardGuard() {
  const hit = cardGuardCheck();
  if (hit) {
    alert("Cảnh báo bảo mật — Card Guard\n\nPhát hiện chuỗi giống số thẻ thanh toán (Visa / Mastercard / JCB). Để bảo vệ tài chính của bạn và tránh tự làm lộ số thẻ qua log của các công cụ tìm kiếm bên thứ ba, ứng dụng đã chặn truy vấn này.\n\nGợi ý: Hãy chỉ kiểm tra bằng Email hoặc Số điện thoại đăng ký thẻ.");
    return true;
  }
  return false;
}

/* ---------- Điện thoại: sinh biến thể ---------- */
function phoneVariants(p) {
  const d = p.replace(/\D/g, "");
  if (!d) return [];
  const n = d.startsWith("84") ? "0" + d.slice(2) : d.startsWith("0") ? d : "0" + d;
  const set = new Set([n, "+84" + n.slice(1), "84" + n.slice(1)]);
  return [...set];
}

/* ---------- Biến thể CCCD cho filter (tách nhóm số) ---------- */
function cccdVariants(c) {
  const d = c.replace(/\D/g, "");
  if (!d) return [];
  return [d, d.replace(/(\d{3})(?=\d)/g, "$1 ").trim(), d.replace(/(\d{3})(?=\d)/g, "$1-").trim()];
}

/* ---------- Đa ngôn ngữ: dịch từ khóa ---------- */
const transCache = new Map(); // text|lang -> translation
async function translateText(text, lang, logFn) {
  if (!text) return text;
  const key = text + "|" + lang;
  if (transCache.has(key)) return transCache.get(key);
  let out = null;
  const gkey = $("f_geminkey").value.trim();
  if (gkey) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(gkey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: `Translate the following search keyword to language code "${lang}". Reply ONLY with the translated keyword, nothing else:\n\n${text}` }] }] })
      });
      if (r.ok) {
        const j = await r.json();
        out = j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
      } else if (logFn) logFn(`Gemini dịch: HTTP ${r.status}`, "warn");
    } catch (e) { if (logFn) logFn("Gemini dịch lỗi: " + e.message, "warn"); }
  }
  if (!out) {
    try {
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(text)}`);
      if (r.ok) {
        const j = await r.json();
        out = (j[0] || []).map(x => x[0]).join("") || null;
      } else if (logFn) logFn(`GG Translate Free: HTTP ${r.status}`, "warn");
    } catch (e) { if (logFn) logFn("GG Translate Free lỗi: " + e.message, "warn"); }
  }
  if (!out) {
    if (logFn) logFn(`Không dịch được sang "${lang}", dùng từ gốc.`, "warn");
    out = text;
  }
  transCache.set(key, out);
  return out;
}

/* ---------- Sinh tổ hợp truy vấn ---------- */
const FIELDS = [
  { id: "cccd", label: "CCCD", get: () => rawCccd() },
  { id: "phone", label: "SĐT", get: () => phoneVariants($("f_phone").value.trim()) },
  { id: "name", label: "Họ tên", get: () => $("f_name").value.trim() },
  { id: "email", label: "Email", get: () => $("f_email").value.trim() },
  { id: "kw", label: "Từ khóa", get: () => $("f_kw").value.trim() }
];

// Trả về [{label, text}] cho một trường theo phạm vi dork; single = true: bỏ combo
function fieldQueries(f) {
  const val = f.get();
  if (!val) return [];
  const exact = $("x_" + f.id).checked;
  const vals = Array.isArray(val) ? val : [val];
  const quotes = v => exact && !v.startsWith('"') ? `"${v}"` : v;
  const scopes = [...document.querySelectorAll(".scope:checked")].map(c => c.value);
  const out = [];
  for (const s of scopes) {
    const t = DORK_TEMPLATES.find(d => d.id === s);
    if (!t) continue;
    for (const v of vals) {
      const F = quotes(v);
      const q = t.tpl === "F" ? F : t.tpl.replace("F", F);
      out.push({ label: `${f.label} [${t.label}]`, text: q });
      if (!Array.isArray(val)) break; // nhiều biến thể SĐT chỉ nhân phạm vi Trực tiếp
    }
  }
  return out;
}

// Truy vấn cho engine tab2: dork mode dùng dork scopes; raw dùng giá trị gốc
function queriesForEngine(eng) {
  const filled = FIELDS.map(f => ({ f, vals: f.get() })).filter(x => Array.isArray(x.vals) ? x.vals.length : x.vals);
  const out = [];
  if (eng.mode === "raw") {
    if (eng.usesEmail) {
      const em = $("f_email").value.trim();
      if (em) return [{ label: "Email [Gốc]", text: em }];
      return [];
    }
    for (const { f, vals } of filled) {
      const list = Array.isArray(vals) ? vals : [vals];
      const exact = $("x_" + f.id).checked && !eng.stripQuotes;
      for (const v of list) out.push({ label: `${f.label} [Gốc]`, text: exact ? `"${v}"` : v });
    }
    return out;
  }
  // dork mode
  for (const { f } of filled) out.push(...fieldQueries(f));
  // Multi-field combos: ghép từng cặp giá trị (trực tiếp)
  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      const a = filled[i], b = filled[j];
      const av = Array.isArray(a.vals) ? a.vals : [a.vals];
      const bv = Array.isArray(b.vals) ? b.vals : [b.vals];
      const ea = $("x_" + a.f.id).checked, eb = $("x_" + b.f.id).checked;
      const x = av[0], y = bv[0];
      const qx = ea && !x.startsWith('"') ? `"${x}"` : x;
      const qy = eb && !y.startsWith('"') ? `"${y}"` : y;
      out.push({ label: `${a.f.label} + ${b.f.label} [Trực tiếp]`, text: `${qx} ${qy}` });
    }
  }
  return out;
}

/* ---------- TAB 2: sinh link + mở tab ---------- */
let tab2Rows = [];
function genLinks() {
  if (runCardGuard()) return;
  const tbody = $("tbl2").querySelector("tbody");
  tbody.innerHTML = "";
  tab2Rows = [];
  let n = 0;
  const kw = $("f_kw").value.trim();
  const selEngines = [...document.querySelectorAll(".e2:checked")].map(c => c.value);
  for (const g of TAB2_GROUPS) {
    for (const e of g.engines) {
      if (!selEngines.includes(e.name)) continue;
      const qs = queriesForEngine(e);
      if (!qs.length) continue;
      for (const q of qs) {
        n++;
        const realQ = ($("f_multilang").checked && q.label.includes("Từ khóa") && e._kw) ? q.text.split(kw).join(e._kw) : q.text;
        const url = e.url.replace("{q}", encodeURIComponent(realQ).replace(/%20/g, "+"));
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${n}</td><td>${esc(g.name)}</td><td>${esc(e.name)}</td><td>${esc(e.lang)}</td><td>${esc(q.label)}</td><td><code>${esc(realQ)}</code></td><td class="url" title="Nhấp đôi để mở">${esc(url)}</td>`;
        tr.dataset.sel = "1"; tr.style.background = "#fffde7";
        tr.oncontextmenu = ev => { ev.preventDefault(); tr.dataset.sel = tr.dataset.sel === "1" ? "0" : "1"; tr.style.background = tr.dataset.sel === "1" ? "#fffde7" : ""; };
        tr.querySelector(".url").ondblclick = () => window.open(url, "_blank");
        tbody.appendChild(tr);
        tab2Rows.push({ url, engine: e.name, tr });
      }
    }
  }
  const st = $("status2");
  st.hidden = false;
  st.textContent = `Đã sinh xong ${tab2Rows.length} đường dẫn cho ${selEngines.length} Engine.`;
  log1(`Tab2: sinh ${tab2Rows.length} đường dẫn cho ${selEngines.length} engine.`, "ok");
}

let stopOpening = false;
async function openRows(rows) {
  if (!rows.length) { alert("Không có dòng nào để mở."); return; }
  if (rows.length > 15 && !confirm(`Bạn sắp mở ${rows.length} tab cùng lúc — trình duyệt có thể chặn popup hoặc treo máy. Tiếp tục?`)) return;
  stopOpening = false;
  const delay = parseFloat($("delay").value) || 0;
  let lastEngine = null;
  for (const r of rows) {
    if (stopOpening) { log1("Đã dừng mở tab theo yêu cầu.", "warn"); break; }
    if (lastEngine === r.engine && delay > 0) await sleep(delay * 1000);
    window.open(r.url, "_blank");
    lastEngine = r.engine;
  }
}
function openSelected() { openRows(tab2Rows.filter(r => r.tr.dataset.sel === "1")); }
function openAll() { openRows(tab2Rows); }
function stopOpen() { stopOpening = true; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- TAB 1: quét tự động ---------- */
const RISK = { 1: "1 - Thấp", 2: "2 - Trung bình", 3: "3 - Cao", 4: "4 - Rất cao" };
function gradeRisk(url, source, matchedFields) {
  const u = url.toLowerCase();
  if (u.includes(".onion")) return 4;
  if (matchedFields.length >= 2) return 4;
  if (source === "github" || /pastebin\.com|notion\.site|trello\.com/.test(u)) return 3;
  if (/\.pdf|\.xlsx?|\.csv|\.docx?|docs\.google\.com|drive\.google\.com|facebook\.com|t\.me|yandex/.test(u) || source === "yandex") return 2;
  return 1;
}

function normUrl(u) {
  try {
    let x = u.trim();
    if (x.startsWith("//")) x = "https:" + x;
    // decode bing redirect
    if (/bing\.com\/ck\/a/.test(x)) {
      const m = x.match(/[?&]u=a1([^&]+)/);
      if (m) { try { const s = atob(m[1].replace(/^-/, "").replace(/_/g, "/").replace(/-/g, "+")); if (/^https?:/.test(s)) x = s; } catch (e) { } }
    }
    // decode ddg uddg
    const m2 = x.match(/[?&]uddg=([^&]+)/);
    if (m2) x = decodeURIComponent(m2[1]);
    x = x.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
    return x.toLowerCase();
  } catch (e) { return u; }
}

const JUNK = /sign in - google drive|google docs: sign-in|accounts\.google\.com|missing:|thiếu:|must include:/i;

function scanAbort() { return scanAbortCtrl ? scanAbortCtrl.signal : null; }
let scanAbortCtrl = null;

async function fetchProxy(url, opts) {
  const proxy = $("key_proxy").value.trim();
  if (!proxy) throw Object.assign(new Error("cần CORS proxy"), { needProxy: true });
  const sep = proxy.includes("?") ? "&" : "?";
  // các proxy phổ biến thay url bằng tham số url=
  const wrapped = /url=$/.test(proxy) || proxy.includes("?url=") ? proxy + encodeURIComponent(url) : proxy + url;
  return fetch(wrapped, opts);
}

const ENGINE_RUNNERS = {
  async google(q, sig) {
    const key = $("key_serper").value.trim();
    if (!key) throw Object.assign(new Error("thiếu Serper API key"), { fatal: true });
    const r = await fetch("https://google.serper.dev/search", {
      method: "POST", signal: sig,
      headers: { "X-API-KEY": key, "Content-Type": "application/json" },
      body: JSON.stringify({ q, gl: "vn", hl: "vi" })
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    return (j.organic || []).map(o => ({ title: o.title, snippet: o.snippet || "", url: o.link }));
  },
  async yandex(q, sig) {
    const key = $("key_serpapi").value.trim();
    if (!key) throw Object.assign(new Error("thiếu SerpApi key"), { fatal: true });
    const r = await fetch(`https://serpapi.com/search.json?engine=yandex&q=${encodeURIComponent(q)}&api_key=${encodeURIComponent(key)}`, { signal: sig });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    return (j.organic_results || []).map(o => ({ title: o.title, snippet: o.snippet || "", url: o.link }));
  },
  async github(q, sig) {
    const tok = $("key_github").value.trim();
    if (!tok) throw Object.assign(new Error("thiếu GitHub token"), { fatal: true });
    const r = await fetch("https://api.github.com/search/code?q=" + encodeURIComponent(q) + "&per_page=20", {
      signal: sig, headers: { Authorization: "Bearer " + tok, Accept: "application/vnd.github+json" }
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    return (j.items || []).map(o => ({ title: o.name, snippet: (o.path || "") + " — " + o.repository.full_name, url: o.html_url }));
  },
  async ahmia(q, sig) {
    const r = await fetch("https://ahmia.fi/api/search/?q=" + encodeURIComponent(q) + "&pages=1", { signal: sig });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    return (j.results || []).map(o => ({ title: o.title || o.domain || "", snippet: o.meta || o.description || "", url: o.link || o.url || "" })).filter(x => x.url);
  },
  async ddg(q, sig) { return htmlScrape(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, sig, parseDdg); },
  async mojeek(q, sig) { return htmlScrape(`https://www.mojeek.com/search?q=${encodeURIComponent(q)}`, sig, parseGenericLinks); },
  async bing(q, sig) { return htmlScrape(`https://www.bing.com/search?q=${encodeURIComponent(q)}&mkt=vi-VN`, sig, parseGenericLinks); },
  async brave(q, sig) { return htmlScrape(`https://search.brave.com/search?q=${encodeURIComponent(q)}`, sig, parseGenericLinks); },
  async yahoo(q, sig) { return htmlScrape(`https://search.yahoo.com/search?p=${encodeURIComponent(q)}`, sig, parseGenericLinks); }
};

function parseDdg(doc) {
  return [...doc.querySelectorAll("a.result__a")].map(a => ({
    title: a.textContent.trim(),
    url: a.href,
    snippet: (a.closest(".result__body")?.querySelector(".result__snippet") || a.closest(".result")?.querySelector(".result__snippet"))?.textContent.trim() || ""
  }));
}
function parseGenericLinks(doc) {
  const out = [];
  for (const a of doc.querySelectorAll("h2 a[href], h3 a[href], a.result__a, a.yuRUbf, .results a[href^='http'], ol li h3 a")) {
    const href = a.href;
    if (!href || !/^https?:/.test(href)) continue;
    if (/bing\.com\/ck\/a|duckduckgo\.com\/\?uddg|search\.yahoo\.com/.test(href)) { /* redirect — vẫn nhận, normUrl sẽ decode */ }
    out.push({ title: a.textContent.trim(), url: href, snippet: a.parentElement?.nextElementSibling?.textContent?.trim() || "" });
    if (out.length >= 20) break;
  }
  return out;
}

async function htmlScrape(url, sig, parser) {
  const r = await fetchProxy(url, { signal: sig });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const html = await r.text();
  const doc = new DOMParser().parseFromString(html, "text/html");
  return parser(doc);
}

let hardFilterOn = () => $("hardfilter").checked;
function passesFilters(res, identVariants) {
  if (JUNK.test(res.title) || JUNK.test(res.snippet)) return false;
  if (hardFilterOn() && !/\.(pdf|xlsx?|csv|docx?)($|[?#])/i.test(res.url)) {
    if (/(sex|porn|18\+|người lớn|jav|phim \?|phim18)/i.test(res.title + " " + res.snippet)) return false;
  }
  if (identVariants) {
    const hay = (res.title + " " + res.snippet + " " + res.url).toLowerCase();
    if (!identVariants.some(v => hay.includes(v.toLowerCase()))) return false;
  }
  return true;
}

let results1 = [];

async function startScan() {
  if (runCardGuard()) return;
  const tbody = $("tbl1").querySelector("tbody");
  tbody.innerHTML = "";
  results1 = [];
  $("detail1").textContent = "— Chọn một dòng kết quả ở bảng trên —";
  $("log1").innerHTML = "";
  scanAbortCtrl = new AbortController();
  const enabledEngines = [...document.querySelectorAll(".eng:checked")].map(c => c.value);
  const allQueries = [];
  const filled = FIELDS.map(f => ({ f, vals: f.get() })).filter(x => Array.isArray(x.vals) ? x.vals.length : x.vals);
  if (!filled.length) { alert("Hãy nhập ít nhất một trường thông tin ở trên."); return; }

  for (const { f } of filled) allQueries.push(...fieldQueries(f));
  // Multi-field combos: ghép từng cặp giá trị (trực tiếp)
  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      const a = filled[i], b = filled[j];
      const av = Array.isArray(a.vals) ? a.vals : [a.vals];
      const bv = Array.isArray(b.vals) ? b.vals : [b.vals];
      const ea = $("x_" + a.f.id).checked, eb = $("x_" + b.f.id).checked;
      for (const x of av) for (const y of bv) {
        const qx = ea && !x.startsWith('"') ? `"${x}"` : x;
        const qy = eb && !y.startsWith('"') ? `"${y}"` : y;
        allQueries.push({ label: `${a.f.label} + ${b.f.label} [Trực tiếp]`, text: `${qx} ${qy}` });
        break; // mỗi cặp chỉ 1 biến thể
      }
    }
  }

  log1(`Bắt đầu quét: ${allQueries.length} truy vấn × ${enabledEngines.length} engine.`, "info");
  const t0 = performance.now();
  const seen = new Set();

  for (const eng of enabledEngines) {
    if (scanAbortCtrl.signal.aborted) break;
    const runner = ENGINE_RUNNERS[eng];
    let count = 0, errs = 0;
    const te = performance.now();
    for (const q of allQueries) {
      if (scanAbortCtrl.signal.aborted) break;
      try {
        let rows = await runner(q.text, scanAbortCtrl.signal);
        const identVariants = [];
        for (const { f, vals } of filled) {
          if (f.id === "cccd") identVariants.push(...cccdVariants(rawCccd()));
          else if (f.id === "phone") identVariants.push(...(Array.isArray(vals) ? vals : [vals]));
          else if (f.id === "email") identVariants.push(vals);
        }
        const needIdent = identVariants.length > 0 && q.label.includes("CCCD") || q.label.includes("SĐT") || q.label.includes("Email");
        for (const r0 of rows) {
          if (!r0.url || !/^https?:|^\/\//.test(r0.url)) continue;
          if (!passesFilters(r0, needIdent ? identVariants : null)) continue;
          const key = normUrl(r0.url);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          const mf = matchedFields(r0, filled);
          const risk = gradeRisk(r0.url, eng, mf);
          addRow1(++count, risk, eng, q.label, r0.title, r0.snippet, r0.url, filled);
        }
      } catch (e) {
        errs++;
        if (e.name === "AbortError") break;
        if (e.needProxy) { log1(`[${eng}] ${q.label}: bỏ qua: cần CORS proxy`, "warn"); break; }
        log1(`[${eng}] ${q.label}: ${e.message}`, "err");
        if (e.fatal) break;
      }
    }
    const dt = ((performance.now() - te) / 1000).toFixed(1);
    log1(`[${eng}] ${allQueries.length} truy vấn: ${count} kết quả / ${errs} lỗi / Thời gian ${dt}s`, count > 0 ? "ok" : (errs ? "err" : "warn"));
  }

  const dt = ((performance.now() - t0) / 1000).toFixed(1);
  const st = $("status1");
  st.hidden = false;
  const ram = navigator.deviceMemory ? ` RAM thiết bị: ${navigator.deviceMemory} GB.` : "";
  if (scanAbortCtrl.signal.aborted) {
    st.textContent = `Đã dừng quét. Tìm thấy ${results1.length} đường dẫn duy nhất từ ${enabledEngines.length} nguồn (${dt}s).`;
    log1(`Đã dừng. ${results1.length} kết quả / ${dt}s`, "warn");
  } else {
    const k = saveHistory(enabledEngines);
    st.textContent = `Hoàn tất quét tự động! Tìm thấy ${results1.length} đường dẫn duy nhất từ ${enabledEngines.length} nguồn (Đã lưu lịch sử #${k}).${ram}`;
    log1(`Hoàn tất quét: ${results1.length} kết quả duy nhất / ${dt}s. Đã lưu lịch sử #${k}.`, "ok");
  }
}
function stopScan() { if (scanAbortCtrl) scanAbortCtrl.abort(); }

function matchedFields(res, filled) {
  const hay = (res.title + " " + res.snippet + " " + res.url).toLowerCase();
  const mf = [];
  for (const { f, vals } of filled) {
    const list = Array.isArray(vals) ? vals : [vals];
    if (list.some(v => hay.includes(String(v).toLowerCase()))) mf.push(f.label);
  }
  return mf;
}

function addRow1(stt, risk, source, combo, title, snippet, url, filled) {
  results1.push({ stt, risk, source, combo, title, snippet, url });
  const tbody = $("tbl1").querySelector("tbody");
  const tr = document.createElement("tr");
  tr.className = "r" + risk;
  const mUrl = maskText(url);
  tr.innerHTML = `<td>${stt}</td><td>${RISK[risk]}</td><td>${esc(source)}</td><td>${esc(combo)}</td><td>${esc(maskText(title))}</td><td>${esc(maskText(snippet))}</td><td class="url">${esc(mUrl)}</td>`;
  tr.querySelector(".url").ondblclick = () => window.open(url, "_blank");
  tr.onclick = () => showDetail(stt);
  tr.dataset.stt = stt;
  tbody.appendChild(tr);
}

function showDetail(stt) {
  const r = results1.find(x => x.stt === stt);
  if (!r) return;
  const kws = highlightKeywords(r);
  $("detail1").innerHTML =
    `<b>Nguồn:</b> ${esc(r.source)} | <b>Nhóm:</b> ${esc(r.combo)} | <b>Mức độ:</b> ${RISK[r.risk]}\n` +
    `<b>Tiêu đề:</b> ${kws.title}\n<b>Đoạn trích:</b> ${kws.snippet}\n<b>Đường dẫn:</b> <span class="url">${esc(maskText(r.url))}</span>`;
}
// Bôi đỏ từ khóa trong title/snippet, mask CCCD trước
function highlightKeywords(r) {
  const filled = FIELDS.map(f => f.get()).filter(v => Array.isArray(v) ? v.length : v);
  const wrap = (text) => {
    let out = esc(maskText(text));
    const flat = filled.flatMap(v => Array.isArray(v) ? v : [v]);
    for (const kw of flat) {
      if (!kw) continue;
      const safe = esc(kw).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out = out.replace(new RegExp(safe, "gi"), m => `<mark>${m}</mark>`);
    }
    return out;
  };
  return { title: wrap(r.title), snippet: wrap(r.snippet) };
}
function maskText(s) {
  return String(s ?? "").replace(/(?<!\d)\d{9,12}(?!\d)/g, m => maskCccd(m));
}

/* ---------- Lịch sử quét ---------- */
function saveHistory(engines) {
  let h = [];
  try { h = JSON.parse(localStorage.getItem("cccd_history") || "[]"); } catch (e) { }
  const entry = {
    timestamp: new Date().toISOString(),
    fields: {
      cccd: maskCccd(rawCccd()), phone: $("f_phone").value, name: $("f_name").value,
      email: $("f_email").value, kw: $("f_kw").value
    },
    keywords: FIELDS.flatMap(f => { const v = f.get(); return Array.isArray(v) ? v : [v]; }).filter(Boolean).map(v => maskText(v)),
    engines,
    results: results1.map(r => ({ ...r, title: maskText(r.title), snippet: maskText(r.snippet), url: maskText(r.url) }))
  };
  h.push(entry);
  localStorage.setItem("cccd_history", JSON.stringify(h));
  return h.length;
}
function showHistory() {
  let h = [];
  try { h = JSON.parse(localStorage.getItem("cccd_history") || "[]"); } catch (e) { }
  const box = $("histlist");
  if (!h.length) { box.innerHTML = "<p class='small'>Chưa có lịch sử nào.</p>"; }
  else {
    box.innerHTML = "<table><tr><th>#</th><th>Thời gian</th><th>Trường</th><th>Kết quả</th><th></th></tr>" +
      h.map((e, i) => `<tr><td>${i + 1}</td><td>${esc(new Date(e.timestamp).toLocaleString("vi-VN"))}</td><td>${esc(Object.entries(e.fields).filter(([, v]) => v).map(([k, v]) => k + ": " + v).join(" | "))}</td><td>${(e.results || []).length}</td><td><button onclick="loadHistory(${i})">Tải lại</button> <button onclick="delHistory(${i})">Xóa</button></td></tr>`).join("") + "</table>";
  }
  $("histdlg").showModal();
}
function loadHistory(i) {
  const h = JSON.parse(localStorage.getItem("cccd_history") || "[]");
  const e = h[i];
  if (!e) return;
  const tbody = $("tbl1").querySelector("tbody");
  tbody.innerHTML = "";
  results1 = [];
  for (const r of e.results || []) addRow1(r.stt, r.risk, r.source, r.combo, r.title, r.snippet, r.url, []);
  $("histdlg").close();
  $("status1").hidden = false;
  $("status1").textContent = `Đã tải lại lịch sử #${i + 1}: ${(e.results || []).length} kết quả (ngày ${new Date(e.timestamp).toLocaleString("vi-VN")}).`;
  log1(`Đã tải lịch sử #${i + 1}.`, "info");
}
function delHistory(i) {
  const h = JSON.parse(localStorage.getItem("cccd_history") || "[]");
  h.splice(i, 1);
  localStorage.setItem("cccd_history", JSON.stringify(h));
  showHistory();
}
function delAllHistory() {
  localStorage.removeItem("cccd_history");
  showHistory();
}

/* ---------- Lưu / xóa key (Base64 obfuscate) ---------- */
function saveKeys() {
  const data = {
    serper: $("key_serper").value, serpapi: $("key_serpapi").value,
    github: $("key_github").value, proxy: $("key_proxy").value,
    gemini: $("f_geminkey").value
  };
  localStorage.setItem("cccd_keys_b64", btoa(unescape(encodeURIComponent(JSON.stringify(data)))));
  log1("Đã lưu Key (Base64). Lưu ý: trình duyệt không có DPAPI, đây chỉ là che mắt thường.", "ok");
}
function clearKeys() {
  localStorage.removeItem("cccd_keys_b64");
  ["key_serper", "key_serpapi", "key_github", "key_proxy", "f_geminkey"].forEach(id => $(id).value = "");
  log1("Đã xóa Key đã lưu.", "warn");
}
(function loadKeys() {
  try {
    const d = JSON.parse(decodeURIComponent(escape(atob(localStorage.getItem("cccd_keys_b64") || ""))));
    if (!d) return;
    $("key_serper").value = d.serper || ""; $("key_serpapi").value = d.serpapi || "";
    $("key_github").value = d.github || ""; $("key_proxy").value = d.proxy || "";
    $("f_geminkey").value = d.gemini || "";
  } catch (e) { }
})();

/* ---------- Dịch theo Engine cho Tab 2 ---------- */
const _genLinksOrig = genLinks;
genLinks = async function () {
  if (runCardGuard()) return;
  if (!$("f_multilang").checked) { _genLinksOrig(); return; }
  // dịch từ khóa sang từng ngôn ngữ engine trước khi sinh link
  const kw = $("f_kw").value.trim();
  if (kw) {
    log1("Đang dịch từ khóa theo từng engine (Đa ngôn ngữ)...", "info");
    for (const g of TAB2_GROUPS) for (const e of g.engines) {
      e._kw = null;
      if (e.lang !== "vi" && !e._translated) {
        const t = await translateText(kw, e.lang, log1);
        if (t !== kw) e._kw = t;
      }
    }
  }
  _genLinksOrig();
};
