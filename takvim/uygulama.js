{
/* Sitenin adı yalnız buradan değişir (sekme başlığı ve arama metni için index.html'deki <title> da güncellenmeli). */
const AD = "Saatli Fintek Takvimi";
const YIL = 2027;
const AYLAR = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const GUNLER = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
const KISA = ["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"];
const KUTU = {terim:"Sözlük", soru:"Bil bakalım", ipucu:"İpucu", sayi:"Bir sayı", hesap:"Kasa hesabı"};
const $ = id => document.getElementById(id), ana = $("ana");
const iki = n => String(n).padStart(2, "0");

/* küçük öğe kurucu: veri her zaman metin olarak basılır */
function h(ad, oz, ...ic) {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(oz || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...ic.flat(9).filter(x => x != null && x !== false && x !== ""));
  return e;
}
const svgDalga = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 48 48"); s.setAttribute("class", "dalga"); s.setAttribute("aria-hidden", "true");
  for (const d of ["M10 18q5 6 0 12", "M18 13q9 11 0 22", "M26 8q13 16 0 32", "M34 3q17 21 0 42"]) {
    const p = document.createElementNS(s.namespaceURI, "path"); p.setAttribute("d", d); p.setAttribute("fill", "none");
    p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "4"); p.setAttribute("stroke-linecap", "round"); s.append(p); }
  return s; };
