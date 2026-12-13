"use strict";
const $ = (id) => document.getElementById(id),
  esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const clone = (x) => JSON.parse(JSON.stringify(x));
const fresh = () => ({
  version: 3,
  step: 0,
  room: "籌備室",
  tab: "office",
  name: "遠川科技",
  founders: ["你", "沈柏言", "林予安"],
  shares: [3000, 4000, 3000],
  paid: [0, 0, 0],
  authorized: 20000,
  price: 100,
  cash: 0,
  docs: [],
  journal: [],
  extra: [],
  cases: [],
  branch: null,
  checkpoint: null,
});
let s,
  err = "";
function go(room) {
  s.room = room;
  s.tab = "office";
  err = "";
  render();
}
function tab(t) {
  if (dev && !["office", "law", "docs"].includes(t)) return;
  s.tab = t;
  err = "";
  render();
}
function fail(t) {
  err = t;
  let el = $("view").querySelector(".error");
  if (!el) {
    el = document.createElement("p");
    el.className = "error";
    $("view").prepend(el);
  }
  el.textContent = t;
  el.scrollIntoView({ block: "center" });
}
function val(id) {
  return $(id).value.trim();
}
function num(id) {
  return Number(val(id));
}
function checked(id) {
  return $(id).checked;
}
function field(id, label, value = "", type = "text") {
  return `<label>${label}<input id="${id}" type="${type}" value="${esc(value)}"></label>`;
}
function check(id, label) {
  return `<label><input type="checkbox" id="${id}"> ${label}</label>`;
}
function action(label, fn = "execute()") {
  return `<button class="primary" onclick="${fn}">${label}</button>`;
}
function finish(doc) {
  if (replay) {
    replay.result = doc;
    render();
    return;
  }
  s.docs.push({ title: T[s.step][1], text: doc });
  s.journal.push({ task: T[s.step][1], role: role(), law: T[s.step][2] });
  advanceTask();
  err = "";
  render();
}
function role() {
  return s.step < 4 ? "發起人" : s.step === 4 ? "董事長（籌設中）" : "董事長";
}
function legal(id) {
  let a = laws.find((x) => x[0] === id);
  return `<div class="note"><b>法務指引（待核對）｜${esc(a[1])}</b><p>${esc(a[3])}</p><b>為什麼？</b> ${esc(a[4])}<br><small>${esc(a[2])}；規範目的為教學分析，非官方立法理由。</small></div>`;
}
function total() {
  return s.shares.reduce((a, b) => a + b, 0);
}
function roster() {
  return `<table><tr><th>股東</th><th>股份</th><th>比例</th></tr>${s.founders.map((n, i) => `<tr><td>${esc(n)}</td><td>${s.shares[i]}</td><td>${((s.shares[i] / total()) * 100).toFixed(1)}%</td></tr>`).join("")}</table>`;
}
function form() {
  switch (s.step) {
    case 0:
      return `<p>你與兩位合作夥伴準備成立非公開發行股份有限公司。三人皆為具完全行為能力的虛構成年人。</p>${field("name", "公司名稱（不含公司種類）", s.name)}${field("f1", "共同發起人一", s.founders[1])}${field("f2", "共同發起人二", s.founders[2])}${action("簽署發起人名冊")}`;
    case 1:
      return `<p>設定票面金額股與章程股份總數，首次發行可以少於章程總數。</p>${field("auth", "章程股份總數", s.authorized, "number")}${field("price", "每股票面金額（元）", s.price, "number")}${s.founders.map((n, i) => field("sh" + i, esc(n) + " 認購股數", s.shares[i], "number")).join("")}${field("address", "公司所在地", "臺北市")}${field("business", "營業項目（模擬）", "資訊服務")}${check("sign", "全體發起人同意並簽署章程")}${action("保存章程")}`;
    case 2:
      return `<p>財務部收到三筆認股款，請逐筆核對金額。每股 ${s.price} 元。</p>${roster()}${s.founders.map((n, i) => field("pay" + i, esc(n) + " 實際入帳金額（應繳 " + s.shares[i] * s.price + " 元）", 0, "number")).join("")}${action("確認資金入帳")}`;
    case 3:
      return `<p>本情境採三董事、一監察人；發起人全體同意候選人，模擬完成選任及董事長互選。</p>${s.founders.map((n, i) => field("d" + i, "董事 " + (i + 1), n)).join("")}${field("sup", "監察人（不得兼任董事）", "陳雅文")}${check("elect", "記錄全體發起人同意選任及三位董事同意互選你為董事長")}${action("保存選任紀錄")}`;
    case 4:
      return `<p>登記服務：核對前面建立的文件。本關模擬主管機關審查，不是真實登記。</p>${s.docs.map((d) => `<p>✓ ${esc(d.title)}</p>`).join("")}${check("submit", "董事長確認送件，附章程、出資及選任紀錄")}${action("送件並完成模擬登記")}`;
    case 5:
      return `<p>投資人來信：公司預計擴張，需要提高章程股份總數，未來才能分次發行更多股份。此次只修章，不立即發行新股。</p>${field("newauth", "擬修正股份總數", s.authorized + 10000, "number")}${field("reason", "修章理由", "預留未來擴張所需股份")}${action("建立修章議案")}`;
    case 6:
      return `<p>董事會預定 2027-06-10，今日 2027-06-01。依本情境普通非公開發行公司，安排至少三日前通知董事及監察人（§204，無緊急例外）。</p>${field("bd", "發送日期", "2027-06-01", "date")}${s.directors.map((n, i) => check("b" + i, "通知董事 " + esc(n))).join("")}${check("supnotice", "通知監察人 " + esc(s.supervisor))}${action("發送董事會通知")}`;
    case 7:
      return `<p>2027-06-10｜董事會。每位董事一票，請登記實際出席及表決。情境中三位董事皆願意支持召集。</p>${s.directors.map((n, i) => `<label>${esc(n)}<select id="v${i}"><option value="absent">未出席</option><option value="yes">出席／同意</option><option value="no">出席／反對</option></select></label>`).join("")}${action("記錄董事會決議")}`;
    case 8:
      return `<p>今日 2027-06-10。預定 2027-06-25 召開股東臨時會。非公開發行公司須至少10日前通知。修章主要內容：股份總數 ${s.authorized} → ${s.newauth}。</p>${roster()}${field("nd", "發信日期", "2027-06-10", "date")}${field("md", "會議日期", "2027-06-25", "date")}${field("loc", "會議地點", "公司會議室")}${field("agenda", "召集事由及主要內容", `修正章程股份總數：${s.authorized} 股改為 ${s.newauth} 股`)}${s.founders.map((n, i) => check("n" + i, "寄送通知給 " + esc(n))).join("")}${action("發送股東會通知")}`;
    case 9:
      return `<p>${esc(s.meeting)}｜你是主席。普通股每股一票。本情境無代理、無表決權限制及利害迴避。三位股東均支持修章。</p>${roster()}${s.founders.map((n, i) => `<label>${esc(n)}<select id="g${i}" onchange="previewVotes()"><option value="absent">未出席</option><option value="yes">出席／同意</option><option value="no">出席／反對</option><option value="abstain">出席／棄權</option></select></label>`).join("")}<div class="note" id="votes">請登記出席及表決。</div>${action("宣布表決結果")}`;
    case 10:
      return `<p>會議日期 ${esc(s.meeting)}；出席 ${s.attend} 股，同意 ${s.yes} 股。請建立正式紀錄。</p>${field("chair", "主席", "你")}${field("minutes", "議事經過及結果", `修章案經表決通過，出席 ${s.attend} 股，同意 ${s.yes} 股`)}${field("dist", "分發日期", s.meeting, "date")}${check("signed", "主席簽章並永久保存")}${check("distributed", "分發給全體股東")}${action("保存並分發議事錄")}`;
    case 11:
      return `<p>章程股份總數將由 ${s.authorized} 股變更為 ${s.newauth} 股。已發行股數及現金不因本次修章而增加。</p>${check("change", "附修章決議及新版章程，提交模擬變更登記")}${action("完成變更登記")}`;
    default:
      return "";
  }
}
function days(a, b) {
  return (Date.parse(b) - Date.parse(a)) / 86400000;
}
function votes(prefix, weights) {
  let a = 0,
    y = 0;
  weights.forEach((w, i) => {
    let v = val(prefix + i);
    if (v !== "absent") a += w;
    if (v === "yes") y += w;
  });
  return [a, y];
}
function previewVotes() {
  let [a, y] = votes("g", s.shares);
  $("votes").textContent =
    `出席 ${a}/${total()} 股（需至少 ${Math.ceil((total() * 2) / 3)}）；同意 ${y}/${a} 票（需過半）。`;
}
function execute() {
  let i = s.step;
  switch (i) {
    case 0:
      if (
        !val("name") ||
        !val("f1") ||
        !val("f2") ||
        new Set(["你", val("f1"), val("f2")]).size !== 3
      )
        return fail("請填寫不同的發起人姓名及公司名稱。");
      s.name = val("name");
      s.founders = ["你", val("f1"), val("f2")];
      return finish(s.name + "股份有限公司／" + s.founders.join("、"));
    case 1: {
      let a = num("auth"),
        p = num("price"),
        sh = [0, 1, 2].map((j) => num("sh" + j));
      if (
        ![a, p, ...sh].every(
          (n) => Number.isSafeInteger(n) && n > 0 && n <= 100000000,
        ) ||
        sh.reduce((x, y) => x + y) > a ||
        !val("address") ||
        !val("business") ||
        !checked("sign")
      )
        return fail("請確認正整數、首次認股不超過章程總數、章程資料及簽署。");
      s.authorized = a;
      s.price = p;
      s.shares = sh;
      return finish(
        `股份總數 ${a}；每股 ${p} 元；首次發行 ${total()} 股；所在地 ${val("address")}；營業 ${val("business")}`,
      );
    }
    case 2: {
      let p = s.shares.map((n, j) => num("pay" + j));
      if (p.some((n, j) => n !== s.shares[j] * s.price))
        return fail("股款尚未與認股金額一致，請核對每筆。");
      s.paid = p;
      s.cash = p.reduce((a, b) => a + b);
      return finish("實收股款 " + s.cash + " 元");
    }
    case 3: {
      let d = [0, 1, 2].map((j) => val("d" + j)),
        u = val("sup");
      if (
        !d.includes("你") ||
        !u ||
        d.some((x) => !x) ||
        new Set([...d, u]).size !== 4 ||
        !checked("elect")
      )
        return fail("需三位不同董事（含你）、一位不同監察人及選任紀錄。");
      s.directors = d;
      s.supervisor = u;
      return finish(
        "董事：" + d.join("、") + "；監察人：" + u + "；董事長：你",
      );
    }
    case 4:
      if (!checked("submit")) return fail("請確認送件。");
      return finish("模擬設立登記完成");
    case 5:
      if (
        !Number.isSafeInteger(num("newauth")) ||
        num("newauth") <= s.authorized ||
        !val("reason")
      )
        return fail("本任務需提高章程股份總數並填寫理由。");
      s.newauth = num("newauth");
      return finish(`擬修章：${s.authorized} → ${s.newauth}；${val("reason")}`);
    case 6:
      if (
        !(
          days(val("bd"), "2027-06-10") >= 3 &&
          days("2027-06-01", val("bd")) >= 0
        ) ||
        ![0, 1, 2].every((j) => checked("b" + j)) ||
        !checked("supnotice")
      )
        return fail("通知須符合本情境三日前期限，且通知全體董事與監察人。");
      return finish("董事會通知發送：" + val("bd"));
    case 7: {
      let [a, y] = votes("v", [1, 1, 1]);
      if (a <= 1.5 || y <= a / 2)
        return fail(
          `出席 ${a} 人，同意 ${y} 人，未達普通決議門檻。可重新安排模擬會議。`,
        );
      return finish(`董事會出席 ${a} 人，同意 ${y} 人，通過召集案`);
    }
    case 8:
      if (
        !(
          days(val("nd"), val("md")) >= 10 && days("2027-06-10", val("nd")) >= 0
        ) ||
        !val("loc") ||
        !val("agenda").includes(String(s.newauth)) ||
        !val("agenda").includes(String(s.authorized)) ||
        ![0, 1, 2].every((j) => checked("n" + j))
      )
        return fail(
          "請確認至少10日前發信、通知全體股東、地點及修章前後股份總數。",
        );
      s.meeting = val("md");
      s.location = val("loc");
      return finish(
        `${val("nd")} 發信；${s.meeting} 開會；${s.location}；${val("agenda")}`,
      );
    case 9: {
      let [a, y] = votes("g", s.shares);
      if (a * 3 < total() * 2 || y * 2 <= a)
        return fail(
          `出席 ${a} 股，同意 ${y} 股，修章特別決議未通過。請重新安排模擬會議。`,
        );
      s.attend = a;
      s.yes = y;
      return finish(`出席 ${a} 股，同意 ${y} 股；修章通過`);
    }
    case 10:
      if (
        !val("chair") ||
        !val("minutes") ||
        !(
          days(s.meeting, val("dist")) >= 0 &&
          days(s.meeting, val("dist")) <= 20
        ) ||
        !checked("signed") ||
        !checked("distributed")
      )
        return fail("確認主席、議事經過、簽章保存及會後20日內分發。");
      return finish(
        `${s.meeting}／${s.location}／主席 ${val("chair")}／${val("minutes")}／分發 ${val("dist")}`,
      );
    case 11:
      if (!checked("change")) return fail("請確認變更登記送件。");
      s.authorized = s.newauth;
      return finish("新版章程股份總數 " + s.authorized);
  }
}
const crisis = [
  ["存檔點", "公司準備擴張，股東期待參與重大決策。"],
  [
    "資訊斷裂",
    "假設通知保障不存在，控制股東在其他股東不知情下推動重大資產出售；另假設其他決議要件已滿足。",
  ],
  ["資金撤離", "設備出售後產能下降，投資人因治理疑慮撤回融資承諾。"],
  ["債務到期", "營收下降、銀行不續貸、供應商要求現金交易。"],
  [
    "終局：破產",
    "在此假設案件中，公司無法清償到期債務，進入破產程序。通知保障欠缺不是必然破產原因，而是這條因果鏈的起點。",
  ],
];
function startCase() {
  s.checkpoint = clone({ ...s, checkpoint: null, branch: null });
  s.branch = 0;
  s.tab = "case";
  render();
}
function advance() {
  if (s.branch < 4) s.branch++;
  render();
}
function restore() {
  let c = s.checkpoint;
  if (!c) return;
  c.cases = [...new Set([...c.cases, "通知保障危機"])];
  s = c;
  s.tab = "office";
  render();
}
function download() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
  );
  a.download = "company-law-v04-save.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function loadFile(input, kind) {
  const target = s;
  try {
    let x = JSON.parse(await input.files[0].text());
    if (dev || target !== s || replay) return;
    if (kind === "save") {
      validate(migrate(x));
      backup();
      s = x;
    } else {
      if (
        !Array.isArray(x.entries) ||
        !x.entries.every(
          (a) =>
            Array.isArray(a) &&
            a.length === 5 &&
            a.every((v) => typeof v === "string"),
        )
      )
        throw Error("更新包格式不符");
      s.extra.push(...x.entries);
    }
    err = "";
    render();
  } catch (e) {
    fail("匯入失敗：" + e.message);
  }
}
function reset() {
  if (!dev && !replay && confirm("確定清除目前公司？建議先匯出存檔。")) {
    try {
      backup();
    } catch (e) {
      return fail("備份失敗，未清除進度。");
    }
    err = "";
    s = migrate(fresh());
    render();
  }
}
function render() {
  $("head").innerHTML =
    `<small>目前職務</small><br><b>${role()}</b> · ${esc(s.name)}`;
  $("nav").innerHTML = [
    ["office", "公司主線"],
    ["law", "法律資料庫"],
    ["docs", "公司檔案"],
    ["journal", "案件檔案室"],
    ["case", "平行世界"],
    ["settings", "存檔與更新"],
  ]
    .map(
      ([k, n]) =>
        `<button class="${s.tab === k ? "active" : ""}" onclick="tab('${k}')">${n}</button>`,
    )
    .join("");
  $("map").innerHTML = [
    ["4F", "董事長辦公室", "董事會議室"],
    ["3F", "股東會議室", "法務部"],
    ["2F", "財務部", "股務部"],
    ["1F", "籌備室", "登記服務"],
    ["B1", "檔案室"],
  ]
    .map(
      ([f, ...rooms]) =>
        `<div class="floor">${f}</div>` +
        rooms
          .map(
            (r) =>
              `<button ${s.step < 5 && !["籌備室", "登記服務", "財務部", "法務部", "檔案室"].includes(r) ? "disabled" : ""} class="${s.room === r ? "active" : ""}" onclick="go('${r}')">${r}${T[s.step]?.[0] === r ? " •" : ""}</button>`,
          )
          .join(""),
    )
    .join("");
  $("tasks").innerHTML =
    `<progress value="${completed().length}" max="${T.length}"></progress><small>${completed().length}/${T.length} 完成</small>` +
    order
      .map(slot)
      .map(
        (i) =>
          `<div class="task ${isDone(i) ? "done" : i === s.step ? "current" : ""}">${isDone(i) ? "✓" : i === s.step ? "→" : "○"} ${T[i][1]}<br><small>${T[i][0]}</small></div>`,
      )
      .join("");
  let h = `<div class="stats"><div><small>公司現金（元）</small><b>${Number(s.cash).toLocaleString()}</b></div><div><small>已發行股份</small><b>${s.step >= 5 ? total() : 0}</b></div><div><small>章程股份總數</small><b>${s.step >= 2 ? s.authorized : "—"}</b></div></div>`;
  if (err) h += `<p class="error">${esc(err)}</p>`;
  if (s.tab === "office") {
    h += `<section><small>${s.step < 5 ? "CHAPTER 01 / 創業籌備" : "CHAPTER 02 / 股東會"} · ${esc(s.room)}</small><h2>${esc(s.room)}</h2>`;
    if (s.step === T.length)
      h +=
        "<h3>本版主線完成</h3><p>公司已完成本版引導案件。可前往平行世界、法律資料庫及職務紀錄。</p>" +
        action("體驗平行世界", "tab('case')");
    else if (s.room === "法務部" && s.room !== T[s.step][0])
      h +=
        legal(T[s.step][2]) + action("前往任務地點", `go('${T[s.step][0]}')`);
    else if (s.room !== T[s.step][0])
      h +=
        `<p>下一項任務：${T[s.step][1]}。請前往 ${T[s.step][0]}。</p>` +
        action("前往任務地點", `go('${T[s.step][0]}')`);
    else h += `<h3>${T[s.step][1]}</h3>` + legal(T[s.step][2]) + form();
    h += "</section>";
  } else if (s.tab === "law") {
    h +=
      '<section><h2>法律資料庫｜來源與內容待核對</h2><input placeholder="搜尋法條或概念" oninput="filterLaw(this.value)"><div id="lawlist"></div></section>';
  } else if (s.tab === "docs") {
    h +=
      "<section><h2>公司文件</h2>" +
      (s.docs
        .map((d) => `<h3>${esc(d.title)}</h3><pre>${esc(d.text)}</pre><hr>`)
        .join("") || "尚無文件") +
      "</section>";
  } else if (s.tab === "journal") {
    h +=
      "<section><h2>職務經歷</h2>" +
      s.journal
        .map((j) => `<p>✓ ${esc(j.task)}｜${esc(j.role)}｜${esc(j.law)}</p>`)
        .join("") +
      `<h3>危機圖鑑</h3>${s.cases.map((c) => `<p>${esc(c)}</p>`).join("")}</section>`;
  } else if (s.tab === "case") {
    h +=
      "<section><small>CASE 001 / 反事實模擬</small><h2>沒有股東會通知保障的世界</h2>";
    if (s.branch === null)
      h +=
        "<p>建立公司狀態快照，體驗虛構危機；回溯後保留案件學習紀錄。建議完成股東會通知任務後進入。</p>" +
        action("建立存檔點並進入", "startCase()");
    else {
      let i = s.branch;
      h +=
        `<progress max="4" value="${i}"></progress><h3>${crisis[i][0]}</h3><p>${crisis[i][1]}</p><div class="note">假設性資金指數：${[100, 100, 65, 15, 0][i]} / 100</div>` +
        (i < 4
          ? action("推進時間", "advance()")
          : legal("172") + action("回到原始存檔點", "restore()")) +
        `<button onclick="restore()">結束分支並回溯</button>`;
    }
    h +=
      "<small>虛構情境，非真實案例；並非違反現行法的法律效果。</small></section>";
  } else {
    h += `<section><h2>存檔與更新</h2><p>本機自動存檔；請定期匯出備份。V0.1／V0.2 不相容，舊版存檔保留於原本的儲存鍵。</p>${action("匯出存檔", "download()")}<label>匯入 V0.3／V0.4 存檔<input type="file" accept=".json" onchange="loadFile(this,'save')"></label><label>匯入法律資料更新包<input type="file" accept=".json" onchange="loadFile(this,'law')"></label><p>更新包格式：entries 為五欄字串陣列（編號、標題、來源、規則、目的）。新增資料不會自動新增程序引擎。</p><pre>{"entries":[["編號","標題","來源","規則","目的"]]}</pre><button onclick="reset()">重新開始</button></section>`;
  }
  $("view").innerHTML = h;
  if (s.tab === "law") filterLaw("");
}
function filterLaw(q) {
  $("lawlist").innerHTML = [...laws, ...s.extra]
    .filter((a) => a.join(" ").includes(q))
    .map(
      (a) =>
        `<div class="note"><h3>${esc(a[0])}｜${esc(a[1])}</h3><p>${esc(a[3])}</p><b>規範目的：</b>${esc(a[4])}<br><small>${esc(a[2])}</small></div>`,
    )
    .join("");
}
const baseForm = form,
  baseExecute = execute,
  baseRole = role,
  baseRender = render;
