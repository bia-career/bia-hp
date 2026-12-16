// ハッシュタグのトップ（/hashtag/ だけ）のオープニング。決まりは docs/DESIGN-SPEC.md 11 章・19 章（2026-12 案 C）
// - 真ん中にロゴ C-1（コーラルのステッカー＋点滅カーソル）を大きく出し、「hashtag」を 1 文字ずつ打つ → ヘッダーのロゴの場所へ動いて入れ替わる（約 3 秒）
// - ロゴの形は assets/hashtag-c.css の .htc-logo と assets/hashtag-mark.svg（ここではその部品をそのまま使う）
// - assets/config.js の INTRO_MODE：'type'（打ち込んでロゴになる・約 3 秒）／'empty'（点滅して消える・約 2.2 秒）／'off'
// - 同じタブで 1 回だけ（sessionStorage。使えないときは出さない）。ほかのページから来た・戻ったときは出さない
// - 画面を押す・キーを押すとすぐ飛ばす。動きを減らす設定では出さない。3.5 秒を超えて止めない
// - ページは後ろで普通に読み込む（上に重ねるだけ）。JS が動かないときは何も出ない
// - /hashtag/?intro=1 で強制で見られる（?intro=type / ?intro=empty でモードも選べる）
// このファイルは <head> で読む（ページが描かれる前に、地の色で覆うため）
(function () {
  var root = document.documentElement;
  var cfg = window.HASHTAG_CONFIG || {};
  var q = new URLSearchParams(location.search).get('intro');
  var force = q === '1' || q === 'type' || q === 'empty';
  var mode = (q === 'type' || q === 'empty') ? q : cfg.INTRO_MODE;
  if (mode !== 'type' && mode !== 'empty') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var KEY = 'hashtag-intro-shown';
  if (!force) {
    try { if (sessionStorage.getItem(KEY)) return; sessionStorage.setItem(KEY, '1'); } catch (e) { return; }
    try {
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (nav && nav.type === 'back_forward') return;
      if (document.referrer && new URL(document.referrer).origin === location.origin) return;
    } catch (e) {}
  }

  // 描かれる前に地の色で覆う（html.intro-on）。CSS だけでも 3.5 秒で消える
  root.classList.add('intro-on');

  var wrap, box, en, timers = [], done = false, t0 = Date.now();
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function stopScroll(e) { e.preventDefault(); }
  function skip() { finish(150); }
  function finish(fade) {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    window.removeEventListener('wheel', stopScroll, { passive: false });
    window.removeEventListener('touchmove', stopScroll, { passive: false });
    window.removeEventListener('pointerdown', skip, true);
    window.removeEventListener('keydown', skip, true);
    root.classList.remove('intro-on');
    if (!wrap) return;
    wrap.style.transitionDuration = fade + 'ms';
    wrap.classList.add('intro-out');
    setTimeout(function () { if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap); }, fade + 50);
  }
  // ロゴを画面の真ん中に置く（transform の左上を基準に、translate で動かす）
  function center() {
    var r = box.getBoundingClientRect();
    box.style.transform = 'translate(' + (innerWidth / 2 - r.width / 2) + 'px,' + (innerHeight / 2 - r.height / 2) + 'px)';
  }

  function start() {
    if (done) return;
    if (Date.now() - t0 > 800) { finish(0); return; } // 準備に時間がかかったときは出さない
    later(function () { finish(200); }, 3300); // 何があっても 3.5 秒で終わる
    var src = document.querySelector('.hd .htc-logo');
    wrap = document.createElement('div');
    wrap.className = 'intro';
    wrap.setAttribute('aria-hidden', 'true');
    // ヘッダーのロゴと同じ部品（中身をそのまま写す）。「hashtag」は空から打つ
    wrap.innerHTML = '<div class="intro-logo"><span class="htc-logo">' + (src ? src.innerHTML : '') + '</span></div>';
    document.body.appendChild(wrap);
    box = wrap.querySelector('.intro-logo');
    box.style.left = '0'; box.style.top = '0';
    en = wrap.querySelector('.htc-en');
    if (en) en.textContent = '';
    center();
    root.classList.remove('intro-on'); // 覆いは .intro が引き継ぐ

    window.addEventListener('wheel', stopScroll, { passive: false });
    window.addEventListener('touchmove', stopScroll, { passive: false });
    window.addEventListener('pointerdown', skip, true);
    window.addEventListener('keydown', skip, true);

    // 0.1 秒：ふわっと出る（カーソルは点滅したまま）
    later(function () { wrap.classList.add('intro-in'); }, 100);
    if (mode === 'empty' || !src || !en) { later(function () { finish(500); }, 1600); return; }

    // 1.0 秒から「hashtag」を 1 文字ずつ（90ms ごと）。真ん中に置き直しながら
    var word = 'hashtag';
    for (var i = 1; i <= word.length; i++) {
      (function (n) { later(function () { en.textContent = word.slice(0, n); center(); if (n === word.length) wrap.classList.add('intro-typed'); }, 1000 + 90 * n); })(i);
    }
    // 打ち終わって 0.35 秒：ヘッダーのロゴの場所・大きさへ 0.6 秒で動く → 地の色を 0.3 秒で消して入れ替わる（全部で約 2.6 秒）
    later(function () {
      var to = src.getBoundingClientRect(), from = box.getBoundingClientRect();
      var s = to.width / from.width;
      wrap.classList.add('intro-fly');
      box.style.transform = 'translate(' + to.left + 'px,' + to.top + 'px) scale(' + s + ')';
      later(function () { finish(300); }, 650);
    }, 1000 + 90 * word.length + 350);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
