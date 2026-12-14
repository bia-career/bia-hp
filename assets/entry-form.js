// 採用ページのエントリーのフォーム（2026-12-14）。送り先は Piqon（assets/config.js の RECRUIT_ENTRY_POST_URL）
// Piqon が受け取って保存し、担当にメールで知らせ、送った方へ受け付けのメールを返す（項目は docs/HANDOFF.md「採用のエントリーのフォーム」）
// ボット対策はお問い合わせと同じ「捨てない・印を付ける」：見えない欄（website）と開いてからの時間（elapsed_ms）をそのまま送る
// 「新卒の方」「中途の方」のボタン・募集職種の「このポジションに応募する」・ヘッダーとスマホの下の「エントリー」は、このフォームへ移って区分（と職種）を選んだ状態にする
// 送れないときは画面の中にお知らせを出す（alert・confirm は使わない）。メール・予備の Google フォーム（RECRUIT_ENTRY_URL）の案内つき
(function () {
  var form = document.getElementById('entry-form');
  if (!form) return;
  var cfg = window.HASHTAG_CONFIG || {};
  var url = cfg.RECRUIT_ENTRY_POST_URL;
  var box = document.getElementById('rc-entry-box');
  var done = document.getElementById('entry-done');
  var fail = document.getElementById('ef-fail');
  var btn = form.querySelector('button[type="submit"]');
  var jobSel = form.elements.job;
  var t0 = Date.now();
  var LABEL = { new: '新卒', career: '中途' };

  var nojs = box.querySelector('.cf2-nojs');
  if (nojs) nojs.hidden = true;
  form.hidden = false;

  // 予備の Google フォーム（送れなかったときの案内）
  var gf = cfg.RECRUIT_ENTRY_URL || {};
  var fb = form.querySelector('[data-entry-fallback]');
  if (fb && (gf.new || gf.career)) fb.href = gf.new || gf.career;

  // 職種の選び肢：assets/recruit-jobs.js の RECRUIT_JOBS から（区分に合うものだけ）＋「まだ決めていない」
  var JOBS = (window.RECRUIT_JOBS || (typeof RECRUIT_JOBS !== 'undefined' ? RECRUIT_JOBS : []) || []).slice(0, 3);
  function fillJobs(type) {
    var keep = jobSel.value;
    var list = JOBS.filter(function (j) { return !type || (j.types || []).indexOf(LABEL[type]) >= 0; });
    jobSel.innerHTML = '<option value="">選んでください</option>' +
      list.map(function (j) { var o = document.createElement('option'); o.value = j.id || j.title; o.textContent = j.title; return o.outerHTML; }).join('') +
      '<option value="undecided">まだ決めていない</option>';
    if ([].some.call(jobSel.options, function (o) { return o.value === keep; })) jobSel.value = keep;
  }

  // 区分で出す欄を変える（新卒：学校名・卒業年月／中途：いまのお仕事）
  function setType(type) {
    [].forEach.call(form.elements.type, function (r) { r.checked = r.value === type; });
    form.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = !!type && el.getAttribute('data-for') !== type; });
    document.querySelectorAll('[data-entry-type]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-entry-type') === type ? 'true' : 'false'); });
    fillJobs(type);
  }
  function radio(n) { var r = form.querySelector('input[name="' + n + '"]:checked'); return r ? r.value : ''; }
  [].forEach.call(form.elements.type, function (r) { r.addEventListener('change', function () { setType(r.value); if (form.ef_tried) check('type'); }); });
  [].forEach.call(form.elements.wish, function (r) { r.addEventListener('change', function () { if (form.ef_tried) check('wish'); }); });
  form.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = true; });
  fillJobs('');

  function goForm(type, job) {
    if (!box.hidden && !done.hidden) return;
    if (type) setType(type);
    if (job) { jobSel.value = job; check('job', true); }
    var smooth = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    box.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    var first = form.querySelector(type ? '#ef-wish input' : '#ef-type input');
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, smooth ? 450 : 0);
  }
  document.querySelectorAll('[data-entry-type]').forEach(function (b) {
    b.addEventListener('click', function () { goForm(b.getAttribute('data-entry-type')); });
  });
  // 募集職種のカードの「このポジションに応募する」（recruit.js が data-entry-job を付けて作る）・ヘッダーとスマホの下の「エントリー」
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-entry-job],[data-entry-go]');
    if (!a) return;
    e.preventDefault();
    goForm(a.getAttribute('data-entry-for') || '', a.getAttribute('data-entry-job') || '');
  });

  var MSG = {
    type: '応募の区分を選んでください',
    wish: 'ご希望を選んでください',
    job: '希望の職種を選んでください',
    name: 'お名前を入れてください',
    kana: 'ふりがなを入れてください',
    email: 'メールアドレスを正しく入れてください（例：yamada@example.com）',
    tel: '電話番号を正しく入れてください（例：090-1234-5678）',
    school: '学校名・学部・学科を入れてください',
    grad: '卒業（予定）年月を入れてください',
    agree: 'プライバシーポリシーに同意してください'
  };
  function val(n) { var el = form.elements[n]; return el && el.value != null ? String(el.value).trim() : ''; }
  function telOk(v) {
    if (!/^[0-9０-９+＋\-－ー()（）\s]+$/.test(v)) return false;
    var d = v.replace(/[^0-9０-９]/g, '');
    return d.length >= 10 && d.length <= 13;
  }
  function check(n, quiet) {
    var el = n === 'type' ? document.getElementById('ef-type') : n === 'wish' ? document.getElementById('ef-wish') : form.elements[n], ok;
    if (n === 'type' || n === 'wish') ok = !!radio(n);
    else if (n === 'agree') ok = el.checked;
    else if (n === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val(n));
    else if (n === 'tel') ok = telOk(val(n));
    else ok = val(n) !== '';
    var e = document.getElementById('ef-' + n + '-e');
    if (ok) { el.removeAttribute('aria-invalid'); if (e) e.textContent = ''; }
    else if (!quiet) { el.setAttribute('aria-invalid', 'true'); if (e) e.textContent = MSG[n]; }
    return ok;
  }
  function needed() {
    var t = radio('type');
    return ['type', 'wish', 'job', 'name', 'kana', 'email', 'tel'].concat(t === 'new' ? ['school', 'grad'] : [], ['agree']);
  }
  ['job', 'name', 'kana', 'email', 'tel', 'school', 'grad', 'agree'].forEach(function (n) {
    var el = form.elements[n];
    el.addEventListener(n === 'agree' || n === 'job' ? 'change' : 'input', function () {
      if (el.getAttribute('aria-invalid') === 'true') check(n);
    });
  });

  function showDone() {
    form.hidden = true;
    done.hidden = false;
    var note = box.parentNode.querySelector('.rc-entry');
    if (note) note.hidden = true;
    done.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    form.ef_tried = true;
    fail.hidden = true;
    var first = null;
    needed().forEach(function (n) {
      if (!check(n) && !first) first = n === 'type' || n === 'wish' ? form.querySelector('#ef-' + n + ' input') : form.elements[n];
    });
    if (first) { first.focus(); return; }
    if (!url) { fail.hidden = false; return; }

    var type = radio('type');
    var job = jobSel.options[jobSel.selectedIndex];
    var body = {
      type: type,
      wish: radio('wish'),
      job: val('job'),
      job_title: job ? job.textContent : '',
      name: val('name'),
      kana: val('kana'),
      email: val('email'),
      tel: val('tel'),
      school: type === 'new' ? val('school') : '',
      grad: type === 'new' ? val('grad') : '',
      work: type === 'career' ? val('work') : '',
      message: val('message'),
      agree: true,
      website: val('website'),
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
        btn.textContent = 'エントリーする';
      });
  });
})();
