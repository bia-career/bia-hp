// ホームページの設定（1 か所）。「無料でキャリア相談」の行き先はここだけで変える
// 予約ページは Piqon の /book（2026-12-04 本番。ch=hp でホームページ経由の予約になる）。URL に個人情報は入れない
window.HASHTAG_CONFIG = {
  BOOKING_URL: 'https://piqon.bia-career.com/book?ch=hp',

  // 求人の読み込み先（2026-12-13 C-534）。Piqon の公開の口。Piqon の求人ページの「掲載」→「ホームページ」を「掲載中」にした求人だけが出る
  // 0 件・読めないときは「非公開の求人も含めて、面談でご紹介します」と相談のボタン（assets/jobs.js）
  JOBS_URL: 'https://piqon.bia-career.com/api/public/hp-jobs',

  // LINE の相談の行き先（1 か所）。ホームページ専用の経路（2026-11）
  // リンクに data-line を付けると、ここの URL になる（相談の帯・よくある質問の答えの中）
  LINE_URL: 'https://lin.ee/qq1v7gG',

  // 企業の方のお問い合わせフォームの送り先（C-547・2026-12-13）。お問い合わせのページ（/contact.html#company）の自前のフォームが、ここへ JSON で送る
  // Piqon が受け取って保存し、担当にメールで知らせる（Piqon 側は組 A が作る。項目・返事の形は docs/HANDOFF.md「企業の方のフォーム」）
  // URL は組 A が決める（今は仮）。決まったらこの 1 行を書き換える。空（''）にすると、送るときに「送れませんでした（メール・Google フォームの案内）」を出す
  CORP_INQUIRY_URL: 'https://piqon.bia-career.com/api/public/corp-inquiry',

  // 予備の Google フォーム（2026-11 から使っていたもの）。自前のフォームで送れなかったときの案内にだけ使う（data-corp-contact）
  CORP_CONTACT_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSdxHrxVS_SncdiXlNGNjn_Nxk2ewwiHd40cv8X9rzTHxWgQIA/viewform',

  // 採用ページのエントリーのフォームの送り先（2026-12-14）。ページの中の ENTRY のフォーム（assets/entry-form.js）が、ここへ JSON で送る
  // Piqon が受け取って保存し、担当にメールで知らせ、送った方へ受け付けのメールを返す（Piqon 側は組 A が作る。項目は docs/HANDOFF.md「採用のエントリーのフォーム」）
  // URL は組 A が決める（今は仮）。決まったらこの 1 行を書き換える。空（''）にすると、送るときに「送れませんでした（メール・Google フォームの案内）」を出す
  RECRUIT_ENTRY_POST_URL: 'https://piqon.bia-career.com/api/public/recruit-entry',

  // 予備の Google フォーム（2026-12-13 まで使っていた応募フォーム。新卒・中途とも同じ）。エントリーのフォームで送れなかったときの案内にだけ使う
  RECRUIT_ENTRY_URL: {
    new: 'https://forms.gle/y8prBTsdwqu2tVwK9',
    career: 'https://forms.gle/y8prBTsdwqu2tVwK9'
  },

  // トップのオープニング（DESIGN-SPEC.md 11 章）
  // 'type'  … 空の入力欄に「hashtag」を打ち込み、左上のロゴになって入れ替わる（約 3 秒）
  // 'empty' … 空の入力欄でカーソルが点滅して、画面ごと消える（約 2.2 秒）
  // 'off'   … オープニングを出さない
  INTRO_MODE: 'type',

  // 会社のトップ（/）のオープニング（DESIGN-SPEC.md 16 章）：'type'＝BIA のロゴ → ビジョンを打ち込む → 見出しへ（約 3 秒）／'off'＝出さない
  BIA_INTRO: 'type'
};
