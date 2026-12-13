"use strict";
let dev = null;
const chapters = [
  "序章｜創業前夕",
  "第一章｜第一次分歧",
  "第二章｜投資人的條件",
  "第三章｜幕後的掌權者",
  "第四章｜被掏空的公司",
  "第五章｜重建與擴張",
];
const chapterOf = (i) =>
  [5, 12, 16, 23, 29, Infinity].findIndex((end) => i < end);
function scenario(i) {
  const x = fresh();
  x.name = "遠川科技（測試）";
  x.step = i;
  x.room = T[i][0];
  x.relations = ["沈柏言、林予安為共同發起人"];
  if (i >= 3) {
    x.paid = x.shares.map((n) => n * x.price);
    x.cash = 1000000;
  }
  if (i >= 4) {
    x.directors = [...x.founders];
    x.supervisor = "陳雅文";
    x.relations.push("你擔任董事長，陳雅文負責監察");
  }
  if (i >= 6) x.newauth = 30000;
  if (i >= 9) {
    x.meeting = "2027-06-25";
    x.location = "公司會議室";
  }
  if (i >= 10) {
    x.attend = 10000;
    x.yes = 6000;
    x.relations.push("林予安支持擴張，沈柏言出席反對");
  }
  if (i >= 12) x.authorized = x.newauth;
  if (i >= 13) x.relations.push("林予安洽談優先股息，尚未增資");
  if (i >= 15) x.relations.push("宏盛控股提出代表人方案");
  if (i >= 16) x.relations.push("陳以寧協助調查採購，許明德為異議董事");
  if (i >= 19) x.relations.push("周景衡曾指示交易，沈柏言涉及供應商利益衝突");
  if (i >= 24 && i <= 28)
    x.relations.push("訴訟情境下你持股 30% 已滿一年，監察人為請求對象");
  if (i >= 29) x.cash += 2000000;
  const records = [
    "遠川科技／你、沈柏言、林予安",
    "股份總數 20000；每股 100 元；首次發行 10000 股",
    "實收股款 1000000 元",
    "董事：你、沈柏言、林予安；監察人：陳雅文",
    "模擬設立登記完成",
    "擴張提案 20000 → 30000",
    "2027-06-01 通知全體董監",
    "三位董事出席並同意召集",
    "2027-06-10 發信；2027-06-25 公司會議室修章",
    "出席 10000 股，同意 6000 股",
    "主席簽章，會議當日分發",
    "新版章程股份總數 30000",
    "成立前由發起人簽租約，成立後承受與否待查",
    "章程草案保留優先股息，尚未發行",
    "修正案削減優先股息，已列入權利比較表",
    "宏盛控股擬由法人當選並指定自然人代表",
    "同一設備成交 300 萬元，市價 100 萬元，差額 200 萬元",
    "沈柏言贊成採購，許明德異議已記錄",
    "周景衡任命財務主管，反覆指示交易，董事照辦",
    "沈柏言揭露其控制供應商，已記錄迴避",
    "交易代表方案由監察人代表公司",
    "採購價差 200 萬元；另案投資失敗分開分析",
    "已調取投資評估報告與利益關係資料",
    "董事會阻撓召集，股東擬改採代表訴訟",
    "測試股東持股 30%，已持有 12 個月",
    "已書面請求監察人就沈柏言採購案起訴",
    "請求後已滿 30 日，監察人未起訴",
    "提出採購單、控制指令、議事錄與價差證明",
    "公司獲賠 200 萬元，控制者責任另審",
    "已建立通知遲延及救濟期限時間軸",
    "已擬員工保留及原股東認購計畫，尚未發行",
    "盈餘 100 萬元，擬提列公積 10 萬元",
    "已列異議股東與債權人通知清單，未執行合併",
    "章程無授權，已拒絕保證",
  ];
  for (const j of order.slice(0, order.indexOf(slots[i])).map(slot)) {
    const [, task, law] = T[j];
    x.docs.push({
      title: task,
      text: "模擬文件｜" + (records[j] ?? NEW[j - 12][5]),
    });
    x.journal.push({ task, law, role: "測試情境" });
  }
  x.progress = {
    schema: 1,
    current: slots[i],
    done: order.slice(0, order.indexOf(slots[i])),
  };
  return x;
}
function pickTasks(chapter) {
  $("pick").innerHTML = order
    .map(slot)
    .filter((i) => chapterOf(i) === chapter)
    .map((i) => '<option value="' + i + '">' + esc(T[i][1]) + "</option>")
    .join("");
}
function openPicker() {
  $("chapter").innerHTML = chapters
    .map((name, i) => '<option value="' + i + '">' + name + "</option>")
    .join("");
  const index = s.step < T.length ? s.step : 13;
  $("chapter").value = chapterOf(index);
  pickTasks(chapterOf(index));
  $("pick").value = index;
  $("picker").showModal();
}
function jump(i) {
  if (replay || !T[i]) return;
  $("picker").close();
  dev = { main: dev ? dev.main : s, start: null };
  s = scenario(i);
  err = "";
  render(false);
  window.scrollTo(0, 0);
}
function resetTask() {
  if (!dev || !dev.start) return;
  s = clone(dev.start);
  err = "";
  render(false);
  window.scrollTo(0, 0);
}
function exitTest() {
  if (!dev) return;
  s = dev.main;
  dev = null;
  err = "";
  if (new URLSearchParams(location.search).has("test"))
    history.replaceState(null, "", location.pathname);
  render(false);
  window.scrollTo(0, 0);
}
function drawDeveloper() {
  $("developer").hidden = !!replay;
  $("devbar").hidden = !dev;
  if (!dev) return;
  if (T[s.step] && dev.start?.step !== s.step) {
    s.relations = scenario(s.step).relations;
    dev.start = clone(s);
    dev.start.tab = "office";
    dev.start.room = T[s.step][0];
  }
  $("mode").textContent = "測試 · 不儲存";
  $("devname").textContent = T[s.step]?.[1] ?? "測試完成";
  $("relations").textContent = s.relations.join("。");
  document.querySelectorAll("#nav button").forEach((b, i) => {
    if (i >= 3) b.hidden = true;
  });
}
