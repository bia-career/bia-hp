// 求人の部品（2026-12-13 C-534）。求人は Piqon の公開の口（config.js の JOBS_URL）から 1 回だけ読む。見本の求人（例）はなくした。
// Piqon は「ホームページに載せる」にした募集中の自社求人の、載せてよい項目だけを返す（手数料・社内情報・担当者・番地・メモは来ない）。
// 1 件の形（Piqon の HpJob）: { id, title, company, companyPublic, prefectures[], nationwide, salaryMinMan, salaryMaxMan,
//   jobDescription, requiredConditions, workHours, overtime, holiday, annualHolidays, benefits[], appeals[], publishedAt, updatedAt }
// 求人にはハッシュタグを付けない（C-540）。0 件・読めないときは、どちらも「非公開の求人も含めて、面談でご紹介します」と相談のボタン（エラーは出さない）

var JOBS_TIMEOUT_MS = 8000; // 8 秒で読むのをやめて、0 件と同じ表示にする

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
// 改行のある文（仕事内容など）は改行を残す
function textHtml(s) { return escapeHtml(s).replace(/\r?\n/g, '<br>'); }

// 「無料でキャリア相談」の行き先（config.js の BOOKING_URL。どこから来たかを from で付ける）
function bookingHref(from) {
  var base = (window.HASHTAG_CONFIG || {}).BOOKING_URL || '/hashtag/booking.html';
  return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'from=' + encodeURIComponent(from);
}

