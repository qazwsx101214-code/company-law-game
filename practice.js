"use strict";
const KEY = "companylaw-v04",
  legacy = "companylaw-v03";
let replay = null,
  storageProblem = "",
  locked = false;
const triple = (v, test) => Array.isArray(v) && v.length === 3 && v.every(test);
const entries = (v) =>
  Array.isArray(v) &&
  v.every(
    (a) =>
      Array.isArray(a) &&
      a.length === 5 &&
      a.every((x) => typeof x === "string"),
  );
function validate(x) {
  if (
    !x ||
    x.version !== 3 ||
    !Number.isInteger(x.step) ||
    x.step < 0 ||
    x.step > T.length ||
    !triple(x.shares, (n) => Number.isSafeInteger(n) && n > 0) ||
    !triple(x.founders, (v) => typeof v === "string") ||
    !Number.isFinite(x.authorized) ||
    !Number.isFinite(x.cash) ||
    !Number.isFinite(x.price) ||
    ![x.docs, x.journal, x.cases].every(
      (a) => Array.isArray(a) && a.every(Boolean),
    ) ||
    !entries(x.extra) ||
    (x.step >= 4 && !triple(x.directors, (v) => typeof v === "string")) ||
    (x.step >= 6 && !Number.isFinite(x.newauth)) ||
    (x.step >= 9 && !Number.isFinite(Date.parse(x.meeting))) ||
    (x.side &&
      (!Array.isArray(x.side.tiles) ||
        x.side.tiles.length !== 8 ||
        ![x.side.open, x.side.pairs, x.side.budget].every(Array.isArray))) ||
    (x.branch != null &&
      (!Number.isInteger(x.branch) || !crisis[x.branch] || !x.checkpoint))
  )
    throw Error("不相容或不完整的存檔");
  if (x.checkpoint) validate(x.checkpoint);
  for (const key of ["attend", "yes", "newauth"])
    if (x[key] != null && !Number.isFinite(x[key])) throw Error("數值格式錯誤");
  if (x.starts != null) {
    if (!Array.isArray(x.starts) || x.starts.length > T.length)
      throw Error("快照格式錯誤");
    x.starts.forEach((start, i) => {
      if (start == null) return;
      const values = Object.fromEntries(fields.map((k) => [k, start[k]]));
      validate({ ...fresh(), ...values, step: i });
    });
  }
  return x;
}
let pendingBackup = null;
function readSave() {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(legacy);
    if (raw === null) return migrate(fresh());
    const data = JSON.parse(raw);
    const needsBackup = !data.progress && localStorage.getItem(KEY) !== null;
    const result = validate(migrate(data));
    if (needsBackup) pendingBackup = raw;
    return result;
  } catch (e) {
    locked = true;
    storageProblem = "無法讀取原檔，已停止自動儲存。請匯入有效備份。";
    return migrate(fresh());
  }
}
function backup() {
  const previous = localStorage.getItem(KEY);
  if (previous !== null) localStorage.setItem(KEY + "-backup", previous);
  locked = false;
  storageProblem = "";
}
function save() {
  if (dev || replay || locked) return;
  try {
    if (pendingBackup !== null) {
      if (localStorage.getItem(KEY + "-before-ids") === null)
        localStorage.setItem(KEY + "-before-ids", pendingBackup);
      pendingBackup = null;
    }
    localStorage.setItem(KEY, JSON.stringify(s));
    storageProblem = "";
  } catch (e) {
    storageProblem = "儲存失敗，請立即匯出備份。";
  }
}
function restoreBackup(key) {
  if (dev || replay) return;
  try {
    const data = validate(migrate(JSON.parse(localStorage.getItem(key))));
    if (confirm("要還原存檔？目前進度將先備份。")) {
      backup();
      s = data;
      err = "";
      render();
    }
  } catch (e) {
    fail("無可用備份或空間不足。");
  }
}
// Only values used in the task forms. Never nest a history or a checkpoint.
const fields = [
  "name",
  "founders",
  "shares",
  "price",
  "paid",
  "authorized",
  "cash",
  "directors",
  "supervisor",
  "meeting",
  "location",
  "attend",
  "yes",
  "newauth",
];
function capture() {
  const id = s.step;
  if (replay || !T[id] || s.branch != null) return;
  if (!Array.isArray(s.starts)) s.starts = [];
  if (!s.starts[id])
    s.starts[id] = clone(Object.fromEntries(fields.map((k) => [k, s[k]])));
}
function replayTask(i, mode) {
  if (dev || replay || !T[i] || !isDone(i)) return;
  const start = s.starts?.[i];
  const state = clone(s);
  if (start) for (const k of fields) state[k] = start[k];
  else {
    // V0.3 and the trial have no reliable pre-action state.
    if (i <= 11 && s.step >= 12)
      state.authorized =
        Number(/^股份總數 (\d+)/.exec(s.docs[1]?.text)?.[1]) ||
        Math.max(total(), s.newauth - 1);
    if (i <= 2) state.cash = 0;
    else if (i <= 28 && s.step > 28) state.cash -= 2000000;
  }
  replay = {
    main: s,
    result: null,
    mode,
    source: start ? "任務起點" : "舊檔重建",
  };
  s = Object.assign(state, {
    step: i,
    room: T[i][0],
    tab: "office",
    branch: null,
    checkpoint: null,
  });
  s.docs = s.docs.slice(0, i);
  delete s.side;
  err = "";
  render();
  if (mode === "法律複習") advisor();
}
function exitReplay() {
  if (!replay) return;
  s = replay.main;
  replay = null;
  err = "";
  render(false);
}
const hints = [
  "確認公司名稱，兩位發起人的姓名須相異且不能與你重複。",
  "核對認購合計與章程總數，填妥地址與營業項目後簽署。",
  "將每人認購股數乘以票面金額，逐筆比對。",
  "董事須包含你，監察人不可與董事同名。",
  "檢查四份文件並確認送件。",
  "提高股份總數，說明擴張理由。",
  "逐一勾選董事和監察人，檢查發送日期。",
  "先算出席人數，再看同意票是否超過出席人數的一半。",
  "檢查發信日與會議日的間隔、修章前後股數和三位收件人。",
  "完成配對與設備、人員預算。若同意票仍不足，可協商縮小規模。",
  "核對主席、結果與分發日期，完成簽章及分發。",
  "核對新舊股份總數後送件。",
];
function advisor(q = 0) {
  const i = Math.min(s.step, T.length - 1),
    t = T[i],
    a = laws.find((x) => x[0] === t[2]),
    r = NEW[i - 12];
  const topics = ["本案爭點", "規範目的", "如何填寫", "學說、實務與來源"];
  const answers = [
    caseRules[i - 12] || a[3],
    {
      preferred:
        "第 17 頁以監督獨立性說明限制複數票的理由。若同一人能同時控制董事與監察人，誰來監督交易？第 20 頁另談章程自治與企業需求。",
      impairment:
        "第 31–32 頁可從避免多數股東片面削減既有保障，理解為何要另聽取受影響股東意見。",
      judgment:
        "第 137 頁強調權利義務平衡。若只看成敗，決策當時合理但風險較高的方案也可能遭到事後苛責。",
      merger:
        "釋字第 770 號從財產權出發，要求兼顧企業發展、決策資訊及對價公平的有效救濟。",
    }[slots[i]] || (i < 12 ? a[4] : "本案規範目的待核對。"),
    hints[i] || r[5],
    "下方導讀依 F100 PDF 頁序編排。講義所引裁判為轉述，未獨立核對者請以原文為準。外部補充與案例練習不代表教師立場。",
  ];
  const d = $("counsel");
  d.innerHTML =
    "<h2>法務長｜陳以寧</h2><p>" +
    esc(t[1]) +
    " · 預設問答</p>" +
    topics
      .map(
        (x, j) =>
          '<button aria-pressed="' +
          (q === j) +
          '" onclick="advisor(' +
          j +
          ')">' +
          x +
          "</button>",
      )
      .join("") +
    '<p class="note">' +
    esc(answers[q]) +
    "</p><small>教學草稿 · 來源待核對</small><br><button onclick=\"this.closest('dialog').close()\">返回原畫面</button>";
  d.querySelector("button:last-child").insertAdjacentHTML(
    "beforebegin",
    guide(i),
  );
  if (!d.open) d.showModal();
  if (!dev && !replay && !locked) {
    if (!Array.isArray(s.consulted)) s.consulted = [];
    if (!s.consulted.includes(i)) {
      s.consulted.push(i);
      save();
    }
  }
}
function showStudy(section) {
  const img = document.createElement("img");
  img.src =
    "./assets/study-" +
    (s.step < 5 ? 0 : s.step < 16 ? 1 : s.step < 23 ? 2 : 3) +
    ".jpg";
  img.alt = "暫用概念圖 · " + T[s.step][1];
  img.onerror = () => img.replaceWith("暫用插圖未載入");
  section.querySelector(".chapter").after(img);
}
const draw = render;
render = function (persist = true) {
  capture();
  draw();
  if (persist) save();
  const v = $("view"),
    section = v.querySelector("section");
  $("mode").textContent = replay
    ? replay.mode + " · " + replay.source + "（不儲存）"
    : "主線 " + completed().length + "/" + T.length;
  $("back").hidden = !replay;
  drawDeveloper();
  if (storageProblem) {
    const p = document.createElement("p");
    p.className = "error";
    p.textContent = storageProblem;
    v.prepend(p);
  }
  if (replay) {
    document
      .querySelectorAll("aside button")
      .forEach((b) => (b.disabled = true));
    if (replay.result !== null) {
      section.innerHTML =
        "<h2>複習完成</h2><pre>" +
        esc(replay.result) +
        "</pre>" +
        action("返回主線", "exitReplay()");
      return;
    }
  }
  if (s.tab === "office" && T[s.step]?.[0] === s.room) {
    if (replay?.mode !== "程序複習") showStudy(section);
    section
      .querySelector(".chapter")
      .insertAdjacentHTML("afterend", guide(s.step));
    section
      .querySelectorAll("label:has(input:not([type=checkbox]),textarea,select)")
      .forEach((label) => {
        const b = document.createElement("button");
        b.textContent = "詢問法務";
        b.onclick = () => advisor(2);
        label.after(b);
      });
  }
  if (s.tab === "journal") {
    section.insertAdjacentHTML(
      "afterbegin",
      "<h2>案件檔案室</h2><p>複習不儲存。舊檔缺少起始資料時，以現有公司資料重建。</p>" +
        completed()
          .map(
            (i) =>
              '<div class="archive"><b>' +
              esc(T[i][1]) +
              "</b><br>" +
              ["完整重玩", "程序複習", "法律複習"]
                .map((m) => action(m, "replayTask(" + i + ",'" + m + "')"))
                .join("") +
              "</div>",
          )
          .join(""),
    );
  }
  if (s.tab === "law") {
    const ids = Array.isArray(s.consulted)
      ? T.filter((_, i) => s.consulted.includes(i))
      : [];
    section
      .querySelector("h2")
      .after("已諮詢案件 · " + (ids.map((t) => t[1]).join("、") || "尚無紀錄"));
  }
  if (s.tab === "settings")
    section.insertAdjacentHTML(
      "beforeend",
      (localStorageSafeBackup()
        ? action("還原升級前 V0.4", "restoreBackup(KEY+'-before-ids')")
        : "") +
        action("還原原始 V0.3／試玩檔", "restoreBackup(legacy)") +
        action("還原上次備份", "restoreBackup(KEY+'-backup')"),
    );
};
function localStorageSafeBackup() {
  try {
    return !!localStorage.getItem(KEY + "-before-ids");
  } catch {
    return false;
  }
}
const directTest = slot(new URLSearchParams(location.search).get("test")) >= 0;
s = readSave();
if (directTest) jump(slot(new URLSearchParams(location.search).get("test")));
else render();
