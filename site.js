const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sakin = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- Stetoskop hortumu: askıdan başlar, soldaki raydan iner, telefonun yanındaki çanda biter ---- */
const sayfa = $('.sayfa');
let uzunluk = 1, ornekler = [], simdiki = 0, hedef = 0, kare = 0, altSinir = 0;

function yer(el) {
  const a = el.getBoundingClientRect(), b = sayfa.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
}
function ciz() {
  const dar = innerWidth <= 760;
  const aski = yer($('#aski')), giris = yer($('#giris')), can = yer($('#can'));
  const olcek = dar ? 0.62 : Math.min(1.25, Math.max(0.9, giris.h / 660));
  const hx = aski.x + aski.w * (dar ? 0.6 : 0.56);
  const hy = aski.y + (dar ? 26 : 40);
  const ray = dar ? 17 : 46;
  const alt = giris.y + giris.h;
  $('#aski-g').setAttribute('transform', `translate(${hx} ${hy}) scale(${olcek})`);
  $('#kanca').setAttribute('transform', `translate(${hx} ${hy}) scale(${olcek})`);
  $('#kulaklik').setAttribute('transform', `translate(${hx} ${hy}) scale(${olcek})`);
  const s = olcek;
  altSinir = alt + 60; // ilk ekrandaki parça açılışta kendiliğinden iner
  let d = `M${hx + 28 * s} ${hy + 56 * s}C${hx + 28 * s} ${hy - 2 * s} ${hx + 16 * s} ${hy - 15 * s} ${hx} ${hy - 15 * s}`;
  const solX = hx - (dar ? 78 : 128) * s, solY = hy + (dar ? 120 : 190) * s;
  d += `C${hx - 34 * s} ${hy - 15 * s} ${solX} ${hy + 50 * s} ${solX} ${solY}`;
  d += `C${solX} ${alt - (dar ? 6 : 10)} ${ray} ${alt - (dar ? 70 : 150)} ${ray} ${alt + (dar ? 40 : 90)}`;
  // Raydan aşağı: bölümlerde hafif salınır, ilk muayene adımlarında düz durur.
  const ad = yer($('.adimlar')), dalga = dar ? 5 : 15;
  let y = alt + (dar ? 40 : 90);
  const sonY = can.y - (dar ? 60 : 120);
  let yon = 1;
  const dalgali = (bas, bit) => {
    const n = Math.max(1, Math.round((bit - bas) / 420)), b = (bit - bas) / n;
    for (let i = 0; i < n; i++) {
      const o = ray + dalga * yon * 1.8; // uçlarda dik başlayıp biter ki ek yeri belli olmasın
      d += `C${i ? o : ray} ${y + b * 0.33} ${i < n - 1 ? o : ray} ${y + b * 0.67} ${ray} ${y + b}`;
      y += b; yon = -yon;
    }
  };
  dalgali(y, ad.y - 50);
  y = ad.y + ad.h + 40; d += `L${ray} ${y}`;
  dalgali(y, sonY);
  const cy = can.y + can.h / 2;
  const cx = can.x + 4;
  d += dar ? `C${ray} ${cy - 10} ${ray + 2} ${cy} ${cx} ${cy}` : `C${ray} ${cy - 30} ${ray + 20} ${cy} ${cx} ${cy}`;
  ['#h1', '#h2', '#h3'].forEach((i) => $(i).setAttribute('d', d));
  const p = $('#h2');
  uzunluk = p.getTotalLength();
  ornekler = [];
  for (let i = 0; i <= 240; i++) ornekler.push(p.getPointAtLength((uzunluk * i) / 240).y);
  document.documentElement.style.setProperty('--rayx', ray + 'px');
  document.documentElement.style.setProperty('--ic', ad.x + 'px');
  hesapla(); boya();
}
function hesapla() {
  if (sakin.matches || innerHeight + scrollY >= document.documentElement.scrollHeight - 40) { hedef = 1; return; }
  const uc = Math.max(altSinir, innerHeight * 0.8 - sayfa.getBoundingClientRect().top);
  let i = 0;
  while (i < 240 && ornekler[i + 1] <= Math.max(uc, ornekler[0] + 1) ) i++;
  // Askıdaki ilk kıvrım yukarı çıktığı için baştaki parçayı hep göster.
  hedef = Math.max(i / 240, 0.03);
}
function boya() {
  const g = uzunluk * simdiki;
  ['#h1', '#h2', '#h3'].forEach((i) => { $(i).style.strokeDasharray = `${g} ${uzunluk + 50}`; });
}
function yuru() {
  const fark = hedef - simdiki;
  simdiki = sakin.matches || Math.abs(fark) < 0.0004 ? hedef : simdiki + fark * 0.09;
  boya();
  kare = simdiki === hedef ? 0 : requestAnimationFrame(yuru);
}
const tetikle = () => { hesapla(); if (!kare) kare = requestAnimationFrame(yuru); };
addEventListener('scroll', tetikle, { passive: true });
new ResizeObserver(() => { ciz(); tetikle(); }).observe(sayfa);
document.fonts?.ready.then(() => { ciz(); tetikle(); });

