"use strict";
const f100 = "b64ae7a0b775dc4bd9263bd52f52b90ad39826b147229f4b739b72f8ad17b1d2";
const deckName = "股份有限公司 F100";
function guide(i) {
  const [pages, note, law, related] = course[slots[i]] || ["", "待核對"];
  return (
    '<div class="guide"><b>' +
    deckName +
    " · " +
    (related ? "延伸閱讀 " : "") +
    (pages ? "PDF p. " + pages : "頁碼待核對") +
    "</b><p>" +
    esc(note) +
    "</p>" +
    (law
      ? '<a target="_blank" rel="noopener noreferrer" href="https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=J0080001&flno=' +
        law +
        '">全國法規資料庫 · 公司法第 ' +
        law +
        " 條</a>"
      : "") +
    (slots[i] === "merger"
      ? '<p><a target="_blank" rel="noreferrer" href="https://law.moj.gov.tw/LawClass/ExContent.aspx?ty=C&CC=D&CNO=770">司法補充 · 釋字第 770 號</a>：針對舊法的現金逐出合併，不能只問利害關係人是否迴避。還要檢查股東能否及時知道合併利弊和利益衝突，以及是否有有效途徑爭執對價。解釋中的個案救濟期限不能直接套入本案。</p>'
      : "") +
    (slots[i] === "preferred"
      ? '<details><summary>學術補充 · 僅核對論文摘要</summary><a href="https://doi.org/10.53106/207873752020010020002" target="_blank" rel="noreferrer">廖秀芯</a>討論複數表決權與新創籌資彈性。<a href="https://doi.org/10.53106/27906973702" target="_blank" rel="noreferrer">劉偉立、林云雁</a>主張檢討否決權範圍。修法倡議不等同現行法或授課教師立場。</details>'
      : "") +
    '<br><button onclick="openSlides(' +
    i +
    ')">對照原始投影片</button></div>'
  );
}
const reader = document.createElement("dialog");
reader.id = "slides";
reader.innerHTML =
  '<div class="top"><b id="deckTitle"></b><button id="expand">滿版閱讀</button><button onclick="reader.close()">關閉講義</button></div><div id="slideIntro"></div><details id="library"><summary>本機講義管理</summary><label>選取 PDF，僅存於這部裝置的瀏覽器<input id="pdfInput" type="file" accept=".pdf,application/pdf"></label><button id="forget">移除本機講義</button></details><div id="pdfStatus" role="status"></div><div id="controls" hidden><button id="prev">上一頁</button><input aria-label="PDF 頁碼" id="pageNo" type="number" min="1"><span id="count"></span><button id="next">下一頁</button><button id="less">縮小</button><button id="more">放大</button><button id="fit">適寬</button><div id="refs"></div></div><div id="paper"><canvas id="slide" aria-label="原始 PDF 頁面"></canvas></div>';
document.body.append(reader);
const directory = document.createElement("select");
directory.id = "directory";
directory.setAttribute("aria-label", "全冊導讀");
directory.innerHTML =
  '<option value="">全冊導讀 · 含尚未設關的主題</option>' +
  units
    .map(
      ([n, title], i) =>
        '<option value="' + i + '">' + n + " · " + title + "</option>",
    )
    .join("");
directory.onchange = () => {
  if (directory.value === "") {
    openSlides(lesson);
    return;
  }
  const [n, title, exercise] = units[Number(directory.value)];
  $("deckTitle").textContent = title;
  $("slideIntro").textContent = "延伸練習構想（未設為獨立關卡） · " + exercise;
  $("refs").innerHTML = "";
  paint(n, 1);
};
$("controls").prepend(directory);
let pdf = null,
  verified = false,
  page = 1,
  zoom = 1,
  lesson = 0,
  job = 0,
  loading = false;
