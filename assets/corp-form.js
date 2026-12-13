// お問い合わせ（企業の方）のフォーム（C-547・2026-12-13）。送り先は Piqon（assets/config.js の CORP_INQUIRY_URL）
// Piqon が受け取って保存し、担当にメールで知らせる。送る中身は JSON（項目は docs/HANDOFF.md「企業の方のフォーム」）
// ボット対策：見えない欄（website）に何か入っていたら送らずに「受け付けました」を出す。開いてからの時間（elapsed_ms）も送り、Piqon 側で短すぎるものを断る
// 送れないときは画面の中にお知らせを出す（alert・confirm は使わない）。メール・Google フォームの案内つき
(function () {
  var form = document.getElementById('corp-form');
  if (!form) return;
  var cfg = window.HASHTAG_CONFIG || {};
  var url = cfg.CORP_INQUIRY_URL;
  var box = form.parentNode;
  var done = document.getElementById('corp-done');
  var fail = document.getElementById('cf-fail');
  var btn = form.querySelector('button[type="submit"]');
  var t0 = Date.now();

  var nojs = box.querySelector('.cf2-nojs');
  if (nojs) nojs.hidden = true;
  form.hidden = false;

  var MSG = {
    company: '会社名を入れてください',
    name: 'ご担当者名を入れてください',
    email: 'メールアドレスを正しく入れてください（例：yamada@example.co.jp）',
    tel: '電話番号を正しく入れてください（例：03-1234-5678）',
    kind: 'ご相談の種類を選んでください',
    message: 'ご相談の内容を入れてください',
    agree: 'プライバシーポリシーに同意してください'
  };

  function val(n) { var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; }
  function telOk(v) {
    if (!/^[0-9０-９+＋\-－ー()（）\s]+$/.test(v)) return false;
    var d = v.replace(/[^0-9０-９]/g, '');
    return d.length >= 10 && d.length <= 13;
  }
  function check(n) {
    var el = form.elements[n], ok;
    if (n === 'agree') ok = el.checked;
    else if (n === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val(n));
    else if (n === 'tel') ok = telOk(val(n));
    else ok = val(n) !== '';
    var e = document.getElementById('cf-' + n + '-e');
    if (ok) { el.removeAttribute('aria-invalid'); if (e) e.textContent = ''; }
    else { el.setAttribute('aria-invalid', 'true'); if (e) e.textContent = MSG[n]; }
    return ok;
  }
  var names = ['company', 'name', 'email', 'tel', 'kind', 'message', 'agree'];

  // 一度まちがいを出した欄は、直したらすぐ消す
  names.forEach(function (n) {
    var el = form.elements[n];
    el.addEventListener(n === 'agree' || n === 'kind' ? 'change' : 'input', function () {
      if (el.getAttribute('aria-invalid') === 'true') check(n);
    });
  });

  function showDone() {
    box.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    fail.hidden = true;
    var first = null;
    names.forEach(function (n) { if (!check(n) && !first) first = form.elements[n]; });
    if (first) { first.focus(); return; }

    // 見えない欄に入力がある＝ボット。送らずに終わる
    if (val('website')) { showDone(); return; }

    if (!url) { fail.hidden = false; return; }

    var body = {
      company: val('company'),
      dept: val('dept'),
      name: val('name'),
      email: val('email'),
      tel: val('tel'),
      kind: val('kind'),
      message: val('message'),
      agree: true,
      website: '',
      elapsed_ms: Date.now() - t0,
      page: location.pathname
    };
    btn.disabled = true;
    btn.textContent = '送っています…';
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j && j.ok) showDone(); else throw new Error('ng');
        });
      })
      .catch(function () {
        fail.hidden = false;
        btn.disabled = false;
        btn.textContent = '送る';
      });
  });
})();