/* ---- Açık mı, kapalı mı (Türkiye saatiyle) ---- */
const SAAT = { 0: [], 6: [[540, 780]] };
[1, 2, 3, 4, 5].forEach((g) => { SAAT[g] = [[540, 750], [810, 1050]]; });
const TATIL = ['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29'];
const GUN = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
const yaz = (dk) => `${String(Math.floor(dk / 60)).padStart(2, '0')}.${String(dk % 60).padStart(2, '0')}`;
function durum() {
  const tr = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
  const gun = (n) => { const t = new Date(tr); t.setDate(t.getDate() + n); return t; };
  const acikSaat = (t) => TATIL.includes(`${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`) ? [] : SAAT[t.getDay()];
  const dk = tr.getHours() * 60 + tr.getMinutes();
  const suan = acikSaat(tr).find(([a, b]) => dk >= a && dk < b);
  $$('#saatler tr').forEach((r) => r.classList.toggle('bugun', +r.dataset.g === tr.getDay()));
  $('#durum').classList.toggle('acik', !!suan);
  if (suan) { $('#durum-yazi').textContent = `Şu an açık, ${yaz(suan[1])} saatine kadar.`; return; }
  for (let n = 0; n < 9; n++) {
    const t = gun(n), ilk = acikSaat(t).find(([a]) => n > 0 || a > dk);
    if (ilk) {
      const ne = n === 0 ? 'Bugün' : n === 1 ? 'Yarın' : GUN[t.getDay()][0].toLocaleUpperCase('tr') + GUN[t.getDay()].slice(1) + ' günü';
      $('#durum-yazi').textContent = `Şu an kapalı. ${ne} ${yaz(ilk[0])}'da açılıyor.`;
      return;
    }
  }
}
durum(); setInterval(durum, 60000);

/* ---- Yanınıza alın listesi ---- */
const HER = ['Kimlik', 'Kullandığınız ilaçların kutuları ya da listesi (vitaminler dahil)'];
const LISTE = {
  ilk: { m: [...HER, 'Son bir yılda yapılan tahlil, film ve raporlar', 'Alerjiniz varsa hangi ilaca ya da besine olduğu', 'Sormak istediklerinizi yazdığınız kâğıt'], n: 'Eski tahliliniz yoksa sorun değil, olmadan da gelebilirsiniz.' },
  tansiyon: { m: [...HER, 'Evde yaptığınız ölçümler, tarihi ve saatiyle', 'Evdeki tansiyon aletiniz', 'Varsa son EKG ve kan tahlilleriniz'], n: 'O günkü tansiyon ilacınızı alıp almayacağınızı randevu alırken sorun.' },
  seker: { m: [...HER, 'Şeker ölçüm cihazınız ya da ölçüm defteriniz', 'Son HbA1c ve böbrek tahlili sonucunuz', 'Varsa son göz muayenesi raporunuz'], n: 'Aç gelip gelmeyeceğinizi telefonda sorun, ilacınızı ya da insülininizi kendiniz atlamayın.' },
  tahlil: { m: [...HER, 'Sonuçların tamamı, yalnız yüksek çıkanlar değil', 'Varsa aynı tahlilin eski sonuçları', 'Film ya da ultrason yapıldıysa raporu'], n: 'Sonuçlar e-Nabız hesabınızda görünüyorsa telefonunuzdan da gösterebilirsiniz.' },
};
let neden = 'ilk';
function listele() {
  $('#liste').replaceChildren(...LISTE[neden].m.map((x) => {
    const li = document.createElement('li'), l = document.createElement('label'), c = document.createElement('input'), s = document.createElement('span');
    c.type = 'checkbox'; s.textContent = x; l.append(c, s); li.append(l); return li;
  }));
  $('#liste-not').textContent = LISTE[neden].n;
}
$$('[name=neden]').forEach((r) => r.addEventListener('change', () => { neden = r.value; listele(); }));
listele();

let bz;
function bildir(m) { const b = $('#bildirim'); b.textContent = m; b.classList.add('gor'); clearTimeout(bz); bz = setTimeout(() => b.classList.remove('gor'), 2800); }
$('#kopyala').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('Muayeneye gelirken:\n' + LISTE[neden].m.map((x) => '- ' + x).join('\n') + '\n' + LISTE[neden].n); bildir('Liste kopyalandı.'); }
  catch { bildir('Kopyalanamadı. Listeyi seçip elle kopyalayın.'); }
});

/* ---- Örnek sitede arama ve harita kapalı. Gerçek sitede bu blok ve data-ornek silinir. ---- */
$$('[data-ornek]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  bildir(a.dataset.ornek === 'arama' ? 'Örnek site: gerçek sitede burada arama başlar.' : 'Örnek site: gerçek sitede harita açılır.');
}));

/* ---- Yazı boyutu ve kişisel veri penceresi ---- */
function boyut(b) { document.documentElement.classList.toggle('buyuk', b); $('#buyut').setAttribute('aria-pressed', b); $('#buyut').textContent = b ? 'Yazıyı küçült' : 'Yazıyı büyüt'; }
try { boyut(localStorage.getItem('yazi') === 'buyuk'); } catch {}
$('#buyut').addEventListener('click', () => { const b = !document.documentElement.classList.contains('buyuk'); boyut(b); try { localStorage.setItem('yazi', b ? 'buyuk' : 'normal'); } catch {} });
$('#kvkk-ac').addEventListener('click', () => $('#kvkk').showModal());
$('#kvkk-kapat').addEventListener('click', () => $('#kvkk').close());