const statusPDF = (msg) => ($("pdfStatus").textContent = msg);
async function localPDF(action, bytes) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("company-law-personal-slides", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(
        "files",
        action === "get" ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("files");
      const req =
        action === "put" ? store.put(bytes, "book") : store[action]("book");
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
function pageList() {
  const pages = course[slots[lesson]]?.[0];
  return pages
    ? pages.split(",").flatMap((part) => {
        const [a, b = a] = part.split("-").map(Number);
        return Array.from({ length: b - a + 1 }, (_, k) => a + k);
      })
    : [];
}
async function paint(n, scale = zoom) {
  if (!pdf || !reader.open) return;
  const seq = ++job;
  page = Math.min(pdf.numPages, Math.max(1, Math.round(Number(n) || 1)));
  zoom = Math.max(1, Math.min(4, scale));
  $("pageNo").value = page;
  $("prev").disabled = page === 1;
  $("next").disabled = page === pdf.numPages;
  $("less").disabled = zoom === 1;
  $("more").disabled = zoom === 4;
  const width = Math.max(250, $("paper").clientWidth - 12) * zoom;
  try {
    const source = await pdf.getPage(page);
    if (job !== seq) return;
    const base = source.getViewport({ scale: 1 });
    const viewport = source.getViewport({
      scale: Math.min(
        (width * Math.min(devicePixelRatio, 2)) / base.width,
        3500 / Math.max(base.width, base.height),
      ),
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await source.render({ canvasContext: canvas.getContext("2d"), viewport })
      .promise;
    if (job !== seq) {
      canvas.width = 0;
      return;
    }
    const dest = $("slide");
    dest.width = canvas.width;
    dest.height = canvas.height;
    dest.style.width = width + "px";
    dest.getContext("2d").drawImage(canvas, 0, 0);
    canvas.width = 0;
    dest.dataset.page = page;
    $("paper").scrollTo(0, 0);
  } catch {
    if (job === seq) statusPDF("此頁無法顯示，請重新匯入原始 PDF。");
  }
}
function present(message = "") {
  $("controls").hidden = !pdf;
  $("library").open = !pdf;
  if (!pdf) {
    statusPDF(message || "請先從「檔案」選取 F100 PDF。封面為第 1 頁。");
    return;
  }
  directory.hidden = !verified;
  directory.value = "";
  const list = verified ? pageList() : [];
  statusPDF(
    (verified
      ? "已核對 F100 檔案指紋"
      : "版本不同，僅供手動閱讀，不自動套用頁碼。") + message,
  );
  $("count").textContent = " / " + pdf.numPages;
  $("pageNo").max = pdf.numPages;
  $("refs").innerHTML = list
    .map((n) => '<button onclick="paint(' + n + ')">' + n + "</button>")
    .join("");
  paint(list[0] || 1, 1);
}
async function loadBook(file) {
  if (loading) return;
  loading = true;
  $("pdfInput").disabled = $("forget").disabled = true;
  statusPDF("在本機讀取講義…");
  try {
    const bytes = file ? await file.arrayBuffer() : await localPDF("get");
    if (!bytes) return present();
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (x) => x.toString(16).padStart(2, "0"),
    ).join("");
    const lib = await import("./vendor/pdfjs/pdf.min.mjs");
    lib.GlobalWorkerOptions.workerSrc = new URL(
      "./vendor/pdfjs/pdf.worker.min.mjs",
      document.baseURI,
    ).href;
    const book = await lib.getDocument({
      data: bytes.slice(0),
      isEvalSupported: false,
      enableXfa: false,
    }).promise;
    ++job;
    pdf?.destroy();
    pdf = book;
    verified = hash === f100;
    let warning = "";
    if (file)
      try {
        await localPDF("put", bytes);
      } catch {
        warning = " · 瀏覽器無法保存，此次僅暫時開啟。";
      }
    present(warning);
  } catch {
    statusPDF("無法讀取，請選用未加密 PDF 或檢查瀏覽器儲存權限。");
    $("library").open = true;
  } finally {
    loading = false;
    $("pdfInput").disabled = $("forget").disabled = false;
    $("pdfInput").value = "";
  }
}
function openSlides(i) {
  lesson = i;
  directory.value = "";
  $("deckTitle").textContent = T[i][1];
  $("slideIntro").innerHTML = guide(i);
  $("slideIntro").querySelector("button").remove();
  if (!reader.open) reader.showModal();
  if (pdf) present();
  else loadBook();
}
$("pdfInput").onchange = (e) => {
  if (e.target.files[0]) loadBook(e.target.files[0]);
};
$("forget").onclick = async () => {
  if (!confirm("只移除此瀏覽器中的講義副本？主線進度不變。")) return;
  try {
    await localPDF("delete");
    ++job;
    pdf?.destroy();
    pdf = null;
    $("slide").width = 0;
    delete $("slide").dataset.page;
    present("已移除本機副本。");
  } catch {
    statusPDF("移除失敗，請檢查儲存權限。");
  }
};
$("prev").onclick = () => paint(page - 1);
$("next").onclick = () => paint(page + 1);
$("pageNo").onchange = (e) => paint(e.target.value);
$("pageNo").onkeydown = (e) => {
  if (e.key === "Enter") e.target.blur();
};
$("more").onclick = () => paint(page, zoom + 0.5);
$("less").onclick = () => paint(page, zoom - 0.5);
$("fit").onclick = () => paint(page, 1);
$("expand").onclick = () => {
  const full = reader.classList.toggle("wide");
  if (full && document.fullscreenEnabled)
    document.documentElement.requestFullscreen().catch(() => {});
  if (!full && document.fullscreenElement)
    document.exitFullscreen().catch(() => {});
  $("expand").textContent = full ? "顯示導讀" : "滿版閱讀";
  paint(page);
};
reader.onclose = () => {
  if (reader.classList.contains("wide") && document.fullscreenElement)
    document.exitFullscreen().catch(() => {});
  ++job;
  reader.classList.remove("wide");
  $("expand").textContent = "滿版閱讀";
  $("slide").width = 0;
  delete $("slide").dataset.page;
};
window.addEventListener("resize", () => {
  if (reader.open) paint(page);
});