function side() {
  if (!s.side)
    s.side = {
      a: false,
      b: false,
      pairs: [],
      open: [],
      moves: 0,
      tiles: [2, 0, 3, 1, 0, 2, 1, 3],
      budget: [],
    };
  return s.side;
}
function flip(i) {
  let g = side();
  if (g.pairs.includes(i) || g.open.includes(i)) return;
  if (g.open.length === 2) g.open = [];
  g.open.push(i);
  if (g.open.length === 2) {
    g.moves++;
    let [a, b] = g.open;
    if (g.tiles[a] === g.tiles[b]) {
      g.pairs.push(a, b);
      g.open = [];
      if (g.pairs.length === 8) g.a = true;
    }
  }
  render();
}
function allocate(i) {
  let g = side();
  if (g.budget.includes(i)) g.budget = g.budget.filter((x) => x !== i);
  else g.budget.push(i);
  render();
}
function approveBudget() {
  let g = side();
  if (
    g.budget.reduce((n, i) => n + [3, 4, 2, 5][i], 0) !== 7 ||
    !g.budget.includes(0) ||
    !g.budget.includes(1)
  )
    return fail("預算7點，必須包含設備3點及人員4點。");
  g.b = true;
  err = "";
  render();
}
function meetingGame() {
  let g = side(),
    a = s.shares[0] + (g.a ? s.shares[1] : 0) + (g.b ? s.shares[2] : 0),
    y = s.shares[0] + (g.b ? s.shares[2] : 0) + (g.a && g.c ? s.shares[1] : 0);
  return `<p>沈柏言：「創業時的照片還沒整理好。幫我配對，我會出席，但我反對這次擴張。」</p><div class="tiles">${g.tiles.map((v, i) => `<button onclick="flip(${i})" ${g.pairs.includes(i) ? "disabled" : ""}>${g.pairs.includes(i) || g.open.includes(i) ? ["◆", "●", "▲", "■"][v] : "？"}</button>`).join("")}</div><small>配對 ${g.pairs.length / 2}/4；${g.a ? "已確認出席／反對" : "尚未確認出席"}</small><hr><p>林予安：「給我一份不超支的計畫，我才會支持。」預算7點，設備與人員必須配置。</p>${["設備 3", "人員 4", "廣告 2", "裝潢 5"].map((v, i) => `<button class="${g.budget.includes(i) ? "active" : ""}" onclick="allocate(${i})">${v}</button>`).join("")}<button onclick="approveBudget()">提交預算</button><p>${g.b ? "林予安：出席並同意" : "尚未取得支持"}</p><div class="note">出席 ${a}/${total()} 股，須 ≥ ${Math.ceil((total() * 2) / 3)}；同意 ${y}/${a} 票，須 > ${a / 2}。<progress max="${total()}" value="${a}"></progress></div><p>如果持股配置使議案無法通過，可與沈柏言協商縮小計畫範圍。</p>${g.a ? '<button onclick="compromise()">協商縮小擴張範圍</button>' : ""}${g.c ? "<p>沈柏言同意修正後方案。</p>" : ""}${action("召開會議並宣布結果")}`;
}
function compromise() {
  side().c = true;
  render();
}
form = function () {
  if (s.step === 9) return meetingGame();
  if (s.step < 12) return baseForm();
  let r = NEW[s.step - 12];
  return `<p class="dialog">${esc(r[3])}</p><p>${esc(caseRules[s.step - 12])}</p><h3>${esc(r[4])}</h3><p>操作指引：${esc(r[5])}</p>${s.step === 16 ? field("amount", "成交價與市價差額（萬元）", 0, "number") : s.step === 24 ? field("amount", "持股比例（%）", 30, "number") + field("months", "持有月數", 12, "number") : s.step === 26 ? field("amount", "已經過日數", 0, "number") : s.step === 31 ? field("amount", "提列公積（萬元）", 0, "number") : ""}<label>文件內容<textarea id="record" rows="4" placeholder="依操作指引記錄；可先使用範本"></textarea></label><button onclick="$('record').value=NEW[s.step-12][5]">帶入指引範本</button>${action("簽署並歸檔")}`;
};
execute = function () {
  if (s.step === 9) {
    let g = side(),
      a = s.shares[0] + (g.a ? s.shares[1] : 0) + (g.b ? s.shares[2] : 0),
      y =
        s.shares[0] + (g.b ? s.shares[2] : 0) + (g.a && g.c ? s.shares[1] : 0);
    if (a * 3 < total() * 2 || y * 2 <= a)
      return fail(`出席 ${a}，同意 ${y}；尚未達門檻。請完成支線或協商。`);
    s.attend = a;
    s.yes = y;
    return finish(`出席 ${a} 股；同意 ${y} 股；修章通過`);
  }
  if (s.step < 12) return baseExecute();
  if (!val("record")) return fail("請先完成文件。");
  if (s.step === 16 && num("amount") !== 200)
    return fail("300－100＝200萬元。");
  if (s.step === 24 && (num("amount") !== 30 || num("months") !== 12))
    return fail("請依本案持股證明填寫30%、12個月。");
  if (s.step === 26 && num("amount") !== 30)
    return fail("本案需模擬經過30日。");
  if (s.step === 31 && num("amount") !== 10) return fail("100萬×10%＝10萬。");
  if (s.step === 28) s.cash += 2000000;
  return finish(val("record"));
};
role = function () {
  return s.step >= 24 && s.step <= 27
    ? "少數股東（案件角色）"
    : s.step >= 16 && s.step <= 21
      ? "監察人（案件角色）"
      : baseRole();
};
render = function () {
  baseRender();
  if (s.tab === "office") {
    let el = $("view").querySelector("section");
    if (el) {
      let chapter =
        s.step < 5
          ? "序章｜創業前夕"
          : s.step < 12
            ? "第一章｜第一次分歧"
            : s.step < 16
              ? "第二章｜投資人的條件"
              : s.step < 23
                ? "第三章｜幕後的掌權者"
                : s.step < 29
                  ? "第四章｜被掏空的公司"
                  : "第五章｜重建與擴張";
      el.querySelector("small").textContent = chapter + " / " + s.room;
      let banner = document.createElement("div");
      banner.className = "chapter";
      banner.textContent = chapter;
      el.prepend(banner);
    }
  }
};