const kaynakBag = s => h("a", {href: s.url, target: "_blank", rel: "noopener"}, s.ad);
const saklama = { oku(k, y) { try { return JSON.parse(localStorage.getItem(k)) ?? y; } catch { return y; } }, yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* veri */
let G = [], KON = null, SIS = [], TATIL = {}, YARIM = {}, T2K = {};
const gunNo = {};               // "03-15" -> sıra
let simdiki = 0, gorunenAy = 0;
const tarihOf = i => new Date(YIL, 0, 1 + i);
const anahtar = d => iki(d.getMonth() + 1) + "-" + iki(d.getDate());
const uzun = i => { const d = tarihOf(i); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]}`; };
function bugunSira() {
  const b = new Date();
  if (b.getFullYear() < YIL) return 0;
  if (b.getFullYear() > YIL) return 364;
  return gunNo[anahtar(b)] ?? 0;
}
const bugunMu = i => { const b = new Date(); return b.getFullYear() === YIL && gunNo[anahtar(b)] === i; };
function hafta(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), g = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - g); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); }

/* sistem saatleri: kurumun kendi saat dilimindeki güne ve saate bakar */
const HG = {Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7};
function yerel(sd, d) {
  const o = {};
  for (const p of new Intl.DateTimeFormat("en-US", {timeZone: sd, weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"}).formatToParts(d)) o[p.type] = p.value;
  return {g: HG[o.weekday], dk: +o.hour * 60 + +o.minute, y: +o.year, k: o.month + "-" + o.day, s: o.hour + "." + o.minute};
}
const dk = s => { const [a, b] = s.split(":"); return +a * 60 + +b; };
function acikMi(s, d = new Date()) {
  if (s.surekli) return true;
  const y = yerel(s.dilim, d);
  let kap = dk(s.kapanis);
  if (s.kurum === "TCMB" && y.y === YIL) { if (TATIL[y.k]) return false; if (YARIM[y.k]) kap = 13 * 60; }
  if (s.ad === "T2" && y.y === YIL && T2K[y.k]) return false;
  if (s.oncekiAksam) return (s.gunler.includes(y.g) && y.dk < kap) || (s.gunler.includes(y.g % 7 + 1) && y.dk >= dk(s.acilis));
  return s.gunler.includes(y.g) && y.dk >= dk(s.acilis) && y.dk < kap;
}
const saatMetni = s => s.surekli ? "7 gün 24 saat" : s.oncekiAksam ? `Önceki akşam ${s.acilis.replace(":", ".")} ile ${s.kapanis.replace(":", ".")} arası` : `${s.acilis.replace(":", ".")} ile ${s.kapanis.replace(":", ".")} arası, hafta içi`;

function cihazSaati() {
  const b = new Date();
  for (const s of SIS) { const el = $("hal-" + s.no); if (!el) continue; const a = acikMi(s, b); el.textContent = a ? "Açık" : "Kapalı"; el.className = "hal " + (a ? "a" : "k");
    const z = $("yer-" + s.no); if (z) z.textContent = `Orada saat ${yerel(s.dilim, b).s}`; }
  if (!$("lcd")) return;
  $("lcd").replaceChildren(`${iki(b.getHours())}:${iki(b.getMinutes())}`, h("small", null, iki(b.getSeconds())));
  const bul = ad => SIS.find(s => s.ad === ad), hal = ad => bul(ad) ? `${ad} ${acikMi(bul(ad), b) ? "açık" : "kapalı"}` : "";
  let alt = `${b.getDate()} ${AYLAR[b.getMonth()]} ${b.getFullYear()} ${GUNLER[b.getDay()]}`;
  if (b.getFullYear() < YIL) { const n = Math.round((Date.UTC(YIL, 0, 1) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5); alt += `, ${YIL} yılına ${n} gün var`; }
  const m = `${alt}. ${hal("EFT")}, ${hal("FAST")}.`;
  if ($("lcdalt").textContent !== m) $("lcdalt").textContent = m;
}
setInterval(cihazSaati, 1000);

/* yaprak */
function kutuCiz(k) {
  const e = h("section", {class: "kose"}, h("h3", null, KUTU[k.tur]));
  if (k.tur === "soru") {
    const ack = h("p", {class: "acik", hidden: true, role: "status"}, k.aciklama);
    const d = k.secenekler.map((s, i) => h("button", {type: "button", onclick() {
      d.forEach((b, j) => { b.disabled = true; if (j === k.cevap) b.classList.add("dogru"); });
      if (i !== k.cevap) this.classList.add("yanlis");
      ack.textContent = (i === k.cevap ? "Bildiniz. " : "Bu sefer olmadı. ") + k.aciklama; ack.hidden = false;
    }}, s));
    e.append(h("p", null, k.metin), h("div", {class: "sik"}, d), ack);
  } else if (k.tur === "hesap") {
    const ack = h("p", {class: "acik", hidden: true, role: "status"}, h("strong", null, k.cevap_metni + ". "), k.aciklama);
    e.append(k.baslik ? h("p", {class: "iri"}, k.baslik) : "", h("p", null, k.metin), h("div", {class: "islem"}, h("button", {type: "button", class: "dug", onclick() { ack.hidden = false; this.remove(); }}, "Cevabı göster")), ack);
  } else e.append(h("p", {class: "iri"}, k.baslik), h("p", null, k.metin));
  return e;
}
function yaprakCiz(i) {
  const g = G[i], d = tarihOf(i), tatil = TATIL[g.k], yarim = YARIM[g.k];
  const sakli = saklama.oku("sft-sakli", []), ajd = g.aj.filter(a => a.tur !== "tatil" && a.tur !== "yarım gün");
  const kagit = h("article", {class: "kagit cik" + (tatil || d.getDay() === 0 ? " tatil" : ""), id: "kagit", "aria-label": uzun(i)},
    h("div", {class: "gunbas"}, h("div", {class: "sayi"}, d.getDate()),
      h("div", null, h("div", {class: "ayadi"}, `${AYLAR[d.getMonth()]} ${YIL}`), h("div", {class: "gunadi"}, GUNLER[d.getDay()]),
        h("p", {class: "sira"}, `Yılın ${i + 1}. günü, ${364 - i ? `bitmesine ${364 - i} gün` : "son yaprak"}. ${hafta(d)}. hafta.`))),
    tatil ? h("p", {class: "serit"}, "Resmî tatil, bankalar kapalı") : yarim ? h("p", {class: "serit"}, "Öğleden sonra resmî tatil") : "",
    ajd.length ? h("ul", {class: "ajd"}, ajd.map(a => h("li", null, a.metin))) : "",
    h("p", {class: "kat"}, g.kat + (g.yd ? ", yıl dönümü yaprağı" : "")),
    h("h1", {class: "bas"}, g.b), h("p", {class: "yazi"}, g.y),
    kutuCiz(g.kutu),
    g.tb ? h("section", {class: "kose"}, h("h3", null, "Tarihte bugün"), h("p", null, g.tb.metin)) : "",
    g.m ? h("section", {class: "gul"}, h("h3", null, `Gülümse, şakadır: ${g.m.tur}`), h("p", null, g.m.metin)) : "",
    h("div", {class: "alt"}, h("details", null, h("summary", null, "Kaynaklar"), h("ul", null, [...g.kay, ...(g.tb ? g.tb.kay : []), ...g.aj.flatMap(a => a.kay)].filter((s, j, l) => l.findIndex(x => x.url === s.url) === j).map(s => h("li", null, kaynakBag(s)))))),
    h("div", {class: "islem"},
      h("a", {class: "dug", href: "#kontrol-" + g.k}, g.not ? "Kontrol edildi, notu var" : "Kontrol edildi"),
      h("button", {type: "button", class: "dug", "aria-pressed": String(sakli.includes(g.k)), onclick() {
        let s = saklama.oku("sft-sakli", []); const var_ = s.includes(g.k); s = var_ ? s.filter(x => x !== g.k) : [...s, g.k];
        saklama.yaz("sft-sakli", s); this.textContent = var_ ? "Kesip sakla" : "Saklandı"; this.setAttribute("aria-pressed", String(!var_)); }}, sakli.includes(g.k) ? "Saklandı" : "Kesip sakla"),
      h("button", {type: "button", class: "dug", async onclick() {
        try { await navigator.clipboard.writeText(`${uzun(i)} ${YIL}\n${g.b}\n\n${g.y}\n\n${AD}`); this.textContent = "Kopyalandı"; } catch { this.textContent = "Kopyalanamadı"; } }}, "Yazıyı kopyala")));
  return kagit;
}
function tuslar(i) {
  return h("div", {class: "tuslar"},
    h("button", {type: "button", class: "t1", id: "onceki", disabled: i === 0, onclick: () => git(i - 1)}, "Önceki"),
    h("button", {type: "button", class: "t2", id: "bugun", onclick: () => git(bugunSira())}, new Date().getFullYear() === YIL ? "Bugün" : "İlk yaprak"),
    h("button", {type: "button", class: "t3", id: "sonraki", disabled: i === 364, onclick: () => kopar(i)}, "Yaprağı kopar"));
}
function ayCiz(m, sec) {
  const ilk = (new Date(YIL, m, 1).getDay() + 6) % 7, n = new Date(YIL, m + 1, 0).getDate();
  return h("div", {class: "ay"}, KISA.map(x => h("span", {"aria-hidden": "true"}, x)), Array.from({length: ilk}, () => h("i")),
    Array.from({length: n}, (_, j) => { const k = iki(m + 1) + "-" + iki(j + 1), i = gunNo[k], ol = G[i].aj.some(a => a.tur !== "tatil" && a.tur !== "yarım gün");
      return h("a", {href: "#gun-" + k, class: [TATIL[k] && "tt", YARIM[k] && "yg", ol && "olay", bugunMu(i) && "bugun"].filter(Boolean).join(" "), "aria-current": i === sec ? "date" : null,
        "aria-label": uzun(i) + (TATIL[k] ? ", resmî tatil" : YARIM[k] ? ", yarım gün" : "")}, j + 1); }));
}
const sistemSatir = (s, tam) => h("li", null, h("b", null, s.ad), h("span", {id: "hal-" + s.no, class: "hal"}), h("small", null, `${s.kurum}. ${saatMetni(s)}`, tam ? h("span", null, ". ", h("span", {id: "yer-" + s.no})) : ""), tam ? h("small", null, s.not, " ", s.kay.slice(0, 1).map(kaynakBag)) : "");

function sayfaYaprak(i) {
  simdiki = i; gorunenAy = tarihOf(i).getMonth();
  const ayKutu = h("section", {class: "kutucuk", id: "aykutu"});
  const ciz = () => ayKutu.replaceChildren(h("div", {class: "aynav"},
    h("button", {type: "button", "aria-label": "Önceki ay", disabled: gorunenAy === 0, onclick() { gorunenAy--; ciz(); }}, "‹"), h("h2", null, `${AYLAR[gorunenAy]} ${YIL}`),
    h("button", {type: "button", "aria-label": "Sonraki ay", disabled: gorunenAy === 11, onclick() { gorunenAy++; ciz(); }}, "›")), ayCiz(gorunenAy, i));
  ciz();
  const gelecek = G.slice(i + 1).flatMap(g => g.aj.map(a => ({g, a}))).slice(0, 4);
  ana.replaceChildren(h("div", {class: "duzen"},
    h("div", {class: "cihaz"}, h("div", {class: "pos"}, h("div", {class: "ekran"}, h("div", {class: "saat", id: "lcd", role: "timer", "aria-label": "Şu anki saat"}), svgDalga(), h("p", {id: "lcdalt"})), tuslar(i), h("div", {class: "yuva"})), yaprakCiz(i)),
    h("div", {class: "yan"}, ayKutu,
      gelecek.length ? h("section", {class: "kutucuk"}, h("h2", null, "Sıradaki tarihler"), h("ul", {class: "sis"}, gelecek.map(({g, a}) => h("li", null, h("a", {href: "#gun-" + g.k}, h("b", null, uzun(g.i))), h("small", null, a.metin))))) : "",
      h("section", {class: "kutucuk"}, h("h2", null, "Ödeme dünyasının saati"), h("ul", {class: "sis"}, SIS.map(s => sistemSatir(s)))))));
  cihazSaati(); kaydirBagla();
}
const az = matchMedia("(prefers-reduced-motion:reduce)");
function git(i) { i = Math.max(0, Math.min(364, i)); const y = "#gun-" + G[i].k; if (location.hash === y) yonlendir(); else location.hash = y; }
let kopuyor = false;
function kopar(i) { if (kopuyor || i >= 364) return; const k = $("kagit"); if (az.matches || !k) return git(i + 1);
  kopuyor = true; k.classList.remove("cik"); k.classList.add("kop"); setTimeout(() => { kopuyor = false; git(i + 1); }, 400); }
function kaydirBagla() { const k = $("kagit"); let x, y;
  k.addEventListener("touchstart", e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, {passive: true});
  k.addEventListener("touchend", e => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) dx < 0 ? kopar(simdiki) : git(simdiki - 1); }, {passive: true}); }
addEventListener("keydown", e => { if (!$("kagit") || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowRight") kopar(simdiki); if (e.key === "ArrowLeft") git(simdiki - 1); });

/* aylar */
function sayfaAylar() {
  ana.replaceChildren(h("h1", null, "2027, on iki ay"), h("p", {class: "isaret"}, h("span", null, h("i", {style: "background:var(--tatil)"}), "Resmî tatil"), h("span", null, h("i", {style: "background:linear-gradient(135deg,transparent 50%,var(--tatil) 50%)"}), "Yarım gün"), h("span", null, "Noktalı günlerde ajanda kaydı var")),
    h("div", {class: "oniki"}, AYLAR.map((a, m) => h("section", {class: "kutucuk"}, h("h2", null, a), ayCiz(m, -1)))));
}
/* ajanda */
function sayfaAjanda() {
  ana.replaceChildren(h("h1", null, "2027 ödeme ajandası"), h("p", null, "Tatiller, merkez bankası kararları, sistem ve kural değişiklikleri, sektör buluşmaları. Her tarih yanındaki kaynaktan okundu; “planlanan” yazanlar kaynağında da kesin değil."),
    h("div", {class: "ajanda"}, AYLAR.map((a, m) => { const l = G.filter(g => +g.k.slice(0, 2) === m + 1 && g.aj.length); return l.length ? [h("h2", null, a), h("ul", null, l.flatMap(g => g.aj.map(x => h("li", {class: x.tur === "tatil" || x.tur === "yarım gün" ? "tt" : ""}, h("b", null, h("a", {href: "#gun-" + g.k}, `${+g.k.slice(3)} ${GUNLER[tarihOf(g.i).getDay()].slice(0, 3)}`)), h("span", null, x.metin, h("small", null, (x.plan ? "Planlanan. " : ""), x.kay.slice(0, 1).map(kaynakBag)))))))] : ""; })));
}
/* saatler */
function sayfaSaatler() {
  ana.replaceChildren(h("h1", null, "Şu anda hangi sistem açık?"), h("p", null, "Durum, her sistemin kendi saat dilimine göre canlı hesaplanır. EFT ve EMKT için Türkiye’nin 2027 resmî tatilleri, T2 için bilinen kapalı günler hesaba katılır; ABD ve İngiltere tatilleri katılmaz."),
    h("section", {class: "kutucuk"}, h("ul", {class: "sis"}, SIS.map(s => sistemSatir(s, true)))));
  cihazSaati();
}
/* arama */
const duz = s => s.toLocaleLowerCase("tr").replace(/[çğışöüâîû]/g, c => "cgisouaiu"["çğışöüâîû".indexOf(c)]);
let dizin;
const satir = g => h("a", {class: "satir", href: "#gun-" + g.k}, h("span", {class: "g"}, +g.k.slice(3), h("small", null, AYLAR[+g.k.slice(0, 2) - 1])), h("span", null, h("b", null, g.b), h("span", {class: "n"}, g.kat)));
function sayfaAra() {
  dizin ||= G.map(g => duz([g.b, g.y, g.kat, g.kutu.baslik, g.kutu.metin, g.kutu.aciklama, ...(g.kutu.secenekler || []), g.m?.metin, g.tb?.metin, ...g.aj.map(a => a.metin)].filter(Boolean).join(" ")));
  const son = saklama.oku("sft-ara", {}), sonuc = h("div", {class: "liste"}), say = h("p", {class: "sayac", role: "status"});
  const q = h("input", {type: "search", id: "q", value: son.q || "", placeholder: "Örneğin karekod, IBAN, Luhn", autocomplete: "off"});
  const kat = h("select", {id: "kat"}, h("option", {value: ""}, "Hepsi"), h("option", {value: "*"}, "Sakladıklarım"), [...new Set(G.map(g => g.kat))].map(k => h("option", {value: k}, k)));
  const ay = h("select", {id: "ay"}, h("option", {value: ""}, "Bütün yıl"), AYLAR.map((a, m) => h("option", {value: iki(m + 1)}, a)));
  kat.value = son.kat || ""; ay.value = son.ay || "";
  let sinir = 40;
  const ara = () => { const s = duz(q.value).split(/\s+/).filter(Boolean), sk = saklama.oku("sft-sakli", []);
    const l = G.filter((g, i) => s.every(w => dizin[i].includes(w)) && (!kat.value || (kat.value === "*" ? sk.includes(g.k) : g.kat === kat.value)) && (!ay.value || g.k.startsWith(ay.value)));
    say.textContent = l.length ? `${l.length} yaprak bulundu` : kat.value === "*" ? "Henüz saklanan yaprak yok. Bir yaprakta “Kesip sakla” düğmesine basın." : "Eşleşen yaprak yok, başka bir sözcük deneyin.";
    sonuc.replaceChildren(...l.slice(0, sinir).map(satir), ...(l.length > sinir ? [h("button", {type: "button", class: "dug2", onclick() { sinir += 80; ara(); }}, "Daha fazla göster")] : []));
    saklama.yaz("sft-ara", {q: q.value, kat: kat.value, ay: ay.value}); };
  for (const e of [q, kat, ay]) e.addEventListener("input", () => { sinir = 40; ara(); });
  ana.replaceChildren(h("h1", null, "Yaprak ara"), h("form", {class: "form", onsubmit: e => e.preventDefault()}, h("label", null, "Sözcük", q), h("label", null, "Konu", kat), h("label", null, "Ay", ay)), say, sonuc);
  ara();
}
/* kontrol */
const DUR = {h: ["", "✓", "Hesapla ya da takvimle doğrulandı"], d: ["", "✓", "Kaynağında doğrulandı"], k: ["n", "!", "Kısmen doğrulandı"], n: ["n", "!", "Doğrulanamadı"], a: ["n", "!", "Kaynak yeniden açılamadı"], g: ["y", "·", "Genel bilgi ya da tavsiye, kaynak aranmadı"]};
const al = async f => { const r = await fetch("veri/" + f); if (!r.ok) throw Error(f); return r.json(); };
async function sayfaKontrol(k) {
  try {
    if (!KON) { ana.replaceChildren(h("p", {class: "yukleniyor"}, "Kontrol kayıtları yükleniyor…")); KON = {ozet: (await al("kontrol-ozet.json"))[0]}; }
    const ay = (k || G[bugunSira()].k).slice(0, 2);
    if (!KON[ay]) KON[ay] = Object.fromEntries((await al(`kontrol-${ay}.json`)).map(x => [x.k, x]));
  } catch (e) { console.error(e); ana.replaceChildren(h("p", {class: "yukleniyor"}, "Kontrol kayıtları yüklenemedi, biraz sonra yeniden deneyin.")); return; }
  if (location.hash !== "#kontrol" + (k ? "-" + k : "")) return;
  const O = KON.ozet, K = KON[(k || G[bugunSira()].k).slice(0, 2)];
  const rapor = h("section", {class: "rapor", id: "rapor", tabindex: "-1"});
  const sec = (kk, kaydir) => { const x = K[kk], g = G[gunNo[kk]];
    document.querySelectorAll(".harita .sec").forEach(e => e.classList.remove("sec")); $("h-" + kk)?.classList.add("sec");
    rapor.replaceChildren(h("h2", null, `${uzun(g.i)}: ${g.b}`), h("div", {class: "islem"}, h("a", {class: "dug", href: "#gun-" + kk}, "Yaprağı aç"), g.i > 0 ? h("a", {class: "dug", href: "#kontrol-" + G[g.i - 1].k}, "Önceki gün") : "", g.i < 364 ? h("a", {class: "dug", href: "#kontrol-" + G[g.i + 1].k}, "Sonraki gün") : ""),
      h("h3", null, "Yapılan kontroller"), h("ul", {class: "mad"}, x.mad.map(([ad, ok, not]) => h("li", null, h("span", {class: "im" + (ok ? "" : " n")}, ok ? "✓" : "!"), h("span", null, ad), not ? h("small", null, not) : ""))),
      h("h3", null, "Bilgiler ve bakılan kaynaklar"), h("ul", {class: "mad"}, x.idd.map(c => h("li", null, h("span", {class: "im " + DUR[c.d][0], title: DUR[c.d][2]}, DUR[c.d][1]), h("span", null, c.m), h("small", null, DUR[c.d][2] + ". ", c.u ? kaynakBag({url: c.u, ad: c.a}) : "", c.n ? " " + c.n : "")))),
      ...(x.duz.length ? [h("h3", null, "Kontrolde düzeltilenler"), h("ul", {class: "mad"}, x.duz.map(n => h("li", null, h("span", {class: "im y"}, "·"), h("span", null, n))))] : []));
    if (kaydir) rapor.scrollIntoView({behavior: az.matches ? "auto" : "smooth", block: "start"}); };
  ana.replaceChildren(h("h1", null, "365 gün tek tek kontrol edildi"), h("p", null, O.giris),
    h("div", {class: "rakam"}, O.rakam.map(([n, t]) => h("div", null, h("b", null, n), h("span", null, t)))),
    h("p", {class: "isaret"}, h("span", null, h("i", {style: "background:#0b6b3a"}), "Bütün bilgileri kaynağında doğrulandı"), h("span", null, h("i", {style: "background:#ffd84d"}), "Yayında ama notu var")),
    h("div", {class: "harita"}, AYLAR.map((a, m) => h("div", null, h("span", null, innerWidth < 600 ? a.slice(0, 3) : a), h("p", null, G.filter(g => +g.k.slice(0, 2) === m + 1).map(g => h("a", {id: "h-" + g.k, href: "#kontrol-" + g.k, class: g.not ? "notlu" : "", title: uzun(g.i), "aria-label": uzun(g.i) + (g.not ? ", notu var" : ", doğrulandı")})))))),
    h("p", null, "Bir güne dokunun, raporu aşağıda açılsın."), rapor,
    O.notlular.length ? h("section", null, h("h2", {style: "font-size:26px;margin:30px 0 10px"}, `Notu olan ${O.notlular.length} gün`), h("div", {class: "liste"}, O.notlular.map(([kk, n]) => h("a", {class: "satir", href: "#kontrol-" + kk}, h("span", {class: "g"}, +kk.slice(3), h("small", null, AYLAR[+kk.slice(0, 2) - 1])), h("span", null, h("b", null, G[gunNo[kk]].b), h("span", {class: "n"}, n)))))) : "",
    h("div", {class: "yontem"}, O.yontem.map(([b, t]) => h("section", null, h("h2", null, b), h("p", null, t)))));
  sec(k || G[bugunSira()].k, !!k);
}

function yonlendir() {
  const s = location.hash.slice(1), m = s.match(/^gun-(\d\d-\d\d)$/), c = s.match(/^kontrol-(\d\d-\d\d)$/);
  const bol = m || !s ? "yaprak" : c ? "kontrol" : s;
  document.querySelectorAll("nav a").forEach(a => a.getAttribute("href") === "#" + bol ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const yakin = m && $("kagit");
  if (m && gunNo[m[1]] != null) sayfaYaprak(gunNo[m[1]]);
  else if (c && gunNo[c[1]] != null) return sayfaKontrol(c[1]);
  else if (s === "aylar") sayfaAylar(); else if (s === "ajanda") sayfaAjanda(); else if (s === "saatler") sayfaSaatler();
  else if (s === "ara") sayfaAra(); else if (s === "kontrol") return sayfaKontrol(); else sayfaYaprak(bugunSira());
  if (!yakin || $("kagit").getBoundingClientRect().top < 0) scrollTo(0, 0);
}
async function basla() {
  document.title = AD; $("ad").textContent = AD;
  try {
    let n = 0; const adlar = AYLAR.map((_, i) => iki(i + 1) + ".json");
    const [sis, ...ay] = await Promise.all([al("saatler.json"), ...adlar.map(async f => { const v = await al(f); n++; const y = $("yukleniyor"); if (y) y.textContent = `2027 yaprakları cihaza yükleniyor: ${n}/12 ay`; return v; })]);
    SIS = sis.map((s, i) => ({...s, no: i})); G = ay.flat();
    G.forEach((g, i) => { g.i = i; gunNo[g.k] = i; for (const a of g.aj) { if (a.tur === "tatil") TATIL[g.k] = 1; if (a.tur === "yarım gün") YARIM[g.k] = 1; if (/T2 kapalı/.test(a.metin)) T2K[g.k] = 1; } });
    addEventListener("hashchange", yonlendir); yonlendir();
  } catch (e) { console.error(e); ana.replaceChildren(h("p", {class: "yukleniyor"}, "Yapraklar yüklenemedi. "), h("button", {type: "button", class: "dug2", onclick: () => location.reload()}, "Yeniden dene")); }
}
basla();
}