// Piqon から求人を読む（ページの中で 1 回だけ。読めない・8 秒を超えた・形が違うときは空の配列）
var hpJobsPromise = null;
function loadHpJobs() {
  if (hpJobsPromise) return hpJobsPromise;
  var url = (window.HASHTAG_CONFIG || {}).JOBS_URL;
  if (!url || !window.fetch) return (hpJobsPromise = Promise.resolve([]));
  var ctrl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, JOBS_TIMEOUT_MS);
  hpJobsPromise = fetch(url, { signal: ctrl ? ctrl.signal : undefined, credentials: 'omit' })
    .then(function (r) { return r.ok ? r.json() : { jobs: [] }; })
    .then(function (d) {
      var jobs = d && Array.isArray(d.jobs) ? d.jobs.filter(function (j) { return j && j.id && j.title; }) : [];
      // 新しく載せた順
      return jobs.sort(function (a, b) { return String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')); });
    })
    .catch(function () { return []; })
    .then(function (jobs) { clearTimeout(timer); return jobs; });
  return hpJobsPromise;
}

function areaText(j) {
  if (j.nationwide) return '全国';
  return (j.prefectures || []).join('・') || '面談でお伝えします';
}
function salaryText(j) {
  var lo = j.salaryMinMan, hi = j.salaryMaxMan;
  if (lo && hi) return '想定年収 ' + lo + '〜' + hi + '万円';
  if (lo) return '想定年収 ' + lo + '万円〜';
  if (hi) return '想定年収 〜' + hi + '万円';
  return '想定年収は面談でお伝えします';
}
function companyText(j) { return j.companyPublic ? j.company : '企業名は面談でお伝えします'; }

// 求人が無いとき（0 件・読めない・求人が無くなっていた）の表示。from はどこのボタンかの印
function noJobsHtml(from) {
  return '<div class="empty card line no-jobs"><p style="margin:0;font-weight:700">非公開の求人も含めて、面談でご紹介します</p>' +
    '<p style="margin:16px 0 0"><a class="btn btn-main btn-cta" href="' + escapeHtml(bookingHref(from)) + '" data-booking="' + escapeHtml(from) + '">無料でキャリア相談する</a></p></div>';
}

// 求人のカード（一覧・トップの新着で使う 1 つの部品）
function jobCard(j) {
  return '<a class="card line job-card" href="/hashtag/job.html?id=' + encodeURIComponent(j.id) + '">' +
    '<p class="job-title">' + escapeHtml(j.title) + '</p>' +
    '<p class="note" style="margin:0">' + escapeHtml(areaText(j)) + '・' + escapeHtml(salaryText(j)) + '</p>' +
    '</a>';
}
function renderJobList(el, jobs, emptyFrom) {
  if (!el) return;
  if (!jobs.length) { el.innerHTML = noJobsHtml(emptyFrom || 'jobs-empty'); el.classList.add('is-empty'); return; }
  el.classList.remove('is-empty');
  el.innerHTML = jobs.map(jobCard).join('');
}

// トップの「新着の求人」（新しい順に 3 件）
function renderNewJobs(el) {
  if (!el) return;
  loadHpJobs().then(function (jobs) { renderJobList(el, jobs.slice(0, 3), 'top-jobs-empty'); });
}

// 求人一覧のページ：勤務地で絞り込む（勤務地は載っている求人の都道府県から作る。職種の絞り込みは C-534 でなくした）
function renderJobsPage(el, form) {
  if (!el) return;
  loadHpJobs().then(function (jobs) {
    var sel = form ? form.querySelector('#f-area') : null;
    if (!jobs.length || !sel) {
      if (form) form.hidden = true;
      renderJobList(el, jobs, 'jobs-empty');
      return;
    }
    var prefs = [];
    jobs.forEach(function (j) { (j.prefectures || []).forEach(function (p) { if (prefs.indexOf(p) < 0) prefs.push(p); }); });
    var hasNationwide = jobs.some(function (j) { return j.nationwide; });
    sel.innerHTML = '<option value="">すべて</option>' + (hasNationwide ? '<option value="全国">全国</option>' : '') +
      prefs.map(function (p) { return '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>'; }).join('');
    form.hidden = false;
    var draw = function () {
      var v = sel.value;
      var list = !v ? jobs : jobs.filter(function (j) {
        // 全国の求人はどの都道府県で探しても出す
        return v === '全国' ? j.nationwide : j.nationwide || (j.prefectures || []).indexOf(v) >= 0;
      });
      renderJobList(el, list, 'jobs-empty');
    };
    sel.addEventListener('change', draw);
    draw();
  });
}

// 求人ごとのページ（?id= の求人。無い・載せるのをやめた・読めないときは「面談でご紹介します」）
function renderJobDetail(el) {
  if (!el) return;
  var id = new URLSearchParams(location.search).get('id');
  loadHpJobs().then(function (jobs) {
    var j = jobs.filter(function (x) { return x.id === id; })[0];
    if (!j) { el.innerHTML = noJobsHtml('job-missing') + '<p style="margin:24px 0 0"><a class="btn btn-sub" href="/hashtag/jobs.html">求人一覧へ</a></p>'; return; }
    document.title = j.title + '｜求人の詳細｜ハッシュタグ';
    var rows = [
      ['仕事内容', j.jobDescription],
      ['応募条件', j.requiredConditions],
      ['給与', salaryText(j)],
      ['勤務地', areaText(j)],
      ['勤務時間', j.workHours],
      ['残業', j.overtime],
      ['休日・休暇', [j.holiday, j.annualHolidays ? '年間休日 ' + j.annualHolidays + '日' : ''].filter(Boolean).join('\n')],
      ['福利厚生', (j.benefits || []).join('・')],
      ['魅力', (j.appeals || []).join('\n\n')]
    ].filter(function (r) { return r[1]; });
    el.innerHTML =
      '<div class="job-head">' +
      '<p class="note" style="margin:0">' + escapeHtml(companyText(j)) + '</p>' +
      '<h2>' + escapeHtml(j.title) + '</h2></div>' +
      '<dl class="job-dl">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + textHtml(r[1]) + '</dd>'; }).join('') + '</dl>' +
      '<div class="job-cta"><a class="btn btn-main btn-cta" href="' + escapeHtml(bookingHref('job')) + '" data-booking="job">この求人について相談する</a><a class="btn btn-sub" href="/hashtag/jobs.html">求人一覧へ</a></div>';
  });
}
