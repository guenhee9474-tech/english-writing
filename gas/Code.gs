/**
 * 영어 쓰기 수행평가 - 제출물 받기
 * 학생이 작성 페이지에서 "제출"을 누르면 이 스크립트가 받아서
 *   1) 구글 문서를 만들고  2) PDF(또는 Word)로 변환해  3) 지정한 드라이브 폴더에 올리고
 *   4) 명단 시트에 한 줄 기록합니다. (메일 발송은 선택)
 *
 * ── 먼저 폴더 준비 ────────────────────────────────────────
 * 공유 드라이브(또는 공유한 일반 폴더)에 제출물 폴더를 하나 만들고 그 폴더를 엽니다.
 * 주소창이 https://drive.google.com/drive/folders/1AbC...xyz 이면 folders/ 뒤의 긴 문자열이 폴더 ID입니다.
 * 공유 드라이브라면 이 스크립트를 실행하는 계정이 "콘텐츠 관리자" 또는 "기여자"여야 파일을 올릴 수 있습니다.
 *
 * ── 설치 방법 ─────────────────────────────────────────────
 * 1. script.google.com 접속 → "새 프로젝트"
 * 2. 편집기의 기존 코드를 모두 지우고 이 파일 내용을 붙여넣기
 * 3. 아래 CFG 의 folderId 에 위에서 복사한 폴더 ID를 넣기 (나머지는 그대로 두어도 됩니다)
 * 4. 오른쪽 위 "배포" → "새 배포" → 유형 선택(톱니바퀴) → "웹 앱"
 *      다음 사용자 인증 정보로 실행: 나
 *      액세스 권한이 있는 사용자: 모든 사용자      ← 반드시 이것
 *    → "배포" → 권한 검토 → 계정 선택 → "고급" → "...(안전하지 않음)으로 이동" → 허용
 *    (본인이 만든 스크립트라 뜨는 경고입니다.)
 * 5. 나오는 "웹 앱 URL"(https://script.google.com/macros/s/.../exec)을 복사
 * 6. 작성 페이지 HTML의 CONFIG.submit.scriptUrl 에 붙여넣고 CONFIG.submit.token 을 아래 CFG.token 과 똑같이 맞춘 뒤
 *    GitHub에 다시 업로드
 *
 * ── 코드를 고친 뒤에는 ────────────────────────────────────
 * "배포" → "배포 관리" → 연필(수정) → 버전 "새 버전" → "배포"를 눌러야 반영됩니다. URL은 그대로입니다.
 *
 * ── 기기 열쇠 ────────────────────────────────────────────
 * 학생이 처음 로그인하면 서버가 무작위 열쇠를 만들어 그 기기에만 저장합니다. 이후 모든 읽기·쓰기는 학번+열쇠가 맞아야 합니다.
 * 같은 학번이 열쇠 없이(다른 기기에서) 들어오면 기존 줄을 건드리지 않고 "중복" 표시가 된 새 줄에 따로 저장합니다.
 * 기기가 바뀐 학생: "초안" 탭에서 그 학생 줄의 [기기열쇠] 칸을 지우세요. 다음에 로그인하는 기기가 그 줄을 이어받습니다.
 *
 * ── 총괄 시트 ────────────────────────────────────────────
 * 제출명단 파일 안에 "총괄" 탭(학생별 한 줄: 반·학번·이름·상태·제출 시각·문장/표현/이탈·PDF 링크)과
 * "반별 요약" 탭(반별 접속·초안·최종 제출 인원)이 자동으로 만들어지고, 초안·최종 제출 때마다 갱신됩니다.
 * 즉시 갱신하려면 함수 목록에서 rebuildOverview 를 실행하세요.
 * 같은 파일에 "명단" 탭을 만들어 A열 학번, B열 이름을 붙여 넣으면(1행은 제목) 한 번도 접속하지 않은 학생도
 * "미접속"으로 표시되고, 명단에 없는 학번으로 들어온 학생은 "명단에 없음"으로 표시됩니다.
 *
 * ── 두 번에 나눠 하는 활동 (학번+이름 = 학생 ID) ─────────────
 * 학생이 작성하는 동안 1분마다, 그리고 초안을 제출할 때 학생 상태 전체가 "초안" 시트(제출명단 파일의 두 번째 탭)에
 * 저장됩니다. 학생이 같은 학번·이름으로 다시 로그인하면 이 시트의 상태로 이어지므로 다른 아이패드에서도 됩니다.
 *   - 초안 제출 전이면 1회차(조사 → 초안)가 열리고, 초안을 제출했으면 2회차(최종 글쓰기)가 열립니다.
 *   - 학번은 같은데 이름이 다르면 기존 줄을 넘겨주지 않고 "중복" 표시가 된 새 줄을 만듭니다(두 학생 글이 모두 남습니다).
 *     시험 중에 못 들어가게 막지는 않습니다. "오류" 탭과 총괄의 [명단 확인] 칸에서 확인하세요.
 * 2회차(최종 제출)에 PDF를 만들고 제출명단에 기록합니다.
 *
 * 단어 사전: 작성 페이지의 "사전" 버튼은 단어 하나만 여기로 보내고, 구글 번역으로 뜻을 받아 갑니다.
 *   띄어쓰기가 있거나 20자를 넘으면 서버가 거절하므로 문장 번역기로는 쓸 수 없습니다.
 *   찾은 단어는 "사전" 탭과 학생 제출물의 자동집계에 모두 남습니다. 끄려면 CFG.dict.enabled: false
 *
 * 최종 단계 열고 닫기(선택): 초안을 일찍 낸 학생이 같은 시간에 최종까지 써 버리는 것을 막고 싶으면
 *   함수 목록에서 closeFinal 을 실행해 두고, 2회차 수업 때 openFinal 을 실행하세요. 기본은 열림입니다.
 *
 * ── 미리 확인하기 ─────────────────────────────────────────
 * 위쪽 함수 목록에서 testSubmit 을 골라 "실행"하면 샘플 제출물이 하나 폴더에 올라갑니다.
 */

const CFG = {
  folderId: "1sfIusHdcvCeiSJwvli1YL2ynPq75KF-0", // ★ 제출물을 올릴 드라이브 폴더 ID. 비워 두면 내 드라이브에 folderName 폴더를 만듭니다.
  folderName: "영어쓰기_수행평가_제출물",        // folderId 를 비워 둘 때만 사용

  subfolderByClass: true,                       // true: 학번 앞 세 자리(예: 10315 → "103")로 반별 하위 폴더를 만들어 정리
  format: "pdf",                                // "pdf" 만 지원합니다. (Word 내보내기는 새 권한 승인이 필요해서 넣지 않았습니다)

  logSheet: true,                               // true: 같은 폴더에 "제출명단" 시트를 만들어 한 줄씩 기록
  logSheetName: "제출명단",
  draftSheetName: "초안",                        // 학생 상태(자동 저장·초안)를 보관하는 시트 (제출명단 파일 안의 두 번째 탭)
  draftPdf: true,                               // true: 1회차 초안 제출 때도 PDF를 만들어 반 폴더 안 "초안" 폴더에 저장
  overview: { name: "총괄", summaryName: "반별 요약", rosterName: "명단" },   // 총괄 시트 탭 이름

  notifyEmail: "",                              // 메일도 받고 싶을 때만 주소 입력 (예: "guenhee9474@snu.ac.kr"). 비우면 메일 없음
  attachToEmail: true,                          // 메일에 파일 첨부 여부
  subjectPrefix: "[영어 쓰기 수행평가]",

  // 단어 사전: 작성 페이지의 사전 버튼이 여기로 단어 하나를 보내면 구글 번역(LanguageApp)으로 뜻을 돌려주고 기록합니다.
  dict: { enabled: true, maxLen: 20, maxPerStudent: 80, logSheetName: "사전" },

  token: "gfa2026",                             // 작성 페이지의 CONFIG.submit.token 과 같아야 함
  maxChars: 20000,                              // 한 항목당 글자 수 상한 (장난 제출 방지)

  // 선생님 현황 화면 주소. 편집기에서 newTeacherKey() 를 실행하면 이 주소에 열쇠를 붙여 알려 줍니다.
  teacherPage: "https://guenhee9474-tech.github.io/english-writing/teacher.html"
};

/* ────────────────────────── 잠금 · 시트 손잡이 ──────────────────────────
   30명이 한꺼번에 저장하면 "읽고 → 고쳐서 → 쓰기" 사이에 다른 학생 요청이 끼어들어
   방금 쓴 내용이 지워질 수 있습니다. 그래서 그 구간은 반드시 잠금을 잡고 들어갑니다.
   잠금을 못 잡았는데 그냥 진행하면 안 되는 곳(required)은 오류를 내서 제출을 실패로 만들고,
   학생 화면이 "확인되지 않았습니다"를 보여 주도록 합니다. 조용히 망가지는 것보다 낫습니다. */

function withLock(ms, label, fn, required) {
  const lock = LockService.getScriptLock();
  let got = false;
  try { got = lock.tryLock(ms); } catch (e) { got = false; }
  if (!got) {
    if (required) { logError("잠금 실패(" + label + ")", new Error("다른 요청이 " + ms + "ms 안에 끝나지 않았습니다"), ""); throw new Error("BUSY"); }
    return fn();                                 // 줄을 새로 붙이기만 하는 곳은 잠금 없이도 안전합니다
  }
  try { return fn(); } finally { try { lock.releaseLock(); } catch (e) {} }
}

// 한 번 실행되는 동안 같은 시트를 여러 번 열지 않도록 손잡이를 보관합니다 (제출이 몰릴 때 속도 차이가 큽니다).
let _sheetCache = {};
function cachedSheet(name, make) {
  if (!_sheetCache[name]) _sheetCache[name] = make();
  return _sheetCache[name];
}
// 시트에 학생 글을 쓸 때 "=" 로 시작하는 값이 수식으로 해석되지 않게 합니다.
function safeCell(v) { const s = String(v == null ? "" : v); return /^[=+\-@]/.test(s) ? "'" + s : s; }
// 이름 비교용 (공백·대소문자 무시)
function nameKey(s) { return String(s || "").replace(/\s+/g, "").toLowerCase(); }

/* ────────────────────────── 제출 받기 ────────────────────────── */

/* 일시적인 오류 다시 시도.
   학생이 한꺼번에 몰리면 구글이 "동시 호출이 너무 많음: 스프레드시트" 같은 오류를 냅니다(2026-10-21 부하 시험).
   이런 오류는 잠깐 쉬고 다시 하면 됩니다. 요청 처리 전체를 0.3·0.6·1.2·2.4초 쉬며 네 번까지 다시 합니다.
   (저장·제출은 같은 내용을 다시 해도 결과가 같게 만들어 두었습니다.) */
function isTransient(err) {
  return /동시 호출이 너무 많|too many simultaneous|Service Spreadsheets|서비스를 사용할 수 없|service unavailable|timed out|시간이 초과|일시적/i.test(String(err && err.message || err));
}
function retryTransient(fn) {
  for (let k = 0; ; k++) {
    try { return fn(); }
    catch (err) {
      if (k >= 4 || !isTransient(err)) throw err;
      Utilities.sleep(300 * Math.pow(2, k) + Math.floor(Math.random() * 400));
    }
  }
}
function doPost(e) {
  try { return retryTransient(function () { return handlePost(e); }); }
  catch (err) {
    logError("제출 처리(다시 시도해도 실패)", err, (e && e.parameter && (e.parameter.phase + " " + e.parameter.sid)) || "");
    return textOut("ERROR");
  }
}
function handlePost(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action === "roster") return textOut(putRoster(p.k || "", p.rows || ""));   // 교사 열쇠로 확인 (학생 token 아님)
    if (p.action === "gradeSave") return jsonText(gradeSave(p));                      // 채점 페이지: 오류 수·고친 점수·메모
    if (p.action === "gradeMarks") return jsonText(gradeMarks(p));                    // 선생님 PC(업무 어시스턴트)의 Claude 표시
    if (p.action === "nformPut") return jsonText(nformPut(p));                        // 선생님 PC: 반마다 학번별 글 → 채점 화면이 나이스 서식으로 (#3801)
    if (p.action === "fix") return jsonText(adminFix(p));                              // 선생님 정리 (Admin.gs, 교사 열쇠)
    if (CFG.token && p.token !== CFG.token) return textOut("BAD_TOKEN");

    const data = {
      sid: cut(p.sid || "학번없음", 40),
      name: cut(p.name || "이름없음", 40),
      key: cut(p.key || "", 64),
      title: cut(p.title || "영어 쓰기 수행평가", 120),
      subtitle: cut(p.subtitle || "", 120),
      brainstorm: cut(p.brainstorm || "", CFG.maxChars),
      draft: cut(p.draft || "", CFG.maxChars),
      final: cut(p.final || "", CFG.maxChars),
      meta: cut(p.meta || "", 4000),
      bank: parseBank(p.bank)
    };
    if (!data.key) return textOut("NO_KEY");           // 열쇠 없는 저장은 받지 않음 (로그인 때 발급됨)
    const sh0 = draftSheet();
    const row = findRow(sh0, data.sid, data.key);
    if (!row) return textOut("UNKNOWN_KEY");
    data.dup = String(sh0.getRange(row, COL.dup).getValue() || "") === "Y";

    // 2회차가 닫힌 학생: 초안까지 낸 상태(draftDone)에서 2회차 글을 저장·제출하려 하면 받지 않음(집에서 쓰는 것 막기).
    // 이미 수업 중에 2회차를 시작한 학생(서버 단계가 final)은 그 수업 동안 이어서 저장할 수 있게 둡니다.
    if ((p.phase === "final" || (p.phase === "save" && phaseOf(p.data) === "final")) && !finalOpenFor(data.sid)) {
      const prev0 = String(sh0.getRange(row, COL.phase).getValue() || "");
      if (prev0 === "draftDone" || prev0 === "draft" || prev0 === "research") {
        logError("닫힌 2회차에 저장 시도", new Error("학번 " + data.sid + " (" + p.phase + ")"), "받지 않음");
        return textOut("CLOSED");
      }
    }
    if (p.phase === "save") {                          // 작성 중 자동 저장: 상태 + 읽을 수 있는 텍스트
      // 선생님이 "기존 기록 잇기"를 한 뒤, 다시 로그인하기 전의 화면이 보내는 저장은 받지 않습니다.
      // 받으면 새로 시작한 빈 글이 이어 붙인 원래 글을 덮어씁니다.
      if (wasTaken(data.key)) return textOut("TAKEN");
      const res = saveDraft(data, p.data || "", phaseOf(p.data), "");
      maybeRebuildOverview(OV_SAVE_SEC);               // 총괄 탭도 가끔 따라오게 (실시간 화면은 teacher.html)
      return textOut(res === "STALE" ? "STALE" : "OK_SAVE");
    }
    // 교사 메뉴 "제출 취소 (다시 열기)": 단계만 되돌립니다. 학생이 다시 쓴 글은 이후 자동 저장으로 정상 저장됩니다.
    if (p.phase === "reopen") {
      const to = String(p.to || "");
      if (!PHASE_ORDER.hasOwnProperty(to)) return textOut("BAD_PHASE");
      saveDraft(data, p.data || "", to, "", { allowRegress: true });
      // 교사 PIN 은 학생 기기에서 확인하므로, 언제 누구에게 했는지 서버에도 남깁니다(오류 탭, 확인용).
      logError("제출 취소 기록(교사 메뉴)", new Error("학번 " + data.sid + " → " + to), data.name);
      return textOut("OK_REOPEN");
    }
    if (p.bank) { try { PropertiesService.getScriptProperties().setProperty("bank", p.bank); } catch (eb) {} }   // 재생성용
    // 제출은 글 저장만 하고 곧바로 답합니다. PDF 는 학생 화면이 이어서 따로 요청합니다(phase=pdf).
    // 2026-10-21 부하 시험: 90명이 동시에 제출하면 PDF(문서 만들기 5~10초)까지 한 요청에서 하느라
    // 중앙 56초가 걸리고, 구글의 동시 실행 한도에 걸려 37명이 첫 시도에 실패했습니다.
    // 글 저장이 실패하면 ERROR 를 돌려줘 학생 화면이 다시 보내게 합니다.
    const st = rowState(sh0, row);
    const okWith = (word) => textOut(word + "\n" + JSON.stringify(checkStatus(data.sid, data.key)));
    if (p.phase === "pdf") return okWith(makePdfNow(data, p.kind === "final" ? "final" : "draft", st));
    if (p.phase === "draft") {                         // 1회차 초안 제출: 상태 저장 (PDF 는 따로)
      if ((PHASE_ORDER[st.phase] || 0) >= PHASE_ORDER.final) return textOut("OK_DRAFT");   // 이미 2회차. 늦게 온 초안 제출이 단계를 되돌리지 않게
      if (st.phase === "draftDone" && recentAt(st.draftAt)) return okWith("OK_DRAFT");      // 같은 제출이 다시 옴
      saveDraft(data, p.data || "", "draftDone", "", { allowRegress: true });
      return okWith("OK_DRAFT");
    }
    if (p.phase !== "final") return textOut("BAD_PHASE");   // 모르는 단계 값을 최종 제출로 처리하지 않는다

    // 수업 중에 2회차를 시작한 학생의 제출은 시간이 지나 닫혔어도 받습니다(글을 버리는 것이 더 나쁨). 오류 탭에 남겨 둡니다.
    if (!finalOpenFor(data.sid)) logError("닫힌 뒤 들어온 최종 제출", new Error("학번 " + data.sid), "받음(이미 2회차 시작한 학생)");

    // 같은 제출이 다시 왔으면(학생 화면이 확인을 못 해 다시 보냄) 명단에 또 적지 않습니다.
    if (st.phase === "done" && recentAt(st.finalAt)) return okWith("OK");
    // 2회차: 글 저장(반드시, 실패하면 ERROR)만 하고 답함. 제출명단 한 줄과 PDF 는 따로(phase=pdf), 학생은 기다리지 않음.
    // (2026-10-22: 제출명단 기록이 저장과 같은 잠금을 한 번 더 기다리게 해서, 90명이 동시에 내면 최종 제출만 14초 걸렸음)
    saveDraft(data, p.data || "", "done", "", { allowRegress: true });
    // 총괄 시트는 제출 요청에서 다시 쓰지 않습니다(그 학생이 십수 초를 기다리게 됨).
    // 선생님 현황 화면이 열려 있으면 그 요청이, 아니면 작성 중 자동 저장이 갱신합니다.
    return okWith("OK");
  } catch (err) {
    if (isTransient(err)) throw err;              // 일시적인 오류는 doPost 가 잠깐 쉬고 다시 합니다
    // 실패해도 학생 화면이 멈추지 않도록 항상 응답합니다. 오류는 "오류" 탭(과 설정한 메일)에 남깁니다.
    logError("제출 처리", err, (e && e.parameter && (e.parameter.phase + " " + e.parameter.sid)) || "");
    try {
      if (CFG.notifyEmail) MailApp.sendEmail(CFG.notifyEmail, CFG.subjectPrefix + " 제출 처리 오류",
        String(err) + "\n\n" + JSON.stringify((e && e.parameter) || {}).slice(0, 3000));
    } catch (ignore) {}
    return textOut("ERROR");
  }
}

// 작성 페이지가 읽어 가는 정보 (JSONP). 브라우저로 그냥 열면 상태 문구만 보입니다.
function doGet(e) {
  const p = (e && e.parameter) || {};
  const cb = p.callback;
  // 그냥 주소만 열어 본 경우 (사람이 확인용으로 열었을 때)
  if (!cb && !p.action) return textOut("작성 페이지의 제출을 받는 주소입니다. 정상 작동 중. 2회차: " + ({ all: "모두 열림", none: "모두 닫힘" }[finalMode()] || "반별"));
  let out = {};
  try { out = retryTransient(function () { return getAction(p); }); }
  catch (err) { out = { error: String(err) }; }
  // callback 이 없으면 그냥 JSON 으로 돌려줍니다.
  // 작성 페이지는 쿠키를 보내지 않는 fetch 로 이 방식을 씁니다.
  // (JSONP 는 <script> 태그라서 구글 쿠키가 함께 가고, 구글 계정이 여러 개 로그인되어 있으면
  //  주소가 /macros/u/1/s/... 로 바뀌면서 "파일을 열 수 없습니다"가 납니다. 2026-09-10 실제로 겪음.)
  if (!cb) return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
  const js = String(cb).replace(/[^\w$.]/g, "") + "(" + JSON.stringify(out) + ");";
  return ContentService.createTextOutput(js).setMimeType(ContentService.MimeType.JAVASCRIPT);
}
function getAction(p) {
  let out = {};
  {
    // 선생님 현황 화면은 학생용 token 이 아니라 자기 열쇠(k)로 확인합니다. 그래서 token 검사보다 먼저 봅니다.
    if (p.action === "monitor") out = monitorData(p.cls || "", p.k || "");
    else if (p.action === "grade") out = gradeData(p.cls || "", p.k || "");       // 채점(선생님 PC의 업무 어시스턴트): 읽기만
    else if (p.action === "nform") out = nformGet(p);                             // 채점 화면: 그 반 나이스 업로드 서식 받기
    else if (p.action === "takeover") out = takeover(p.sid, p.kp, p.k || "");   // 현황 화면의 "기존 기록 잇기"
    else if (p.action === "ovtick") out = overviewTick(p.k || "");               // 현황 화면이 1분마다 따로 부름
    else if (p.action === "tcmd") out = teacherCommand(p);                         // 현황 화면에서 학생에게 보내는 조작
    else if (CFG.token && p.token !== CFG.token) out = { error: "BAD_TOKEN" };
    else if (p.action === "load") {                 // 로그인: 열쇠 확인·발급 + 저장된 상태 + 최종 제출 여부 + 최종 단계 열림 여부
      out = loadOrRegister(p.sid, p.name, p.key, p.nameOk === "1", String(p.rid || "").slice(0, 40), p.rosterOk === "1");
      out.finalOpen = finalOpenFor(String(p.sid || "").trim());
      if (out.finalAt === undefined) out.finalAt = null;
    }
    else if (p.action === "dict") out = dictLookup(p);
    else if (p.action === "check") out = checkStatus(p.sid, p.key);
    else if (p.action === "cmd") out = studentCommands(p.sid);                     // 학생 화면이 20초마다 가져감 (시트를 열지 않음)
    else if (p.action === "session") out = { session: 1, finalOpen: finalOpenFor(String(p.sid || "")) };
    else out = { ok: true };
  }
  return out;
}

/* ────────────────────────── 단어 사전 ────────────────────────── */

/* 구글 번역에 단어 하나만 던지면 자주 틀립니다. 특히 한국어 활용형이 그렇습니다.
   실제로 "배고픈"을 그대로 물으면 "empty"가 돌아왔습니다(2026-09-10).
   그래서 두 가지를 합니다.
     1) 활용형이면 기본형으로도 물어본다 (배고픈 → 배고프다)
     2) 나온 영어를 다시 한국어로 되돌려 원래 단어와 맞는지 확인한다
   확인된 뜻만 그대로 보여 주고, 확인이 안 되면 학생에게 "확실하지 않다"고 알립니다. */

// 같은 단어를 여러 학생이 찾으므로 번역 결과를 6시간 보관합니다 (번역 호출 수를 크게 줄입니다).
function trCached(text, from, to) {
  const key = "tr_" + from + to + "_" + text;
  let cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  if (cache) { try { const hit = cache.get(key); if (hit !== null) return hit; } catch (e) {} }
  const out = String(LanguageApp.translate(text, from, to) || "").trim();
  if (cache) { try { cache.put(key, out, 21600); } catch (e) {} }
  return out;
}

// 관형형(배고픈·좋은·하는)을 기본형(배고프다·좋다·하다)으로. 명사에 잘못 걸려도 아래 확인 단계가 걸러 냅니다.
function koBaseForm(q) {
  q = String(q || "");
  if (!q || !/^[가-힣]+$/.test(q)) return "";
  if (/다$/.test(q)) return "";
  const ch = q.charAt(q.length - 1);
  if (ch === "은" || ch === "는" || ch === "을") return q.slice(0, -1) + "다";
  const code = q.charCodeAt(q.length - 1) - 0xAC00;
  if (code < 0 || code > 11171) return "";
  if (code % 28 === 4) return q.slice(0, -1) + String.fromCharCode(0xAC00 + code - 4) + "다";   // 받침 ㄴ
  return "";
}

// 되돌린 뜻이 원래 단어와 같은 말인지 (토씨가 달라도 어간이 같으면 인정)
function sameWord(a, b) {
  a = String(a || "").replace(/\s+/g, "").toLowerCase();
  b = String(b || "").replace(/\s+/g, "").toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.indexOf(b) === 0 || b.indexOf(a) === 0) return true;
  const n = Math.min(2, a.length, b.length);
  return n >= 2 && a.slice(0, n) === b.slice(0, n);
}

/* ── 진짜 사전: 국립국어원 "한국어기초사전" (krdict) ──────────────────
   구글 번역은 번역기라 단어 하나에 약합니다. krdict 는 사전이라 표제어·품사·뜻풀이를 줍니다.
   한국어 → 영어만 됩니다(영어로 찾는 기능은 제공하지 않습니다).

   켜는 법 (한 번만):
     1) https://krdict.korean.go.kr/kor/openApi/openApiRegister 에서 이메일로 무료 인증키를 받습니다.
     2) 제출명단 파일의 [설정] 탭 노란 칸에 그 키를 붙여넣습니다.
     3) 편집기 함수 목록에서 "사전켜기" 를 골라 실행합니다. 승인 창이 뜨면 허용하세요.
   인증키는 코드가 아니라 선생님만 보는 스프레드시트에 둡니다(이 파일은 공개 저장소에 올라갑니다).
   키가 없거나 사전이 답하지 않으면 아무 일도 없다는 듯 예전 방식(구글 번역)으로 넘어갑니다.
   그래서 이 기능을 넣어도 지금 동작이 나빠질 일은 없습니다. */

const KRDICT_URL = "https://krdict.korean.go.kr/api/search";

/* 인증키는 제출명단 파일의 "설정" 탭에 넣습니다. 코드를 고칠 필요가 없고,
   그 파일은 선생님만 볼 수 있으므로 공개 저장소에 키가 올라가지 않습니다. */
function settingsSheet() {
  const ss = logBook();
  let sh = ss.getSheetByName("설정");
  if (!sh) {
    sh = ss.insertSheet("설정");
    sh.getRange("A1").setValue("설정 — 노란 칸만 고치시면 됩니다").setFontWeight("bold").setFontSize(13);
    sh.getRange("A2").setValue("국립국어원 사전 인증키");
    sh.getRange("B2").setBackground("#FFF4CC").setBorder(true, true, true, true, false, false);
    sh.getRange("A3").setValue("비워 두면 구글 번역만 씁니다. 키를 넣으면 진짜 사전을 먼저 봅니다.")
      .setFontColor("#5D6675").setFontSize(11);
    sh.getRange("A4").setValue("키 받는 곳: https://krdict.korean.go.kr/kor/openApi/openApiRegister")
      .setFontColor("#5D6675").setFontSize(11);
    sh.setColumnWidth(1, 300); sh.setColumnWidth(2, 340);
    sh.setFrozenRows(1);
  }
  return sh;
}

// 보관해 둔 사전 결과를 한 번에 비우기 위한 판 번호. 사전켜기() 가 올립니다.
function kdVer() { try { return PropertiesService.getScriptProperties().getProperty("kdVer") || "1"; } catch (e) { return "1"; } }

function krdictKey() {
  let cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  if (cache) { try { const hit = cache.get("kdkey"); if (hit !== null) return hit; } catch (e) {} }
  let k = "";
  try { k = String(settingsSheet().getRange("B2").getValue() || "").trim(); } catch (e) {}
  if (!k) { try { k = PropertiesService.getScriptProperties().getProperty("krdictKey") || ""; } catch (e) {} }
  if (cache) { try { cache.put("kdkey", k, 600); } catch (e) {} }   // 10분 보관 (매번 시트를 읽지 않게)
  return k;
}

/* ★ 선생님이 편집기에서 실행할 함수는 이것 하나뿐입니다.
   함수 목록에서 "사전켜기" 를 고르고 실행을 누르면 됩니다.
   처음 실행하면 권한 승인 창이 뜹니다. 허용하세요. */
function 사전켜기() {
  // 일부러 외부 연결을 한 번 시도합니다. 이때 승인 창이 뜹니다.
  try {
    UrlFetchApp.fetch("https://krdict.korean.go.kr/", { muteHttpExceptions: true,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SchoolWritingApp/1.0)" } });
  } catch (e) {
    Logger.log("아직 외부 연결 권한이 없습니다.");
    Logger.log("승인 창이 떴다면 [허용]을 누르고, 이 함수를 한 번 더 실행하세요.");
    Logger.log("(자세히: " + String(e && e.message || e) + ")");
    return;
  }
  const sh = settingsSheet();
  try { PropertiesService.getScriptProperties().deleteProperty("krdictKey"); } catch (e) {}
  try { CacheService.getScriptCache().remove("kdkey"); } catch (e) {}
  // 예전에 실패했던 기억을 모두 버리고 새로 시작합니다
  try { PropertiesService.getScriptProperties().setProperty("kdVer", String(Date.now())); } catch (e) {}
  const key = krdictKey();
  if (!key) {
    Logger.log("권한은 확인했습니다. 이제 인증키만 넣으면 됩니다.");
    Logger.log("");
    Logger.log("1) 아래 주소를 열어 제출명단 파일의 [설정] 탭으로 갑니다.");
    Logger.log("   " + sh.getParent().getUrl());
    Logger.log("2) 노란 칸(B2)에 인증키를 붙여넣습니다.");
    Logger.log("3) 이 함수(사전켜기)를 한 번 더 실행합니다.");
    Logger.log("");
    Logger.log("키가 없으시면: https://krdict.korean.go.kr/kor/openApi/openApiRegister (이메일로 무료)");
    return;
  }
  const r = krdictLookup("배고프다");
  if (r) {
    Logger.log("사전이 켜졌습니다.");
    Logger.log("  배고프다 → " + r.en + "   [" + r.pos + "] " + r.def);
    Logger.log("이제 학생 사전이 국립국어원 사전을 먼저 씁니다. 더 볼 것은 없습니다.");
    return;
  }
  // 실패했으면 무슨 일이 있었는지 그대로 보여 줍니다. 이 내용을 그대로 알려 주시면 됩니다.
  Logger.log("인증키는 읽었는데 사전이 뜻을 주지 않았습니다. 아래 내용을 그대로 복사해서 알려 주세요.");
  Logger.log("────────────────────────────────");
  Logger.log("읽은 인증키: " + key.length + "자, 앞 6자 " + key.slice(0, 6) + "…");
  try {
    const url = KRDICT_URL + "?key=" + encodeURIComponent(key) + "&q=" + encodeURIComponent("배고프다") +
                "&part=word&sort=dict&translated=y&trans_lang=1&num=10";
    const res = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true, followRedirects: true,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SchoolWritingApp/1.0)" }
    });
    Logger.log("응답 코드: " + res.getResponseCode());
    const body = String(res.getContentText() || "").replace(/\s+/g, " ").trim();
    Logger.log("응답 길이: " + body.length + "자");
    Logger.log("응답 내용: " + body.slice(0, 500));
  } catch (e) {
    Logger.log("호출 자체가 실패: " + String(e && e.message || e));
  }
  Logger.log("────────────────────────────────");
  Logger.log("그동안에도 학생 사전은 구글 번역으로 정상 동작합니다.");
}

// XML 어디에 있든 item 들을 찾아 온다 (응답 구조가 조금 달라도 견디도록)
function xmlItems(root) {
  let items = root.getChildren("item");
  if (items.length) return items;
  const kids = root.getChildren();
  for (let i = 0; i < kids.length; i++) {
    const sub = kids[i].getChildren("item");
    if (sub.length) return sub;
  }
  return [];
}
function xmlText(el, name) {
  if (!el) return "";
  const c = el.getChild(name);
  return c ? String(c.getText() || "").trim() : "";
}

// 한국어 단어 하나를 사전에서 찾는다. 못 찾으면 null.
function krdictLookup(q) {
  const key = krdictKey();
  if (!key) return null;
  const cacheKey = "kd" + kdVer() + "_" + q;
  let cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  if (cache) {
    try { const hit = cache.get(cacheKey); if (hit !== null) return hit === "0" ? null : JSON.parse(hit); } catch (e) {}
  }
  let out = null;
  try {
    // num 은 10 이상이어야 합니다. 3 을 넣으면 "Invalid num value"(103) 를 돌려줍니다.
    // User-Agent 를 안 보내면 "Request Blocked"(400) 이 옵니다. 둘 다 2026-09-10 실측.
    const url = KRDICT_URL + "?key=" + encodeURIComponent(key) + "&q=" + encodeURIComponent(q) +
                "&part=word&sort=dict&translated=y&trans_lang=1&num=10";
    const res = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true, followRedirects: true,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SchoolWritingApp/1.0)" }
    });
    if (res.getResponseCode() === 200) {
      const root = XmlService.parse(res.getContentText()).getRootElement();
      // 사전이 오류를 알려 줄 때가 있습니다(키 오류·값 오류·하루 한도 초과). 조용히 넘어가지 않고 남깁니다.
      const ecode = root.getChild("error_code") || (root.getName() === "error" ? root : null);
      if (ecode) {
        logError("사전(krdict) 거절", new Error(
          String(xmlText(root, "error_code") || "") + " " + String(xmlText(root, "message") || "")), q);
        return null;                                        // 보관하지 않고 다음에 다시 시도
      }
      const items = xmlItems(root);
      for (let i = 0; i < items.length && !out; i++) {
        const it = items[i];
        const word = xmlText(it, "word");
        if (word.replace(/[-^]/g, "") !== q) continue;      // 표제어가 정확히 같은 것만
        const senses = it.getChildren("sense");
        for (let j = 0; j < senses.length && !out; j++) {
          const tr = senses[j].getChild("translation");
          const en = xmlText(tr, "trans_word");
          if (!en) continue;
          out = { word: word, pos: xmlText(it, "pos"), en: en,
                  def: xmlText(senses[j], "definition"), enDef: xmlText(tr, "trans_dfn") };
        }
      }
    } else {
      logError("사전(krdict) 응답", new Error("HTTP " + res.getResponseCode()), q);
    }
  } catch (e) {
    logError("사전(krdict) 호출", e, q);                     // 권한 미승인도 여기로 옵니다
    return null;                                            // 보관하지 않고 다음에 다시 시도
  }
  // 찾은 뜻은 6시간, "못 찾음"은 20분만 기억합니다.
  // 실패를 오래 기억하면 코드를 고쳐도 한참 동안 옛 결과가 나옵니다(2026-09-10 실제로 겪음).
  if (cache) { try { cache.put(cacheKey, out ? JSON.stringify(out) : "0", out ? 21600 : 1200); } catch (e) {} }
  return out;
}

// 실제 번역 부분만 따로 뺐습니다. testDict() 가 이것을 그대로 씁니다.
function dictTranslate(q) {
  // 한국어면 진짜 사전을 먼저 본다. 원래 형태 → 기본형 순서.
  if (/[가-힣]/.test(q)) {
    const tries = [q];
    const base = koBaseForm(q);
    if (base && base !== q) tries.push(base);
    for (let i = 0; i < tries.length; i++) {
      const k = krdictLookup(tries[i]);
      if (k && k.en) {
        return { a: k.en, back: "", sure: true, base: (tries[i] === q ? "" : tries[i]),
                 src: "사전", pos: k.pos, def: k.def, enDef: k.enDef };
      }
    }
  }
  return dictByTranslate(q);
}

// 사전에 없을 때 쓰는 예전 방식 (구글 번역 + 되돌림 확인)
function dictByTranslate(q) {
  const ko = /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(q);
  const from = ko ? "ko" : "en", to = ko ? "en" : "ko";
  const cands = [q];
  const base = ko ? koBaseForm(q) : "";
  if (base && base !== q) cands.push(base);
  let best = null;
  for (let i = 0; i < cands.length; i++) {
    const cand = cands[i];
    const a = trCached(cand, from, to);
    if (!a) continue;
    const back = trCached(a, to, from);
    const sure = sameWord(back, cand) || sameWord(back, q);
    const item = { a: a, back: back, sure: sure, base: (cand === q ? "" : cand), src: "번역", pos: "", def: "", enDef: "" };
    if (!best || (sure && !best.sure)) best = item;
    if (sure) break;                       // 확인된 뜻을 찾았으면 더 물어보지 않습니다
  }
  return best || { a: "", back: "", sure: false, base: "", src: "번역", pos: "", def: "", enDef: "" };
}

// 단어 하나만 받는다. 띄어쓰기가 있거나 길면 거절 → 문장 번역기로 쓸 수 없음.
function dictLookup(p) {
  const c = CFG.dict || {};
  if (!c.enabled) return { error: "DISABLED" };
  const q = String(p.q || "").trim();
  if (!q || /\s/.test(q) || q.length > (c.maxLen || 20) || !/^[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ'\-]+$/.test(q)) return { error: "BAD_QUERY" };
  const sid = String(p.sid || "");
  if (!findRow(draftSheet(), sid, String(p.key || ""))) return { error: "NO_KEY" };   // 로그인한 기기에서만
  // 학생별 하루 조회 상한 (캐시 6시간)
  const cache = CacheService.getScriptCache();
  const key = "dict_" + sid;
  const used = Number(cache.get(key) || 0);
  if (c.maxPerStudent && used >= c.maxPerStudent) return { error: "LIMIT" };
  let r;
  try { r = dictTranslate(q); } catch (e) { return { error: "TRANSLATE_FAIL" }; }
  if (!r.a) return { error: "TRANSLATE_FAIL" };
  cache.put(key, String(used + 1), 21600);
  const ko = /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(q);
  try {
    const sh = dictSheet();
    sh.appendRow([new Date(), sid, String(p.name || ""), String(p.phase || ""), q, r.a,
      (r.src || "번역") + " · " + (r.sure ? "확인됨" : "확인 안 됨") +
      (r.base ? " · 기본형 " + r.base : "") + (r.pos ? " · " + r.pos : "") + (r.back ? " · 되돌림 " + r.back : "")]);
  } catch (e) {}
  return { q: q, a: r.a, sure: !!r.sure, base: r.base || "", back: r.back || "",
           src: r.src || "번역", pos: r.pos || "", def: r.def || "", dir: ko ? "ko→en" : "en→ko" };
}

/* 사전이 얼마나 믿을 만한지 직접 확인하는 함수입니다. 편집기에서 실행하면 실행 로그에 표가 찍힙니다.
   CFG.dict.enabled 를 끄고 켤지 판단할 근거로 쓰세요. */
function testDict() {
  const words = ["배고픈", "배고프다", "경사로", "계단", "휠체어", "손잡이", "안전한", "불편한", "예쁜", "큰",
                 "손", "눈", "밝은", "어려운", "도움", "이용하다",
                 "ramp", "hungry", "stairs", "wheelchair", "safe", "convenient", "entrance", "rely"];
  const out = ["사전 인증키: " + (krdictKey() ? "있음 (국립국어원 사전 사용)" : "없음 (구글 번역만 사용) → 편집기에서 사전켜기 실행"),
               "",
               "찾은 단어 | 결과 | 출처 | 확인 | 쓴 기본형 | 품사 | 뜻풀이"];
  words.forEach((w) => {
    let r;
    try { r = dictTranslate(w); } catch (e) { r = { a: "(실패: " + e.message + ")", back: "", sure: false, base: "", src: "-" }; }
    out.push(w + " | " + r.a + " | " + (r.src || "번역") + " | " + (r.sure ? "OK" : "의심") +
             " | " + (r.base || "-") + " | " + (r.pos || "-") + " | " + String(r.def || "-").slice(0, 60));
  });
  const text = out.join("\n");
  Logger.log(text);
  return text;
}
function dictSheet() {
  const ss = logBook();
  let sh = ss.getSheetByName(CFG.dict.logSheetName || "사전");
  if (!sh) {
    sh = ss.insertSheet(CFG.dict.logSheetName || "사전");
    sh.appendRow(["시각", "학번", "이름", "단계", "찾은 단어", "결과", "확인"]);
    sh.setFrozenRows(1);
  }
  // 예전에 6칸으로 만들어진 시트에도 "확인" 칸 제목을 붙여 줍니다
  try { if (!String(sh.getRange(1, 7).getValue() || "").trim()) sh.getRange(1, 7).setValue("확인").setFontWeight("bold"); } catch (e) {}
  return sh;
}

/* ────────────────────────── 최종 단계 열고 닫기 ────────────────────────── */

/* ── 2회차(최종 글쓰기) 열기·마감 (2026-10-23 교사 결정) ──
   초안을 낸 학생은 2회차가 '마감' 상태로 기다립니다. 선생님이 현황 화면에서 반(또는 학생)을 열면 그때부터 FINAL_OPEN_HOURS 시간 동안만 열립니다.
   그래서 아이패드를 집에 가져가 다시 들어와도 2회차를 쓰거나 낼 수 없습니다.
   편집기용 예비 스위치: openFinal() = 모두 열기(시간 제한 없음), closeFinal() = 모두 닫기(반을 열어도 닫힘), autoFinal() = 기본(반별 열기)으로. */
const FINAL_OPEN_HOURS = 3;
function finalMode() { return PropertiesService.getScriptProperties().getProperty("finalMode") || ""; }   // "" 반별 / "all" 모두 열기 / "none" 모두 닫기
function isFinalOpen() { return finalMode() !== "none"; }   // 전체 스위치가 '모두 닫기'가 아닌지 (현황 화면 빨간 띠용)
function openMap() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty("finalOpenMap") || "{}"); } catch (e) { return {}; } }
function finalOpenFor(sid) {
  const mode = finalMode();
  if (mode === "all") return true;
  if (mode === "none") return false;
  const m = openMap(), now = Date.now();
  return (m["s:" + sid] || 0) > now || (m["c:" + classOf(String(sid))] || 0) > now;
}
function setFinalOpen(target, open) {   // target: "c:1학년 3반" 또는 "s:10315"
  const props = PropertiesService.getScriptProperties();
  return withLock(10000, "2회차 열기", function () {
    const m = openMap(), now = Date.now();
    Object.keys(m).forEach((k) => { if (m[k] <= now) delete m[k]; });   // 지난 것 정리
    if (open) m[target] = now + FINAL_OPEN_HOURS * 3600 * 1000; else delete m[target];
    props.setProperty("finalOpenMap", JSON.stringify(m));
    return m[target] || 0;
  }, true);
}
function openFinal()  { PropertiesService.getScriptProperties().setProperty("finalMode", "all"); Logger.log("2회차: 모두 열림 (시간 제한 없음). 되돌리려면 autoFinal()"); }
function closeFinal() { PropertiesService.getScriptProperties().setProperty("finalMode", "none"); Logger.log("2회차: 모두 닫힘. 되돌리려면 autoFinal()"); }
function autoFinal()  { PropertiesService.getScriptProperties().deleteProperty("finalMode"); Logger.log("2회차: 기본(현황 화면에서 반별로 열기)"); }
function phaseOf(json) { try { return String(JSON.parse(json).phase || ""); } catch (e) { return ""; } }

/* ────────────────────────── 초안 보관 (1회차) ────────────────────────── */

// 초안 시트 열
const DRAFT_HEADER = ["학번", "이름", "기기열쇠", "등록시각", "저장시각", "단계", "초안 문장수", "자동집계", "브레인스토밍", "초안", "초안 PDF", "데이터(JSON)", "중복", "초안제출시각", "최종제출시각", "최종 PDF"];
const COL = { sid: 1, name: 2, key: 3, reg: 4, at: 5, phase: 6, count: 7, meta: 8, brain: 9, draft: 10, pdf: 11, json: 12, dup: 13, draftAt: 14, finalAt: 15, finalPdf: 16 };
function draftSheet() { return cachedSheet("draft", draftSheetFresh); }
function draftSheetFresh() {
  const ss = logBook();
  let sh = ss.getSheetByName(CFG.draftSheetName);
  if (sh) {
    const h = sh.getRange(1, 1, 1, DRAFT_HEADER.length).getValues()[0];
    if (String(h[COL.key - 1]) !== "기기열쇠" || String(h[COL.finalPdf - 1]) !== "최종 PDF") {
      // 열을 끼워 넣거나 지워서 칸 위치가 밀렸으면(=다른 칸에 "기기열쇠"가 있음) 그대로 쓰면 엉뚱한 칸에 쓰게 되므로
      // 예전처럼 탭을 옆으로 치우고 새로 만듭니다. 제목 글자만 바뀐 경우는 제목만 되돌립니다.
      // (예전에는 제목 글자 하나만 고쳐도 탭을 통째로 바꿔서, 수업 중이면 모든 학생이 기록을 잃은 것처럼 보였습니다.)
      const wide = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), DRAFT_HEADER.length)).getValues()[0].map(String);
      const moved = (wide.indexOf("기기열쇠") >= 0 && wide.indexOf("기기열쇠") !== COL.key - 1)
        || /^\d{3,}$/.test(String(h[0]).trim());                    // 1행에 학생 줄이 올라와 있음(제목 줄을 지움)
      if (moved) {
        logError("초안 탭 칸 위치가 바뀌어 새 탭을 만듦", new Error("열을 끼워 넣거나 지운 것 같습니다. 예전 탭은 '_old_' 이름으로 남겨 두었습니다."), "");
        sh.setName(CFG.draftSheetName + "_old_" + Utilities.formatDate(new Date(), "Asia/Seoul", "MMdd_HHmm"));
        sh = null;
      } else {
        sh.getRange(1, 1, 1, DRAFT_HEADER.length).setValues([DRAFT_HEADER]);
        logError("초안 탭 제목 줄이 바뀌어 되돌림", new Error("제목 줄(1행)은 고치지 마세요."), "");
      }
    }
  }
  if (!sh) {
    sh = ss.insertSheet(CFG.draftSheetName);
    sh.appendRow(DRAFT_HEADER);
    sh.setFrozenRows(1);
    sh.setColumnWidth(COL.brain, 260); sh.setColumnWidth(COL.draft, 420); sh.hideColumns(COL.json);
  }
  protectDraftSheet(sh);
  return sh;
}
// 초안 탭에 "경고만 하는 보호"를 한 번 걸어 둡니다. 선생님이 수업 중에 정렬하거나 칸을 고치려 하면
// 구글 시트가 "보호된 범위입니다. 계속할까요?"를 물어봅니다(막지는 않음). 정렬하면 학생 저장이 남의 줄에 들어갈 수 있습니다.
function protectDraftSheet(sh) {
  try {
    const props = PropertiesService.getScriptProperties();
    const id = String(sh.getSheetId());
    if (props.getProperty("draftProtected") === id) return;
    if (!sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).length) {
      sh.protect().setDescription("학생 기록: 수업 중 정렬·열 끼워 넣기·제목 줄 수정 금지").setWarningOnly(true);
    }
    props.setProperty("draftProtected", id);
  } catch (e) { logError("초안 탭 보호 설정", e, ""); }
}
function allRows(sh) {
  const last = sh.getLastRow();
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, DRAFT_HEADER.length).getValues();
}
// 총괄 시트용: 큰 칸(브레인스토밍·초안·데이터JSON)은 읽지 않고 자리만 비워 둔다.
// 한 학생 줄의 99%가 그 세 칸이고 갱신이 1~2분마다 도므로 차이가 크다. 열 위치는 COL 그대로 유지된다.
function overviewRows(sh) {
  const last = sh.getLastRow();
  const n = last - 1;
  if (n < 1) return [];
  const a = sh.getRange(2, 1, n, 8).getValues();              // 학번 … 자동집계 (1-8)
  const b = sh.getRange(2, COL.pdf, n, 1).getValues();        // 초안 PDF (11)
  const c = sh.getRange(2, COL.dup, n, 4).getValues();        // 중복 … 최종 PDF (13-16)
  const out = [];
  const stale = staleRows(n, (i) => [a[i][COL.sid - 1], a[i][COL.name - 1], a[i][COL.phase - 1], c[i][0], ms(a[i][COL.at - 1])]);
  for (let i = 0; i < n; i++) {
    if (String(c[i][0] || "") === "이어받음") continue;             // 원래 줄에 이어 붙인 빈 줄은 총괄에서 뺀다
    if (stale[i] !== undefined) continue;                         // 다른 기기에서 로그인만 하고 멈춘 줄
    out.push(a[i].concat(["", "", b[i][0], ""], c[i]));        // 9,10 = 빈칸 / 12 = 빈칸
  }
  return out;
}
// 학번·이름·열쇠 칸만 읽습니다 (브레인스토밍·초안·JSON 같은 큰 칸을 건드리지 않아 훨씬 가볍습니다)
function idRows(sh) {
  const last = sh.getLastRow();
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, COL.key).getValues();
}
// 학번 + 열쇠가 모두 맞는 줄
function findRow(sh, sid, key) {
  if (!key) return 0;
  const rows = idRows(sh);
  for (let i = 0; i < rows.length; i++) if (String(rows[i][COL.sid - 1]) === String(sid) && String(rows[i][COL.key - 1]) === String(key)) return i + 2;
  return 0;
}
function newKey() { return Utilities.getUuid().replace(/-/g, "").slice(0, 20); }

// 이 기기의 줄(r)은 조사·초안 작성 중인데 같은 학번·이름의 다른 줄이 이미 초안 이상을 냈으면
// (예: 1회차에 기기 A로 로그인만 하고, 기기 B로 초안을 냄) 2회차에 기기 A로 들어와도 낸 글이 열리게 합니다.
// 멈춘 줄은 "이어받음"으로 숨기고, 앞선 줄의 열쇠를 이 기기에도 줍니다(두 기기가 같은 줄을 씀).
function moveToAhead(sh, r, sid, name) {
  return withLock(30000, "앞선 줄로 잇기 " + sid, function () {
    const last = sh.getLastRow();
    const v = sh.getRange(2, 1, last - 1, COL.dup).getValues();
    const st = staleRows(v.length, (i) => [v[i][COL.sid - 1], v[i][COL.name - 1], v[i][COL.phase - 1], v[i][COL.dup - 1], ms(v[i][COL.at - 1])]);
    const ai = st[r - 2];
    if (!st.mv[r - 2] || ai === undefined || nameKey(v[ai][COL.name - 1]) !== nameKey(name)) return null;
    let key = String(v[ai][COL.key - 1] || "");
    if (!key) { key = newKey(); sh.getRange(ai + 2, COL.key).setValue(key); }
    const stamp = Utilities.formatDate(new Date(), "Asia/Seoul", "MM-dd HH:mm");
    sh.getRange(r, COL.key).setValue("이어받음 " + stamp);
    sh.getRange(r, COL.dup).setValue("이어받음");
    try { CacheService.getScriptCache().remove("mon_all"); } catch (e) {}
    logError("멈춘 줄을 앞선 줄로 잇기(정상 처리)", new Error("학번 " + sid + ": " + r + "행 → " + (ai + 2) + "행"), "다른 기기에서 낸 글이 열립니다");
    const a = sh.getRange(ai + 2, 1, 1, DRAFT_HEADER.length).getValues()[0];
    return { found: !!a[COL.json - 1], data: a[COL.json - 1] || null, at: a[COL.at - 1], phase: a[COL.phase - 1] || "", key: key,
             name: String(a[COL.name - 1] || name), dup: false, transferred: true,
             finalAt: String(a[COL.phase - 1]) === "done" ? (a[COL.finalAt - 1] || null) : null };
  }, true);
}

// 로그인: 열쇠가 맞으면 그 줄을, 없으면 (열쇠 칸이 비어 있는 같은 학번 줄이 있으면 이어받고) 아니면 새 줄을 만든다
function loadOrRegister(sid, name, key, nameOk, rid, rosterOk) {
  sid = String(sid || "").trim(); name = String(name || "").trim();
  if (!/^\d{3,}$/.test(sid) || !name) return { found: false, error: "BAD_ID" };
  // 시트 열기(드라이브 조회 몇 번)는 잠금 밖에서 합니다. 잠금 안에서 하면 수업 시작 때 30명이
  // 한꺼번에 로그인할 때 한 명이 1~3초씩 잠금을 쥐어 뒤쪽 학생이 30초를 넘겨 BUSY 가 납니다.
  const sh = draftSheet();
  const roster = rosterMap();                    // "명단" 탭 (없으면 null = 누구나 등록)
  // 2026-10-21 부하 시험: 90명이 한꺼번에 로그인하면 잠금에 한 줄로 서서 중앙 36초·최대 55초가 걸렸습니다.
  // 열쇠가 맞는 줄을 읽는 것은 잠금 없이 하고, 새 줄 붙이기는 잠금 안에서 붙이기 한 번만 합니다.
  {
    const r = findRow(sh, sid, key);
    if (r) {                                     // 열쇠가 맞는 줄 = 같은 기기. 그 줄을 그대로 이어 준다
      const v = sh.getRange(r, 1, 1, DRAFT_HEADER.length).getValues()[0];
      // 열쇠가 맞아도 이름이 다르면 바로 열어 주지 않습니다. 여러 학생이 같은 아이패드를 쓸 때
      // 앞 학생의 학번만 치면 그 학생 글이 열리기 때문입니다. 선생님 확인(nameOk)이 있으면 엽니다.
      const stored = String(v[COL.name - 1] || "");
      if (stored && nameKey(stored) !== nameKey(name) && !nameOk) return { found: false, error: "NAME_MISMATCH", hint: stored.slice(0, 1) + "*".repeat(Math.max(1, stored.length - 1)) };
      if ((PHASE_ORDER[String(v[COL.phase - 1] || "research")] || 0) < PHASE_ORDER.draftDone) {
        const moved = moveToAhead(sh, r, sid, stored || name);
        if (moved) return moved;
      }
      const taken = wasTaken(key);
      if (taken) clearTaken(key);                // 다시 로그인했으니 이제부터 저장을 받습니다
      // 막힌 새 기기가 '시작'을 한 번 더 누른 경우: 처음 막힐 때 받은 열쇠가 방금 만든 빈 줄과 맞아 그냥 지나갔습니다
      // (2026-10-28 10208: 두 기기에서 두 번째 누름에 조사부터 새로 시작). 아직 아무것도 저장하지 않은 중복 줄이면 다시 막습니다.
      let prior2 = false;
      if (!v[COL.json - 1] && String(v[COL.dup - 1] || "") === "Y") {
        const ids = idRows(sh), n = Math.max(1, sh.getLastRow() - 1);
        const ph = sh.getRange(2, COL.phase, n, 1).getValues(), dc = sh.getRange(2, COL.dup, n, 1).getValues();
        prior2 = ids.some((row, i) => i !== r - 2 && String(row[COL.sid - 1]) === String(sid) && nameKey(row[COL.name - 1]) === nameKey(stored || name)
          && String((dc[i] || [""])[0]) !== "이어받음" && (PHASE_ORDER[String((ph[i] || [""])[0])] || 0) >= PHASE_ORDER.draftDone);
      }
      return { found: !!v[COL.json - 1], data: v[COL.json - 1] || null, at: v[COL.at - 1], phase: v[COL.phase - 1] || "", key: key, priorSubmitted: prior2,
               name: String(v[COL.name - 1] || name), dup: String(v[COL.dup - 1] || "") === "Y", taken: taken,
               finalAt: String(v[COL.phase - 1]) === "done" ? (v[COL.finalAt - 1] || null) : null };
    }
  }
  // 열쇠가 없거나 모르는 열쇠 = 새 기기. "명단" 탭과 학번·이름이 다르면 막지 않고(전학생 등) 학생에게 한 번 확인받습니다.
  // 확인받은 뒤 등록하고, 선생님 현황 화면 카드와 오류 탭에 "명단 확인"으로 남깁니다.
  // (학번을 잘못 친 학생은 여기서 대부분 고쳐집니다. 남의 학번으로 들어와도 그 학생 줄을 덮지 않고 새 줄이 됩니다.)
  let rosterWhy = "";
  if (roster) {
    if (!roster.hasOwnProperty(sid)) rosterWhy = "명단에 없는 학번";
    else if (roster[sid] && nameKey(roster[sid]) !== nameKey(name)) rosterWhy = "명단의 이름과 다름";
    if (rosterWhy && !rosterOk) return { found: false, error: "ROSTER_CHECK", why: rosterWhy };
  }
  const noteRoster = function (k) {
    if (!rosterWhy) return;
    // 학번을 잘못 친 학생: 명단의 같은 이름 학번을 선생님 화면에만 보여 줌 (2026-10-28, 막힌 학생이 다른 학번으로 들어가 새로 쓴 일)
    const twin = roster[sid] ? "" : Object.keys(roster).filter((x) => nameKey(roster[x]) === nameKey(name)).slice(0, 3).join(", ");
    try { PropertiesService.getScriptProperties().setProperty("rmiss:" + k, rosterWhy + (roster[sid] ? " (명단: " + roster[sid] + ")" : "") + (twin ? " (같은 이름: " + twin + ")" : "")); } catch (e) {}
    logError("명단과 다른 로그인", new Error("학번 " + sid + ": " + rosterWhy + (roster[sid] ? ", 명단 이름 " + roster[sid] : "")), "입력한 이름 " + name);
  };
  const ids0 = idRows(sh);
  const canTransfer = ids0.some((row) => String(row[COL.sid - 1]) === String(sid) && !String(row[COL.key - 1] || ""));
  // 같은 학번·이름으로 이미 초안 이상을 낸 줄이 있으면 '이미 제출함'으로 알림 (새 기기로 처음부터 다시 쓰는 것 막기)
  let priorSubmitted = false;
  if (ids0.some((row) => String(row[COL.sid - 1]) === String(sid))) {
    const ph = sh.getRange(2, COL.phase, Math.max(1, sh.getLastRow() - 1), 1).getValues();
    const dupc = sh.getRange(2, COL.dup, Math.max(1, sh.getLastRow() - 1), 1).getValues();
    priorSubmitted = ids0.some((row, i) => String(row[COL.sid - 1]) === String(sid) && nameKey(row[COL.name - 1]) === nameKey(name)
      && String((dupc[i] || [""])[0]) !== "이어받음" && (PHASE_ORDER[String((ph[i] || [""])[0])] || 0) >= PHASE_ORDER.draftDone);
  }
  // 같은 로그인 시도가 다시 왔으면(학생 화면이 응답을 못 받고 다시 보냄) 새 줄을 또 만들지 않고 아까 만든 열쇠를 돌려줍니다.
  const cache = CacheService.getScriptCache();
  if (rid) {
    const prevKey = cache.get("rid:" + rid);
    if (prevKey) return { found: false, key: prevKey, name: name, dup: false, nameMismatch: false, again: true, priorSubmitted: priorSubmitted };
  }
  if (!canTransfer) {                            // 대부분: 새 줄을 끝에 붙이기만
    const fresh0 = newKey();
    const exists0 = ids0.some((row) => String(row[COL.sid - 1]) === String(sid));
    // 붙이기는 반드시 잠금 안에서 합니다. 2026-10-21 부하 시험에서 90명이 잠금 없이 동시에 appendRow 를 하자
    // 줄이 서로 덮여 80명의 줄이 사라졌습니다(UNKNOWN_KEY). 잠금 안에서는 붙이기 한 번만 하므로 금방 끝납니다.
    withLock(SAVE_LOCK_MS, "새 줄 " + sid, function () {
      sh.appendRow([sid, name, fresh0, new Date(), new Date(), "research", "", "", "", "", "", "", exists0 ? "Y" : "", "", "", ""]);
    }, true);
    if (rid) { try { cache.put("rid:" + rid, fresh0, 900); } catch (e) {} }
    noteRoster(fresh0);
    return { found: false, key: fresh0, name: name, dup: exists0, nameMismatch: false, priorSubmitted: priorSubmitted };
  }
  return withLock(30000, "로그인 " + sid, function () {
    // 열쇠 칸이 빈 같은 학번 줄(선생님이 열쇠를 지운 줄)을 이어받습니다. 두 기기가 같은 줄을 잡지 않도록 잠금 안에서.
    const ids = idRows(sh);
    const fresh = newKey();
    let nameBlocked = "";
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][COL.sid - 1]) !== String(sid) || String(ids[i][COL.key - 1] || "")) continue;
      const storedName = String(ids[i][COL.name - 1] || "");
      // 학번은 같은데 이름이 다르면 남의 줄을 넘겨주지 않는다. 막지는 않고 아래에서 새 줄을 만든다
      // (시험 중에 학생을 못 들어오게 하는 것보다, 두 사람 글을 모두 살리고 "중복"으로 표시하는 것이 안전하다)
      if (storedName && nameKey(storedName) !== nameKey(name)) { nameBlocked = storedName; continue; }
      const rr = i + 2;
      const v = sh.getRange(rr, 1, 1, DRAFT_HEADER.length).getValues()[0];
      sh.getRange(rr, COL.key).setValue(fresh);
      noteRoster(fresh);
      return { found: !!v[COL.json - 1], data: v[COL.json - 1] || null, at: v[COL.at - 1], phase: v[COL.phase - 1] || "", key: fresh,
               name: storedName || name, dup: String(v[COL.dup - 1] || "") === "Y", transferred: true,
               finalAt: String(v[COL.phase - 1]) === "done" ? (v[COL.finalAt - 1] || null) : null };
    }
    // 새 등록. 같은 학번이 이미 있으면 중복 표시
    const exists = ids.some((row) => String(row[COL.sid - 1]) === String(sid));
    sh.appendRow([sid, name, fresh, new Date(), new Date(), "research", "", "", "", "", "", "", exists ? "Y" : "", "", "", ""]);
    noteRoster(fresh);
    if (nameBlocked) logError("이름이 달라 새 줄로 등록", new Error("학번 " + sid + ": 시트에는 \"" + nameBlocked + "\", 입력은 \"" + name + "\""), "기존 줄은 그대로 두었습니다");
    return { found: false, key: fresh, name: name, dup: exists, nameMismatch: !!nameBlocked, priorSubmitted: priorSubmitted };
  }, true);
}

const PHASE_ORDER = { research: 0, draft: 1, draftDone: 2, final: 3, done: 4 };
// 잠금 대기 시간. 제출이 몰려도 앞사람이 잠금을 쥐는 시간이 짧아(줄 하나 읽고 쓰기) 대개 몇 초 안에 차례가 옵니다.
const SAVE_LOCK_MS = 45000;
function saveDraft(d, json, phase, pdfLink, opts) {
  opts = opts || {};
  // 줄 위치는 잠금 밖에서 찾습니다. 줄은 끝에 붙기만 하므로 위치가 바뀌지 않습니다.
  // (만일 선생님이 정렬해 위치가 바뀌었으면, 잠금 안에서 열쇠를 다시 확인해 엉뚱한 줄에 쓰지 않습니다.)
  const sh = draftSheet();
  let r = findRow(sh, d.sid, d.key);
  if (!r) return;
  return withLock(SAVE_LOCK_MS, "저장 " + d.sid, function () {
    let old = sh.getRange(r, 1, 1, DRAFT_HEADER.length).getValues()[0];
    if (String(old[COL.key - 1]) !== String(d.key) || String(old[COL.sid - 1]) !== String(d.sid)) {
      r = findRow(sh, d.sid, d.key);            // 줄이 옮겨졌으면 다시 찾음
      if (!r) return;
      old = sh.getRange(r, 1, 1, DRAFT_HEADER.length).getValues()[0];
    }
    const prev = String(old[COL.phase - 1] || "");
    // 늦게 도착한 자동 저장이 단계를 되돌리지 못하게 합니다. 단, 글은 그대로 저장합니다.
    // (예전에는 저장 전체를 버렸습니다. 그래서 교사가 "제출 취소"로 되돌린 뒤 다시 쓴 글이 서버에 안 남았습니다.)
    let ph = phase || "";
    // 서버가 더 앞선 단계면(제출 뒤 늦게 도착한 자동 저장 등) 아무것도 쓰지 않습니다.
    // 단계만 지키고 글을 쓰면 제출한 글이 1분 전 글로 덮입니다. 교사 "제출 취소"는 reopen 으로 단계를 먼저 되돌리므로 영향이 없습니다.
    if (!opts.allowRegress && (PHASE_ORDER[prev] || 0) > (PHASE_ORDER[ph] || 0)) return "STALE";
    const now = new Date();
    // 상태(JSON)가 칸 크기를 넘으면 잘라 넣지 않습니다. 자르면 다음 로그인 때 읽을 수 없게 되기 때문에
    // 이전에 저장된 온전한 값을 그대로 두고 오류 탭에 남깁니다.
    let js = String(json == null ? "" : json);
    if (js.length > 45000) {
      logError("상태(JSON)가 너무 커서 저장하지 않음", new Error("길이 " + js.length + " (상한 45000)"), d.sid);
      js = String(old[COL.json - 1] || "");
    }
    const row = [d.sid, old[COL.name - 1] || d.name, d.key, old[COL.reg - 1] || now, now, ph,
      num(d.meta, /초안 문장 (\d+)/), safeCell(d.meta), safeCell(String(d.brainstorm || "").slice(0, 20000)), safeCell(String(d.draft || "").slice(0, 20000)),
      phase === "draftDone" ? (pdfLink || "") : String(old[COL.pdf - 1] || ""), js, old[COL.dup - 1] || "",   // 제출하면 PDF 칸을 비워 새로 만들게 (제출 취소 뒤 다시 낸 글)
      phase === "draftDone" ? now : (old[COL.draftAt - 1] || ""), phase === "done" ? now : (old[COL.finalAt - 1] || ""),
      phase === "done" ? (pdfLink || "") : String(old[COL.finalPdf - 1] || "")];
    sh.getRange(r, 1, 1, row.length).setValues([row]);
    return "OK";
  }, true);
}
// 명단 탭을 통째로 바꿉니다. rows = JSON [[학번, 이름], ...]. 교사 열쇠가 맞아야 합니다.
// (학생 이름이 공개 저장소에 들어가지 않도록, 명단은 코드가 아니라 선생님 스프레드시트에만 둡니다.)
function putRoster(k, rowsJson) {
  const want = teacherKey();
  if (!want || String(k) !== want) return "BAD_KEY";
  let rows;
  try { rows = JSON.parse(rowsJson); } catch (e) { return "BAD_ROWS"; }
  if (!Array.isArray(rows) || !rows.length || rows.length > 2000) return "BAD_ROWS";
  rows = rows.map((r) => [String(r[0] || "").trim(), safeCell(String(r[1] || "").trim())]).filter((r) => /^\d{3,}$/.test(r[0]) && r[1]);
  const ss = logBook();
  const name = (CFG.overview || {}).rosterName || "명단";
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clearContents();
  sh.getRange(1, 1, 1, 2).setValues([["학번", "이름"]]).setFontWeight("bold");
  sh.getRange(2, 1, rows.length, 2).setNumberFormat("@").setValues(rows);
  sh.setFrozenRows(1);
  try { CacheService.getScriptCache().removeAll(["roster", "mon_all"]); } catch (e) {}
  return "OK_ROSTER " + rows.length;
}
// "명단" 탭(A열 학번, B열 이름) → { 학번: 이름 }. 탭이 없거나 비어 있으면 null.
// 로그인마다 시트를 읽지 않도록 2분 보관합니다. 명단을 고치면 2분 안에 반영됩니다.
function rosterMap() {
  const cache = (function () { try { return CacheService.getScriptCache(); } catch (e) { return null; } })();
  if (cache) { const hit = cache.get("roster"); if (hit) return hit === "none" ? null : JSON.parse(hit); }
  let map = null;
  try {
    const rs = logBook().getSheetByName((CFG.overview || {}).rosterName || "명단");
    if (rs && rs.getLastRow() >= 2) {
      rs.getRange(2, 1, rs.getLastRow() - 1, 2).getValues().forEach((r) => {
        const id = String(r[0] || "").trim();
        if (!/^\d{3,}$/.test(id)) return;
        map = map || {};
        map[id] = String(r[1] || "").trim();
      });
    }
  } catch (e) { logError("명단 읽기", e, ""); return null; }
  if (cache) { try { cache.put("roster", map ? JSON.stringify(map) : "none", 120); } catch (e) {} }
  return map;
}
/* ── PDF 만들기 (제출과 따로) ──
   학생 화면이 제출 성공 뒤 같은 내용을 phase=pdf 로 한 번 더 보냅니다. 실패해도 학생 글은 이미 시트에 있고,
   학생 화면이 조금 뒤 다시 요청하며, 그래도 빠진 것은 선생님 현황 화면이 열려 있을 때 조금씩 채웁니다(fillMissingPdfs).
   편집기에서 PDF빠진것만들기() 를 실행하면 빠진 것을 한꺼번에 만듭니다. */
function makePdfNow(d, kind, st) {
  if (kind === "draft" && (!CFG.draftPdf || (PHASE_ORDER[st.phase] || 0) < PHASE_ORDER.draftDone)) return "OK_PDF";
  if (kind === "final" && st.phase !== "done") return "BAD_PHASE";
  const have = kind === "final" ? st.finalPdf : st.pdf;
  if (have && !/^PDF 실패/.test(have)) return "OK_PDF";             // 이미 있음
  const cache = CacheService.getScriptCache();
  const ck = "pdfing:" + kind + ":" + d.key;
  if (cache.get(ck)) return "WAIT_PDF";                              // 같은 PDF 를 지금 다른 요청이 만드는 중
  cache.put(ck, "1", 120);
  try {
    const file = savePdf(d, kind)[0], url = file.getUrl();
    setPdfLink(d, kind === "final" ? COL.finalPdf : COL.pdf, url);
    if (kind === "final") {
      if (CFG.logSheet) { try { logRow(d, [file]); } catch (e1) { logError("제출명단 기록", e1, d.sid); } }   // 최종 PDF 가 생길 때 한 줄
      if (CFG.notifyEmail) { try { sendMail(d, [DriveApp.getFileById(url.match(/[-\w]{25,}/)[0])]); } catch (e2) { logError("메일 보내기", e2, d.sid); } }
    }
    return "OK_PDF";
  } catch (e) {
    logError(kind === "final" ? "최종 PDF" : "초안 PDF", e, d.sid);
    if (kind === "draft") setPdfLink(d, COL.pdf, "PDF 실패: " + String(e && e.message || e).slice(0, 120));
    return "PDF_FAIL";
  } finally { try { cache.remove(ck); } catch (e) {} }
}
// 제출명단 탭에서 그 학생의 마지막 줄 [파일] 칸에 PDF 링크를 넣습니다.
function updateLogFile(sid, key, url) {
  try {
    const sh = getLogSheet(); const last = sh.getLastRow();
    if (last < 2) return;
    const rows = sh.getRange(2, 1, last - 1, 11).getValues();
    const kp = String(key || "").slice(0, 6);
    for (let i = rows.length - 1; i >= 0; i--) {
      if (String(rows[i][1]) === String(sid) && String(rows[i][10] || "") === kp) { sh.getRange(i + 2, 9).setValue(url); return; }
    }
  } catch (e) { logError("제출명단 PDF 링크", e, sid); }
}
// 시트에 저장된 내용으로 빠진 PDF 를 만듭니다. max 개까지만 (요청 하나가 너무 길어지지 않게).
function fillMissingPdfs(max, olderSec) {
  const sh = draftSheet(); const rows = allRows(sh); const now = Date.now(); let made = 0;
  const bank = parseBank(PropertiesService.getScriptProperties().getProperty("bank") || "[]");
  for (let i = 0; i < rows.length && made < max; i++) {
    const r = rows[i]; if (isMerged(r) || !String(r[COL.key - 1] || "")) continue;   // 열쇠 없는 줄은 링크를 적을 수 없으므로 건너뜀
    const ph = String(r[COL.phase - 1] || "");
    const jobs = [];
    if (ph === "done" && !String(r[COL.finalPdf - 1] || "") && ms(r[COL.finalAt - 1]) && now - ms(r[COL.finalAt - 1]) > olderSec * 1000) jobs.push("final");
    if (CFG.draftPdf && (PHASE_ORDER[ph] || 0) >= PHASE_ORDER.draftDone && !String(r[COL.pdf - 1] || "") && ms(r[COL.draftAt - 1]) && now - ms(r[COL.draftAt - 1]) > olderSec * 1000) jobs.push("draft");
    for (let j = 0; j < jobs.length && made < max; j++) {
      let st = {}; try { st = JSON.parse(String(r[COL.json - 1] || "{}")); } catch (e) { continue; }
      const d = { sid: String(r[COL.sid - 1]), name: String(r[COL.name - 1] || ""), key: String(r[COL.key - 1] || ""),
        title: st.title || "영어 쓰기 수행평가", subtitle: st.subtitle || "", brainstorm: String(r[COL.brain - 1] || ""),
        draft: String(r[COL.draft - 1] || ""), final: String(st.final || ""), meta: String(r[COL.meta - 1] || ""), bank: bank,
        dup: String(r[COL.dup - 1] || "") === "Y" };
      const res = makePdfNow(d, jobs[j], { phase: ph, pdf: String(r[COL.pdf - 1] || ""), finalPdf: String(r[COL.finalPdf - 1] || "") });
      if (res === "OK_PDF" || res === "PDF_FAIL") made++;
    }
  }
  return made;
}
// 편집기에서 실행: 빠진 PDF 를 모두 만듭니다 (한 번에 최대 60개, 남으면 다시 실행).
function PDF빠진것만들기() {
  const n = fillMissingPdfs(60, 0);
  Logger.log("PDF " + n + "개를 만들었습니다. 0개가 나올 때까지 다시 실행하세요.");
}
// 제출 처리 전에 그 줄의 지금 상태를 봅니다 (같은 제출이 다시 왔는지, 이미 다음 단계인지)
function rowState(sh, r) {
  const v = sh.getRange(r, 1, 1, DRAFT_HEADER.length).getValues()[0];
  return { phase: String(v[COL.phase - 1] || ""), draftAt: v[COL.draftAt - 1], finalAt: v[COL.finalAt - 1],
           pdf: String(v[COL.pdf - 1] || ""), finalPdf: String(v[COL.finalPdf - 1] || "") };
}
function recentAt(d) { return d instanceof Date && !isNaN(d) && (Date.now() - d.getTime()) < 15 * 60 * 1000; }
// PDF 링크 칸만 씁니다. 글은 이미 저장했으므로 잠금을 못 잡아도 진행합니다(링크 한 칸이라 겹쳐도 안전).
function setPdfLink(d, col, link) {
  try {
    const sh = draftSheet(); const r = findRow(sh, d.sid, d.key);
    if (r) sh.getRange(r, col).setValue(link);   // 그 학생 줄의 칸 하나만 씀 (다른 학생과 겹치지 않아 잠금 불필요)
  } catch (e) { logError("PDF 링크 기록", e, d.sid); }
}

/* ── 기존 기록 잇기 ──
   학생 기기의 열쇠가 사라지면(다른 아이패드, Safari 기록 삭제, 7일 넘게 안 들어와 Safari 가 저장소를 지움 등)
   그 학생은 "중복" 표시된 새 줄로 처음부터 시작합니다. 선생님 현황 화면의 "기존 기록 잇기"를 누르면
   새 줄의 열쇠를 원래 줄로 옮깁니다. 학생이 다시 로그인하면 원래 글이 그대로 열립니다.
   그 사이(다시 로그인하기 전) 옛 화면이 보내는 저장은 받지 않습니다(TAKEN). */
function wasTaken(key) { try { return !!key && !!PropertiesService.getScriptProperties().getProperty("taken:" + key); } catch (e) { return false; } }
function clearTaken(key) { try { PropertiesService.getScriptProperties().deleteProperty("taken:" + key); } catch (e) {} }
function takeover(sid, kp, k) {
  const want = teacherKey();
  if (!want || String(k || "") !== want) return { error: "BAD_KEY" };
  sid = String(sid || "").trim(); kp = String(kp || "");
  if (!/^\d{3,}$/.test(sid) || kp.length < 6) return { error: "BAD_ARGS" };
  const sh = draftSheet();
  return withLock(30000, "기존 기록 잇기 " + sid, function () {
    const last = sh.getLastRow();
    if (last < 2) return { error: "NO_ROW" };
    const v = sh.getRange(2, 1, last - 1, COL.dup).getValues();     // 학번 … 중복 (큰 칸은 위치만 같이 읽힘)
    let di = -1;
    for (let i = 0; i < v.length; i++) {
      if (String(v[i][COL.sid - 1]) === sid && String(v[i][COL.dup - 1]) === "Y" && String(v[i][COL.key - 1]).indexOf(kp) === 0) { di = i; break; }
    }
    if (di < 0) return { error: "NO_DUP" };
    const nk = nameKey(v[di][COL.name - 1]);
    let oi = -1;
    for (let i = 0; i < v.length; i++) {
      if (i === di || String(v[i][COL.sid - 1]) !== sid || isMerged(v[i])) continue;
      if (nameKey(v[i][COL.name - 1]) !== nk) continue;          // 이름이 다른 줄(다른 학생)은 잇지 않는다
      if (oi < 0 || (PHASE_ORDER[v[i][COL.phase - 1]] || 0) > (PHASE_ORDER[v[oi][COL.phase - 1]] || 0)) oi = i;
    }
    if (oi < 0) return { error: "NO_ORIGINAL" };
    if ((PHASE_ORDER[v[di][COL.phase - 1]] || 0) > (PHASE_ORDER[v[oi][COL.phase - 1]] || 0)) return { error: "DUP_AHEAD" };
    const newKeyVal = String(v[di][COL.key - 1]);
    const stamp = Utilities.formatDate(new Date(), "Asia/Seoul", "MM-dd HH:mm");
    sh.getRange(oi + 2, COL.key).setValue(newKeyVal);
    sh.getRange(di + 2, COL.key).setValue("이어받음 " + stamp);    // 빈칸이 아니므로 다시 이어받거나 찾히지 않는다
    sh.getRange(di + 2, COL.dup).setValue("이어받음");
    PropertiesService.getScriptProperties().setProperty("taken:" + newKeyVal, String(Date.now()));
    try { CacheService.getScriptCache().remove("mon_all"); } catch (e) {}
    logError("기존 기록 잇기(정상 처리)", new Error("학번 " + sid + ": " + (di + 2) + "행 → " + (oi + 2) + "행"), "학생이 다시 로그인하면 원래 글이 열립니다");
    return { ok: true, phase: String(v[oi][COL.phase - 1] || "") };
  }, true);
}
function isMerged(row) { return String(row[COL.dup - 1] || "") === "이어받음"; }
/* 같은 학번·이름의 줄이 여럿일 때 남은(쓰지 않는) 줄 고르기. 가장 앞선 줄(b)이 초안 이상이고 이 줄이 그보다 뒤처졌을 때:
   - b 가 나중에 생긴 줄 (1회차에 기기 A로 로그인만 하고 기기 B로 초안을 냄)
   - b 가 최종 제출 (학생이 끝냈으니 다른 줄은 남은 것)
   - b 가 이 줄보다 나중에 저장됨 (새 기기에서 막힌 뒤 원래 기기로 돌아가 이어 씀)
   이런 줄은 현황·채점·총괄에서 숨깁니다. 그렇지 않은 줄(새 기기에서 막혀 기다리는 줄)은 지금처럼 보이고 선생님이 "기존 기록 잇기"로 잇습니다.
   그 기기로 다시 로그인했을 때 앞선 줄로 저절로 잇는 것(.mv)은 b 보다 먼저 생긴 조사·초안 작성 중 줄만입니다
   (학번·이름만 아는 사람이 새 기기로 남의 글을 열지 못하게).
   at(i) → [학번, 이름, 단계, 중복칸, 저장시각(ms)]. 돌려주는 값: { 숨길 줄: 앞선 줄 }, .n{앞선 줄: 숨긴 개수}, .mv{저절로 이을 줄: true} */
function staleRows(n, at) {
  const best = {};
  for (let i = 0; i < n; i++) {
    const r = at(i), sid = String(r[0] || "").trim();
    if (!sid || String(r[3] || "") === "이어받음") continue;
    const k = sid + "|" + nameKey(r[1]), o = PHASE_ORDER[String(r[2] || "research")] || 0, t = Number(r[4]) || 0;
    if (!(k in best) || o > best[k].o) best[k] = { o: o, i: i, t: t };   // 같은 단계면 먼저 생긴 줄(원래 줄)
  }
  const out = { n: {}, mv: {} };
  for (let i = 0; i < n; i++) {
    const r = at(i), sid = String(r[0] || "").trim();
    if (!sid || String(r[3] || "") === "이어받음") continue;
    const b = best[sid + "|" + nameKey(r[1])];
    const o = PHASE_ORDER[String(r[2] || "research")] || 0;
    if (b.i === i || o >= b.o || b.o < PHASE_ORDER.draftDone) continue;
    if (b.i > i || b.o === PHASE_ORDER.done || b.t >= (Number(r[4]) || 0)) {
      out[i] = b.i;
      out.n[b.i] = (out.n[b.i] || 0) + 1;
      if (b.i > i && o < PHASE_ORDER.draftDone) out.mv[i] = true;
    }
  }
  return out;
}
function readDraft(sid, key) {
  const sh = draftSheet();
  const r = findRow(sh, sid, key);
  if (!r) return { found: false };
  const v = sh.getRange(r, 1, 1, DRAFT_HEADER.length).getValues()[0];
  return { found: !!v[COL.json - 1], data: v[COL.json - 1], at: v[COL.at - 1], phase: v[COL.phase - 1] || "" };
}
// 학생 화면이 "정말 저장됐나?"를 확인할 때 쓰는 값들.
// draftAt 은 반드시 [초안제출시각] 칸이어야 합니다. [저장시각]을 돌려주면 1분마다 도는 자동 저장 때문에
// 초안 제출이 실패했는데도 항상 "저장되었습니다"가 나옵니다.
function checkStatus(sid, key) {
  const out = { draftAt: null, finalAt: null, draftPdf: "", finalPdf: "", phase: "", savedAt: null };
  if (!String(key || "")) return out;            // 열쇠가 없으면 확인해 주지 않는다 (같은 학번인 남의 줄이 잡힐 수 있다)
  try {
    const sh = draftSheet(); const r = findRow(sh, sid, key);
    if (r) {
      const v = sh.getRange(r, 1, 1, DRAFT_HEADER.length).getValues()[0];
      out.draftAt = v[COL.draftAt - 1] || null;
      out.savedAt = v[COL.at - 1] || null;
      out.phase = String(v[COL.phase - 1] || "");
      out.draftPdf = String(v[COL.pdf - 1] || "");
      out.finalPdf = String(v[COL.finalPdf - 1] || "");
      // 최종 제출 여부는 그 줄의 [최종제출시각]으로 봅니다(글 저장이 성공해야 찍힘).
      // 단계가 "제출 완료"일 때만 인정합니다. 교사가 "제출 취소"로 되돌린 학생이 다시 로그인했을 때
      // 예전 제출 시각 때문에 곧바로 "제출 완료" 화면으로 가지 않게 합니다.
      out.finalAt = out.phase === "done" ? (v[COL.finalAt - 1] || null) : null;
    }
  } catch (e) { if (isTransient(e)) throw e; logError("상태 확인(초안 시트)", e, sid); }
  return out;
}

/* ────────────────────────── 문서 만들기 (PDF) ────────────────────────── */

const C_INK = "#1B2436", C_MUTED = "#5D6675", C_LINE = "#D8DEE7", C_BG = "#F2F4F7", C_MARK = "#FFE58A", C_ACCENT = "#0E7C66", C_DANGER = "#B42318";

// kind: "final" | "draft"  →  만들어진 파일 목록을 돌려줍니다 (지금은 PDF 한 개)
function savePdf(d, kind) {
  const isFinal = kind === "final";
  const base = targetFolder(d.sid);
  let folder = base;
  if (!isFinal) folder = cachedFolder("fd:" + base.getId() + "/초안", function () { const it = base.getFoldersByName("초안"); return it.hasNext() ? it.next() : base.createFolder("초안"); });
  const stamp = Utilities.formatDate(new Date(), "Asia/Seoul", "yyyyMMdd_HHmm");
  const name = d.sid + "_" + d.name + (isFinal ? "" : "_초안") + (d.dup ? "_중복" : "") + "_" + stamp;

  const doc = DocumentApp.create(name);
  // 중간에 실패하면 만들다 만 구글 문서가 내 드라이브에 쌓이므로 휴지통으로 보냅니다.
  try { return [buildPdf(doc, d, isFinal, folder, name)]; }
  catch (e) { try { DriveApp.getFileById(doc.getId()).setTrashed(true); } catch (e2) {} throw e; }
}
function buildPdf(doc, d, isFinal, folder, name) {
  const body = doc.getBody();
  body.setMarginTop(48).setMarginBottom(48).setMarginLeft(56).setMarginRight(56);
  body.setAttributes({ [DocumentApp.Attribute.FONT_FAMILY]: "Arial", [DocumentApp.Attribute.FONT_SIZE]: 10.5, [DocumentApp.Attribute.FOREGROUND_COLOR]: C_INK });

  const finalStats = analyzeText(d.final, d.bank);
  const draftStats = analyzeText(draftPlain(d.draft), d.bank);
  const stats = isFinal ? finalStats : draftStats;

  // 제목
  para(body, d.title, { size: 20, bold: true, after: 2 });
  para(body, (d.subtitle ? d.subtitle + "  ·  " : "") + (isFinal ? "최종 제출" : "1회차 초안 제출"), { size: 10, color: C_MUTED, after: 8 });

  // 학생 정보 + 채점 요약 (한 표)
  const when = Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm");
  const rows = [
    ["학번", d.sid, "이름", d.name + (d.dup ? "  (중복 학번)" : "")],
    ["제출", when, "단계", isFinal ? "최종 글쓰기" : "초안"],
    [isFinal ? "최종 문장 수" : "초안 문장 수", String(stats.sentences.length), "Word Bank 표현", stats.used.length + " / " + (d.bank.length || 0)]
  ];
  if (isFinal) rows.push(["초안 문장 수", String(draftStats.sentences.length), "소요", pick(d.meta, /소요 ([^|]+)/)]);
  rows.push(["화면 이탈", pick(d.meta, /화면이탈 (\d+회)/), "한글 입력 / 선택", pick(d.meta, /한글입력 (\d+회)/) + " / " + pick(d.meta, /한글선택 (\d+회)/)]);
  rows.push(["사전 조회", pick(d.meta, /사전 (\d+회)/), "자동완성 차단 / 대량 입력", pick(d.meta, /자동완성차단 (\d+회)/) + " / " + pick(d.meta, /대량입력 (\d+회)/)]);
  infoTable(body, rows);

  // Word Bank 사용 현황
  para(body, "Word Bank", { size: 11, bold: true, before: 12, after: 3 });
  wordBankLine(body, d.bank, stats.used);

  // 본문
  if (isFinal) {
    heading(body, "Step 4. 최종본");
    if (stats.sentences.length) stats.sentences.forEach((sen, i) => numbered(body, i + 1, sen, d.bank, 12));
    else para(body, "(비어 있음)", { color: C_MUTED });
  }
  heading(body, "Step 3. 초안");
  draftBlock(body, d.draft, d.bank);
  heading(body, "Step 1-2. 예시 분석 및 브레인스토밍");
  brainstormBlock(body, d.brainstorm);

  // 자동 집계 (감사용)
  heading(body, "자동 집계");
  para(body, d.meta || "-", { size: 8.5, color: C_MUTED });
  para(body, "이 문서는 작성 페이지의 제출 시점에 자동 생성되었습니다. 노란 표시 = Word Bank 표현.", { size: 8, color: C_MUTED, before: 6 });

  doc.saveAndClose();
  const docFile = DriveApp.getFileById(doc.getId());
  const pdf = folder.createFile(docFile.getAs("application/pdf").setName(name + ".pdf"));
  docFile.setTrashed(true);
  return pdf;
}

// ---- 문서 조각 ----
function para(body, text, o) {
  o = o || {};
  const p = body.appendParagraph(String(text || ""));
  p.setSpacingBefore(o.before || 0).setSpacingAfter(o.after == null ? 2 : o.after);
  const t = p.editAsText();
  t.setFontSize(o.size || 10.5).setBold(!!o.bold).setForegroundColor(o.color || C_INK);
  if (o.font) t.setFontFamily(o.font);
  return p;
}
function heading(body, text) {
  const p = para(body, text, { size: 12, bold: true, before: 14, after: 4 });
  return p;
}
function infoTable(body, rows) {
  const t = body.appendTable(rows);
  t.setBorderColor(C_LINE).setBorderWidth(0.75);
  for (let r = 0; r < t.getNumRows(); r++) {
    const row = t.getRow(r);
    for (let c = 0; c < row.getNumCells(); c++) {
      const cell = row.getCell(c);
      cell.setPaddingTop(3).setPaddingBottom(3).setPaddingLeft(6).setPaddingRight(6);
      const tx = cell.editAsText();
      tx.setFontSize(9.5);
      if (c % 2 === 0) { cell.setBackgroundColor(C_BG); tx.setBold(true).setForegroundColor(C_MUTED); cell.setWidth(78); }
      else { tx.setForegroundColor(C_INK); }
    }
  }
  return t;
}
function wordBankLine(body, bank, used) {
  const p = body.appendParagraph("");
  p.setSpacingAfter(2);
  const t = p.editAsText();
  let pos = 0;
  bank.forEach((w, i) => {
    const label = (used.indexOf(i) >= 0 ? "✓ " : "") + w.label;
    t.appendText(label);
    const end = pos + label.length - 1;
    t.setFontSize(pos, end, 10);
    if (used.indexOf(i) >= 0) { t.setBackgroundColor(pos, end, C_MARK).setBold(pos, end, true).setForegroundColor(pos, end, C_INK); }
    else { t.setBold(pos, end, false).setForegroundColor(pos, end, C_MUTED).setBackgroundColor(pos, end, "#FFFFFF"); }
    pos = end + 1;
    if (i < bank.length - 1) { t.appendText("   "); t.setBackgroundColor(pos, pos + 2, "#FFFFFF"); pos += 3; }
  });
  return p;
}
// 번호가 붙은 문장 한 줄 (영문은 Georgia), Word Bank 구간을 노란 배경으로
function numbered(body, n, text, bank, size) {
  const prefix = "(" + n + ")  ";
  const p = body.appendParagraph(prefix + text);
  p.setSpacingAfter(3).setLineSpacing(1.35);
  const t = p.editAsText();
  t.setFontSize(size || 11.5).setFontFamily("Georgia").setForegroundColor(C_INK);
  t.setFontSize(0, prefix.length - 1, 9).setForegroundColor(0, prefix.length - 1, C_MUTED);
  matchRanges(text, bank).forEach((r) => { t.setBackgroundColor(prefix.length + r.s, prefix.length + r.e - 1, C_MARK); });
  return p;
}
function draftBlock(body, draftText, bank) {
  const lines = String(draftText || "").split("\n");
  if (!lines.join("").trim()) { para(body, "(비어 있음)", { color: C_MUTED }); return; }
  lines.forEach((line) => {
    const m = line.match(/^\((\d+)\)\s?(.*)$/);
    if (m) {
      if (!m[2].trim()) { para(body, "(" + m[1] + ")  ", { size: 9, color: C_MUTED, font: "Georgia" }); return; }
      numbered(body, m[1], m[2], bank, 11);
    } else if (line.trim()) {
      para(body, line, { size: 10, bold: true, before: 6, after: 2, color: C_MUTED });
    }
  });
}
function brainstormBlock(body, text) {
  const lines = String(text || "").split("\n");
  if (!lines.join("").trim()) { para(body, "(비어 있음)", { color: C_MUTED }); return; }
  lines.forEach((line) => {
    if (!line.trim()) return;
    if (/^\[.*\]$/.test(line.trim())) { para(body, line.trim().replace(/[\[\]]/g, ""), { size: 10, bold: true, before: 6, after: 2, color: C_MUTED }); return; }
    const m = line.match(/^([^:]{1,40}:|\d\.\s[^\s]+(?:\s[A-Za-z→\d ]+)?)\s*(.*)$/);
    const p = body.appendParagraph(line);
    p.setSpacingAfter(2);
    const t = p.editAsText(); t.setFontSize(10.5);
    if (m && m[1]) { t.setBold(0, m[1].length - 1, true).setForegroundColor(0, m[1].length - 1, C_MUTED); }
  });
}
function draftPlain(draftText) {
  return String(draftText || "").split("\n").map((l) => { const m = l.match(/^\(\d+\)\s?(.*)$/); return m ? m[1] : ""; }).filter((x) => x.trim()).join(" ");
}
function pick(meta, re) { const m = String(meta || "").match(re); return m ? m[1].trim() : "-"; }

// ---- 분석 (작성 페이지와 같은 규칙) ----
function parseBank(json) {
  try {
    const arr = JSON.parse(json || "[]");
    return arr.map((w) => ({ label: String(w.label || ""), re: new RegExp(w.source, String(w.flags || "i").replace("g", "")) })).filter((w) => w.label);
  } catch (e) { return []; }
}
function splitSentences(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t) return [];
  const out = []; const re = /[^.!?]+(?:[.!?]+["')\]]*|$)/g; let m;
  while ((m = re.exec(t)) !== null) {
    if (m.index === re.lastIndex) { re.lastIndex++; continue; }
    const s = m[0].trim(); if (/[A-Za-z]{2,}/.test(s)) out.push(s);
  }
  return out;
}
function analyzeText(text, bank) {
  const used = [];
  (bank || []).forEach((w, i) => { if (w.re.test(String(text || ""))) used.push(i); });
  return { sentences: splitSentences(text), used: used };
}
function matchRanges(text, bank) {
  const ranges = [];
  (bank || []).forEach((w) => {
    const g = new RegExp(w.re.source, w.re.flags.includes("g") ? w.re.flags : w.re.flags + "g"); let m;
    while ((m = g.exec(text)) !== null) { if (!m[0].length) { g.lastIndex++; continue; } ranges.push({ s: m.index, e: m.index + m[0].length }); }
  });
  ranges.sort((a, b) => a.s - b.s || b.e - a.e);
  const out = []; let pos = 0;
  ranges.forEach((r) => { if (r.s < pos) return; out.push(r); pos = r.e; });
  return out;
}

function baseFolder() {
  if (CFG.folderId) return DriveApp.getFolderById(CFG.folderId);
  // 잠금을 못 잡아도 진행합니다. 최악의 경우 같은 이름 폴더가 하나 더 생기는 것이고, 글이 사라지지는 않습니다.
  return withLock(20000, "기본 폴더", function () {
    const it = DriveApp.getFoldersByName(CFG.folderName);
    return it.hasNext() ? it.next() : DriveApp.createFolder(CFG.folderName);
  }, false);
}

// 학번 앞 세 자리로 반별 하위 폴더 (10315 → "103")
function targetFolder(sid) {
  const base = baseFolder();
  if (!CFG.subfolderByClass) return base;
  const m = String(sid).match(/^\d{3}/);
  if (!m) return base;
  const name = m[0] + "반";
  return cachedFolder("fd:" + name, function () {
    return withLock(20000, "반 폴더 " + name, function () {
      const it = base.getFoldersByName(name);
      return it.hasNext() ? it.next() : base.createFolder(name);
    }, false);
  });
}
// 반 폴더는 한 번 찾으면 ID 를 보관해 둡니다. 제출이 몰릴 때 폴더를 찾느라 학생 저장과 같은 잠금을 줄 세우지 않게 합니다.
function cachedFolder(prop, make) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(prop);
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  }
  const f = make();
  try { props.setProperty(prop, f.getId()); } catch (e) {}
  return f;
}

/* ────────────────────────── 제출 명단 시트 ────────────────────────── */

function logRow(d, files) {
  // 동시에 appendRow 를 하면 줄이 서로 덮일 수 있어(2026-10-21 부하 시험) 반드시 잠금 안에서 붙입니다.
  return withLock(SAVE_LOCK_MS, "제출명단 " + d.sid, function () {
    const sheet = getLogSheet();
    sheet.appendRow([
      new Date(), d.sid, safeCell(d.name),
      num(d.meta, /최종 문장 (\d+)/), num(d.meta, /표현 (\d+)/),
      num(d.meta, /화면이탈 (\d+)/), num(d.meta, /한글입력 (\d+)/),
      safeCell(d.meta),
      files.length && files[0] ? files[0].getUrl() : "PDF 없음",
      d.dup ? "중복" : "", String(d.key || "").slice(0, 6)
    ]);
  }, true);
}

function getLogSheet() { return cachedSheet("log", getLogSheetFresh); }
// 제출명단 스프레드시트 파일 (이미 열린 것을 그대로 씁니다. 예전에는 같은 파일을 한 번 더 열었습니다)
function logBook() { return getLogSheet().getParent(); }
function getLogSheetFresh() {
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty("logSheetId");
  // 빠른 길: 이미 제자리(제출물 폴더)에 있다고 확인한 파일이면 드라이브를 묻지 않고 바로 엽니다.
  // 요청마다 하던 드라이브 조회(파일 찾기·휴지통·부모 폴더 확인) 3~4번을 줄여 응답이 빨라집니다.
  if (saved && props.getProperty("logSheetOk") === saved) {
    try { return logTab(SpreadsheetApp.openById(saved)); } catch (e) { props.deleteProperty("logSheetOk"); }
  }
  const folder = baseFolder();
  if (saved) {
    try {
      const f = DriveApp.getFileById(saved);
      if (!f.isTrashed()) {
        // 예전 테스트 때 다른 폴더(내 드라이브 등)에 만들어졌으면 제출물 폴더로 옮긴다
        let inFolder = false; const ps = f.getParents();
        while (ps.hasNext()) { if (ps.next().getId() === folder.getId()) inFolder = true; }
        if (!inFolder) { try { f.moveTo(folder); } catch (e) {} }
        props.setProperty("logSheetOk", saved);
        return logTab(SpreadsheetApp.openById(saved));
      }
    } catch (e) {}
    props.deleteProperty("logSheetId");
  }
  const it = folder.getFilesByName(CFG.logSheetName);
  while (it.hasNext()) {
    const f = it.next();
    if (f.getMimeType() === MimeType.GOOGLE_SHEETS) { props.setProperty("logSheetId", f.getId()); return logTab(SpreadsheetApp.openById(f.getId())); }
  }
  const ss = SpreadsheetApp.create(CFG.logSheetName);
  try { DriveApp.getFileById(ss.getId()).moveTo(folder); } catch (e) {}
  props.setProperty("logSheetId", ss.getId());
  const sheet = ss.getSheets()[0];
  sheet.setName(CFG.logSheetName);
  sheet.appendRow(["제출시각", "학번", "이름", "문장수", "표현수", "화면이탈", "한글입력", "자동집계", "파일", "중복", "열쇠"]);
  sheet.setFrozenRows(1);
  return sheet;
}
// 제출명단 파일 안의 "제출명단" 탭 (없으면 첫 탭)
function logTab(ss) { return ss.getSheetByName(CFG.logSheetName) || ss.getSheets()[0]; }
// 제출명단 파일이 어디 있는지 알려 줍니다. 실행 후 아래 "실행 로그"에 뜨는 주소를 클릭하세요.
function whereIsLogSheet() {
  const sh = getLogSheet();
  const ss = sh.getParent();
  const f = DriveApp.getFileById(ss.getId());
  const parents = []; const ps = f.getParents();
  while (ps.hasNext()) parents.push(ps.next().getName());
  let owner = "(공유 드라이브)";
  try { const o = f.getOwner(); if (o) owner = o.getEmail(); } catch (e) {}
  Logger.log("제출명단 파일 주소: " + ss.getUrl());
  Logger.log("들어 있는 폴더: " + (parents.length ? parents.join(", ") : "(내 드라이브 최상위)"));
  Logger.log("소유 계정: " + owner + "   휴지통: " + (f.isTrashed() ? "예" : "아니오"));
  Logger.log("탭: " + ss.getSheets().map(function (x) { return x.getName(); }).join(", "));
  return ss.getUrl();
}
// 제출명단 파일을 못 찾을 때 한 번 실행: 저장된 연결을 지우고 폴더에서 다시 찾거나 새로 만듭니다.
function relinkLogSheet() {
  PropertiesService.getScriptProperties().deleteProperty("logSheetId");
  PropertiesService.getScriptProperties().deleteProperty("logSheetOk");
  _sheetCache = {};                              // 보관해 둔 손잡이도 버리고 처음부터 다시 찾습니다
  whereIsLogSheet();
}

function num(text, re) { const m = String(text || "").match(re); return m ? Number(m[1]) : ""; }

/* ────────────────────────── 총괄 시트 ────────────────────────── */

const STATUS_LABEL = { research: "조사 중", draft: "초안 작성 중", draftDone: "초안 제출", final: "최종 작성 중", done: "최종 제출" };
const STATUS_COLOR = { "미접속": "#EEEEEE", "조사 중": "#E9F0FC", "초안 작성 중": "#DCE7FA", "초안 제출": "#FFF4CC", "최종 작성 중": "#FFE9B0", "최종 제출": "#DDF2EC" };

/* ── 색 규칙 ────────────────────────────────────────────────────
   숫자가 커질수록 진해집니다. 흰 칸 = 아무 일 없음. 선생님이 훑어볼 때 눈에 걸리게 하는 것이 목적입니다. */
const C_OK = "#FFFFFF", C_W1 = "#FFF8DC", C_W2 = "#FFE0B2", C_W3 = "#F8C9C4";
const C_HEAD = "#1B2436", C_HEADTX = "#FFFFFF", C_SUB = "#F2F4F7", C_STALE = "#F8C9C4", C_DUP = "#FCE4E1";

// 이탈: 1-2회 연노랑, 3-5회 주황, 6회 이상 빨강
function leaveColor(n) { n = Number(n) || 0; return n === 0 ? C_OK : n <= 2 ? C_W1 : n <= 5 ? C_W2 : C_W3; }
// 한글 입력·대량 입력처럼 한 번만 나와도 눈에 띄어야 하는 것
function strictColor(n) { n = Number(n) || 0; return n === 0 ? C_OK : n <= 2 ? C_W2 : C_W3; }
function dictColor(n) { n = Number(n) || 0; return n <= 20 ? C_OK : n <= 50 ? C_W1 : C_W2; }
// 반별 요약의 "이탈 있는 학생" 처럼 사람 수를 셀 때 (한 반 30명 기준)
function countColor(n) { n = Number(n) || 0; return n === 0 ? C_OK : n <= 3 ? C_W1 : n <= 8 ? C_W2 : C_W3; }

function classOf(sid) {
  const m = String(sid).match(/^(\d)(\d{2})/);
  return m ? (Number(m[1]) + "학년 " + Number(m[2]) + "반") : "기타";
}
function fmt(d) { return (d instanceof Date && !isNaN(d)) ? Utilities.formatDate(d, "Asia/Seoul", "MM-dd HH:mm") : (d ? String(d) : ""); }

/* 학생 현황 한 판을 그립니다. "총괄"(전체)과 반별 탭이 같은 함수를 씁니다.
   수업 중에 훑어보는 화면이므로 왼쪽부터 [이름 · 상태 · 이탈 · 한글 · 대량]을 놓고,
   숫자가 커질수록 칸 색이 진해집니다. 제출 시각·PDF 같은 것은 오른쪽에 둡니다. */
function writeStatusSheet(ss, sheetName, title, recs, withClass) {
  const HEAD = (withClass ? ["반"] : []).concat(
    ["학번", "이름", "상태", "이탈", "한글", "대량", "사전", "초안 문장", "표현", "최종 문장",
     "마지막 저장", "조용함", "첫 접속", "초안 제출", "최종 제출", "소요", "확인", "초안 PDF", "최종 PDF"]);
  const WIDTH = (withClass ? [80] : []).concat(
    [70, 96, 110, 62, 62, 62, 62, 76, 56, 76, 100, 66, 100, 100, 100, 116, 90, 130, 130]);
  // withClass=true 는 전체를 모은 "총괄", false 는 반별 탭.
  // 반별 탭은 수업 중에 훑어보는 화면이라 글자와 줄 높이를 키웁니다.
  const BIG = !withClass;

  let sh = ss.getSheetByName(sheetName);
  let fresh = false;
  if (!sh) { sh = ss.insertSheet(sheetName); fresh = true; }
  sh.clear();

  const stamp = Utilities.formatDate(new Date(), "Asia/Seoul", "MM-dd HH:mm:ss");
  const on = recs.filter((r) => r.status !== "미접속").length;
  const leaved = recs.filter((r) => Number(r.leave) > 0).length;
  const drafted = recs.filter((r) => r.phase === "draftDone" || r.phase === "final" || r.phase === "done").length;
  const doneN = recs.filter((r) => r.phase === "done").length;
  const staleN = recs.filter((r) => r.stale).length;

  // 1행: 제목 + 갱신 시각 / 2행: 한 줄 요약
  // 셀을 병합하지 않습니다. 병합한 줄이 고정 열 경계를 가로지르면
  // "병합된 셀의 일부만 포함된 열을 고정할 수 없습니다" 오류가 나면서 갱신이 통째로 멈춥니다.
  // 대신 배경색만 줄 전체에 칠하고 글자는 A열에 둡니다(옆 칸이 비어 있어 그대로 흘러 보입니다).
  sh.getRange(1, 1, 1, HEAD.length).setBackground(C_HEAD);
  sh.getRange(1, 1).setValue(title + "  ·  마지막 갱신 " + stamp)
    .setFontSize(13).setFontWeight("bold").setFontColor(C_HEADTX).setVerticalAlignment("middle");
  sh.setRowHeight(1, 30);
  // 이탈한 학생 이름을 바로 적어 둡니다. 표를 훑지 않아도 누구인지 보이게.
  const leaveNames = recs.filter((r) => Number(r.leave) > 0)
    .sort((a, b) => Number(b.leave) - Number(a.leave))
    .map((r) => r.name + " " + r.leave).slice(0, 12).join(", ");
  const staleNames = recs.filter((r) => r.stale).map((r) => r.name).slice(0, 8).join(", ");
  sh.getRange(2, 1, 1, HEAD.length).setBackground(leaved ? "#FFF1F0" : C_SUB);
  sh.getRange(2, 1).setValue(
    "인원 " + recs.length + "   접속 " + on + "   초안 제출 " + drafted + "   최종 제출 " + doneN +
    (leaved ? "        ⚠ 이탈 " + leaved + "명: " + leaveNames : "        이탈 없음") +
    (staleN ? "        ⏸ 조용함: " + staleNames : ""))
    .setFontSize(BIG ? 12 : 11).setFontWeight(leaved ? "bold" : "normal")
    .setFontColor(leaved ? "#B42318" : "#1B2436")
    .setVerticalAlignment("middle");
  sh.setRowHeight(2, BIG ? 32 : 24);

  // 3행: 열 이름
  sh.getRange(3, 1, 1, HEAD.length).setValues([HEAD])
    .setFontWeight("bold").setFontColor(C_HEADTX).setBackground("#3A4761")
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(3, 26);

  const body = recs.map((r) => (withClass ? [r.cls] : []).concat(
    [r.sid, r.name, r.status, r.leave, r.hangul, r.burst, r.dict, r.dCount, r.expr, r.fCount,
     r.at, r.stale ? r.stale + "분" : "", r.reg, r.draftAt, r.finalAt, r.spent,
     (r.dup ? "중복" : "") + (r.dup && r.note ? " · " : "") + r.note, r.pdf, r.finalPdf]));

  if (body.length) {
    const rng = sh.getRange(4, 1, body.length, HEAD.length);
    rng.setValues(body);
    // 색은 한 번에 칠합니다 (칸마다 부르면 갱신이 느려집니다)
    const o = withClass ? 1 : 0;
    const bg = recs.map((r) => {
      const row = new Array(HEAD.length).fill(C_OK);
      row[o + 2] = STATUS_COLOR[r.status] || C_OK;      // 상태
      row[o + 3] = leaveColor(r.leave);                 // 이탈
      row[o + 4] = strictColor(r.hangul);               // 한글
      row[o + 5] = strictColor(r.burst);                // 대량
      row[o + 6] = dictColor(r.dict);                   // 사전
      if (r.stale) { row[o + 10] = C_STALE; row[o + 11] = C_STALE; }   // 마지막 저장 / 조용함
      if (r.dup || r.note) row[o + 16] = C_DUP;         // 확인
      return row;
    });
    rng.setBackgrounds(bg);
    rng.setFontColors(recs.map((r) => {
      const row = new Array(HEAD.length).fill("#1B2436");
      if (Number(r.leave) > 5) row[o + 3] = "#B42318";
      if (Number(r.hangul) > 2) row[o + 4] = "#B42318";
      return row;
    }));
    // 숫자 칸은 가운데로, 이름은 왼쪽
    sh.getRange(4, o + 4, body.length, 7).setHorizontalAlignment("center");
    sh.getRange(4, o + 1, body.length, 1).setHorizontalAlignment("center");
    sh.getRange(4, 1, body.length, HEAD.length).setVerticalAlignment("middle");
    if (body.length > 1) sh.getRange(4, 1, body.length, HEAD.length).setBorder(null, null, null, null, null, true, "#E4E8EF", SpreadsheetApp.BorderStyle.SOLID);
    if (BIG) {
      // 이름·상태·이탈은 멀리서도 보이게 키웁니다
      sh.getRange(4, 1, body.length, HEAD.length).setFontSize(12);
      sh.getRange(4, o + 2, body.length, 1).setFontSize(14).setFontWeight("bold");   // 이름
      sh.getRange(4, o + 3, body.length, 1).setFontSize(13).setFontWeight("bold");   // 상태
      sh.getRange(4, o + 4, body.length, 1).setFontSize(16).setFontWeight("bold");   // 이탈
      sh.setRowHeights(4, body.length, 34);   // 한 줄씩 부르면 갱신이 느려집니다
    }
  }
  sh.setFrozenRows(3);
  sh.setFrozenColumns(withClass ? 3 : 2);
  // 열 너비는 clear() 로 지워지지 않으므로 시트를 처음 만들 때만 정합니다 (갱신이 1~2분마다 도니까)
  if (fresh) WIDTH.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  return sh;
}

// "총괄"·반별 탭·"반별 요약"을 처음부터 다시 씁니다. 학생 요청이 오면 maybeRebuildOverview() 가 알아서 부릅니다.
function rebuildOverview() {
  // 잠금을 잡지 않습니다. 총괄·반별 탭은 학생 상태를 쓰는 "초안" 시트와 다른 탭이라 서로 안 부딪히고,
  // 여기서 잠금을 잡으면 갱신하는 몇 초 동안 30명의 저장이 줄을 서게 됩니다.
  // 갱신이 겹쳐 도는 것은 maybeRebuildOverview 의 시간 간격이 막아 줍니다.
  {
    const ss = logBook();
    const ov = CFG.overview || {};
    const rows = overviewRows(draftSheet());

    // 명단(선택): A열 학번, B열 이름
    const roster = {};
    const rs = ss.getSheetByName(ov.rosterName || "명단");
    if (rs && rs.getLastRow() >= 2) {
      rs.getRange(2, 1, rs.getLastRow() - 1, 2).getValues().forEach((r) => { const id = String(r[0] || "").trim(); if (/^\d{3,}$/.test(id)) roster[id] = String(r[1] || "").trim(); });
    }
    const hasRoster = Object.keys(roster).length > 0;

    // 학생 한 명 = 기록 하나
    const recs = [];
    const seen = {};
    const now = Date.now();
    rows.forEach((r) => {
      const sid = String(r[COL.sid - 1] || "").trim(); if (!sid) return;
      seen[sid] = true;
      const meta = String(r[COL.meta - 1] || "");
      const phase = String(r[COL.phase - 1] || "research");
      const name = String(r[COL.name - 1] || "");
      const at = r[COL.at - 1];
      const writing = phase === "research" || phase === "draft" || phase === "final";
      // 쓰고 있어야 하는데 3분 넘게 저장이 없으면 기기가 끊어진 것일 수 있습니다.
      const quietMin = (at instanceof Date && !isNaN(at)) ? Math.floor((now - at.getTime()) / 60000) : -1;
      recs.push({
        cls: classOf(sid), sid: sid, name: name, status: STATUS_LABEL[phase] || phase, phase: phase,
        leave: num(meta, /화면이탈 (\d+)/), hangul: num(meta, /한글입력 (\d+)/), hangulSel: num(meta, /한글선택 (\d+)/),
        burst: num(meta, /대량입력 (\d+)/), auto: num(meta, /자동완성차단 (\d+)/), dict: num(meta, /사전 (\d+)/),
        dCount: r[COL.count - 1] || "", fCount: phase === "done" ? num(meta, /최종 문장 (\d+)/) : "",
        expr: phase === "done" ? num(meta, /표현 (\d+)/) : num(meta, /\(표현 (\d+)\)/),
        reg: fmt(r[COL.reg - 1]), at: fmt(at), draftAt: fmt(r[COL.draftAt - 1]), finalAt: fmt(r[COL.finalAt - 1]),
        spent: pick(meta, /소요 ([^|]+)/) === "-" ? "" : pick(meta, /소요 ([^|]+)/).replace(/조사|초안|최종/g, "").replace(/\s+/g, " ").trim(),
        dup: String(r[COL.dup - 1] || "") === "Y",
        note: hasRoster ? (roster[sid] ? (roster[sid] === name.trim() ? "" : "이름 다름") : "명단에 없음") : "",
        stale: writing && quietMin >= 3 ? quietMin : 0,
        pdf: String(r[COL.pdf - 1] || ""), finalPdf: String(r[COL.finalPdf - 1] || "")
      });
    });
    if (hasRoster) Object.keys(roster).forEach((sid) => {
      if (seen[sid]) return;
      recs.push({ cls: classOf(sid), sid: sid, name: roster[sid], status: "미접속", phase: "", leave: "", hangul: "", hangulSel: "",
        burst: "", auto: "", dict: "", dCount: "", fCount: "", expr: "", reg: "", at: "", draftAt: "", finalAt: "",
        spent: "", dup: false, note: "", stale: 0, pdf: "", finalPdf: "" });
    });
    recs.sort((a, b) => (Number(a.sid) - Number(b.sid)) || ((a.dup ? 1 : 0) - (b.dup ? 1 : 0)));

    writeStatusSheet(ss, ov.name || "총괄", "전체", recs, true);

    // 반별 탭: 수업 들어가서 그 반 탭만 보면 됩니다
    const classes = {};
    recs.forEach((r) => { (classes[r.cls] || (classes[r.cls] = [])).push(r); });
    Object.keys(classes).sort().forEach((cls) => {
      if (cls === "기타") return;
      writeStatusSheet(ss, cls, cls, classes[cls], false);
    });

    // 반별 요약 (학생 단위로 셈: 같은 학번의 여러 줄은 가장 앞선 상태 하나로)
    const RANK = { "미접속": 0, "조사 중": 1, "초안 작성 중": 2, "초안 제출": 3, "최종 작성 중": 4, "최종 제출": 5 };
    const best = {};
    recs.forEach((r) => {
      if (!best[r.sid] || (RANK[r.status] || 0) > (RANK[best[r.sid].status] || 0)) best[r.sid] = { cls: r.cls, status: r.status, dup: best[r.sid] ? best[r.sid].dup : false, leave: r.leave };
      if (r.dup) best[r.sid].dup = true;
      if (Number(r.leave) > Number(best[r.sid].leave || 0)) best[r.sid].leave = r.leave;
    });
    const byClass = {};
    Object.keys(best).forEach((k) => {
      const b = best[k];
      const c = byClass[b.cls] || (byClass[b.cls] = { total: 0, on: 0, draft: 0, done: 0, dup: 0, leave: 0 });
      c.total++;
      if ((RANK[b.status] || 0) >= 1) c.on++;
      if ((RANK[b.status] || 0) >= 3) c.draft++;
      if ((RANK[b.status] || 0) >= 5) c.done++;
      if (b.dup) c.dup++;
      if (Number(b.leave) > 0) c.leave++;
    });
    const sum = Object.keys(byClass).sort().map((k) => [k, byClass[k].total, byClass[k].on, byClass[k].draft, byClass[k].done, byClass[k].leave, byClass[k].dup]);
    let ssh = ss.getSheetByName(ov.summaryName || "반별 요약");
    let sfresh = false;
    if (!ssh) { ssh = ss.insertSheet(ov.summaryName || "반별 요약"); sfresh = true; }
    ssh.clear();
    const sumHead = ["반", hasRoster ? "명단 인원" : "접속 인원(명단 없음)", "접속", "초안 제출", "최종 제출", "이탈 있는 학생", "중복"];
    ssh.getRange(1, 1, 1, sumHead.length).setValues([sumHead]).setFontWeight("bold").setFontColor(C_HEADTX).setBackground(C_HEAD);
    if (sum.length) {
      ssh.getRange(2, 1, sum.length, sumHead.length).setValues(sum);
      ssh.getRange(2, 2, sum.length, sumHead.length - 1).setHorizontalAlignment("center");
      ssh.getRange(2, 6, sum.length, 1).setBackgrounds(sum.map((x) => [countColor(x[5])]));
    }
    ssh.setFrozenRows(1);
    if (sfresh) [90, 90, 60, 80, 80, 100, 60].forEach((w, i) => ssh.setColumnWidth(i + 1, w));
    ssh.getRange(sum.length + 3, 1).setValue("마지막 갱신 " + Utilities.formatDate(new Date(), "Asia/Seoul", "MM-dd HH:mm:ss"));
  }
}

/* ── 총괄 시트 자동 갱신 (선생님이 아무것도 하지 않아도 됩니다) ──────────────
   학생 요청이 들어온 김에 총괄을 다시 씁니다. 단, 마지막 갱신에서 OV_INTERVAL_SEC 이 지났을 때만.
   그래서 30명이 한꺼번에 저장하거나 제출해도 그 중 딱 한 명의 요청만 갱신 비용을 냅니다.
   그 요청은 몇 초 길어지지만 no-cors 로 보내는 저장이라 학생 화면은 기다리지 않습니다.

   ※ 예전에는 시간 트리거(ScriptApp.newTrigger)로 예약했는데, 웹 앱에 script.scriptapp 권한이 없어서
     매번 실패했습니다(오류 탭에 "권한이 없습니다"). 권한을 다시 승인받게 하는 대신, 권한이 필요 없는
     이 방식으로 바꿨습니다. 이 파일에서 ScriptApp 을 다시 쓰면 같은 문제가 납니다. */

/* 수업 중 실시간으로 보는 것은 선생님 현황 화면(teacher.html)입니다. 그쪽은 시트를 읽기만 합니다.
   시트의 총괄 탭은 "기록"이라 자주 다시 쓸 필요가 없습니다. 오히려 자주 쓰면
   선생님이 스프레드시트를 열어 둔 동안 계속 다시 써져서 파일이 안 열립니다(무한 로딩).
   그래서 간격을 넉넉히 둡니다. */
const OV_SAVE_SEC = 180;          // 작성 중 자동 저장으로 갱신하는 최소 간격
const OV_SUBMIT_SEC = 20;         // (예전) 제출로 갱신하던 간격. 지금은 제출에서 갱신하지 않습니다
const OV_MONITOR_SEC = 60;        // 선생님 현황 화면이 열려 있을 때 갱신 간격

// minSec 전에 이미 갱신했으면 건너뜁니다. 0을 주면 무조건 다시 씁니다.
function maybeRebuildOverview(minSec) {
  try {
    const props = PropertiesService.getScriptProperties();
    const now = Date.now();
    const gap = (minSec == null ? OV_SAVE_SEC : minSec) * 1000;
    // "확인하고 찍기"를 짧은 잠금 안에서 해서, 동시에 들어온 두 요청이 함께 다시 쓰지 않게 합니다.
    // 다시 쓰기 자체는 잠금 밖에서 합니다(그 몇 초 동안 학생 저장이 줄을 서지 않게).
    const at0 = Number(props.getProperty("ovAt") || 0);
    if (gap > 0 && at0 && (now - at0) < gap) return;              // 아직 이릅니다 (대부분은 여기서 끝, 잠금 없이)
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(2000)) return;                             // 바쁘면 이번에는 건너뜁니다 (다음 요청이 합니다)
    let mine = false;
    try {
      const at = Number(props.getProperty("ovAt") || 0);
      if (gap <= 0 || !at || (now - at) >= gap) { props.setProperty("ovAt", String(now)); mine = true; }
    } finally { lock.releaseLock(); }
    if (!mine) return;                                            // 아직 이르거나 다른 요청이 맡았습니다
    rebuildOverview();
  } catch (e) { logError("총괄 갱신", e, ""); }
}
// 총괄이 안 바뀔 때 편집기에서 한 번 실행하면 지금 즉시 다시 씁니다.
function resetOverviewSchedule() {
  try { PropertiesService.getScriptProperties().deleteProperty("ovAt"); } catch (e) {}
  maybeRebuildOverview(0);
  Logger.log("총괄을 지금 다시 썼습니다.");
}

/* ────────────────────────── 선생님 현황 화면 ──────────────────────────
   docs/teacher.html 이 몇 초마다 이 함수를 읽어 갑니다. 시트를 쓰지 않고 읽기만 하므로 자주 불러도 됩니다.

   학생 이름·학번이 보이는 화면이라 아무나 열면 안 됩니다. 열쇠는 **코드에 적지 않습니다**.
   이 파일은 공개 저장소에 올라가므로 코드에 적으면 누구나 볼 수 있습니다. 스크립트 속성에 보관합니다.
   편집기에서 newTeacherKey() 를 한 번 실행하면 열쇠를 만들고 열 주소를 실행 로그에 찍어 줍니다. */

function newTeacherKey() {
  const k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "").slice(0, 40);
  PropertiesService.getScriptProperties().setProperty("teacherKey", k);
  Logger.log("─────────────────────────────────────────────");
  Logger.log("선생님 현황 화면 주소입니다. 북마크해 두세요:");
  Logger.log(CFG.teacherPage + "?k=" + k);
  Logger.log("─────────────────────────────────────────────");
  Logger.log("이 주소를 아는 사람은 학생 현황을 볼 수 있습니다. 학생에게 알려 주지 마세요.");
  Logger.log("주소가 새 나갔다고 생각되면 newTeacherKey() 를 다시 실행하면 예전 주소는 막힙니다.");
  return k;
}
// 채점 화면도 현황 화면과 같은 교사 열쇠를 씁니다(현황 화면의 '채점' 단추가 그 열쇠로 엶. 열쇠를 따로 두지 않음, 교사 결정 2026-10-27).
function gradeKeyOk(k) {
  k = String(k || "");
  const t = teacherKey();
  return k.length >= 20 && !!t && k === t;
}
function teacherKey() { try { return PropertiesService.getScriptProperties().getProperty("teacherKey") || ""; } catch (e) { return ""; } }
function ms(d) { return (d instanceof Date && !isNaN(d)) ? d.getTime() : 0; }

/* 현황 화면은 몇 초마다 계속 물어봅니다. 그때마다 시트를 열어 읽으면 느리고 사용량도 많이 듭니다.
   그래서 읽어 온 결과를 MON_CACHE_SEC 초 동안 보관했다가 그대로 내줍니다.
   선생님이 세 분이 동시에 보고 있어도 시트를 읽는 것은 몇 초에 한 번뿐입니다. */
const MON_CACHE_SEC = 3;

function monitorData(cls, key) {
  const want = teacherKey();
  if (!want) return { error: "NO_TEACHER_KEY" };            // 아직 newTeacherKey() 를 실행하지 않음
  if (String(key || "") !== want) return { error: "BAD_KEY" };
  const all = monitorAll();
  if (all.error) return all;
  return {
    ok: true, at: all.at, cls: cls || "", classes: all.classes, fo: all.fo !== false, fmode: all.fmode || "",
    openCls: all.openCls || {}, openSid: all.openSid || {},
    students: cls ? all.students.filter((s) => s.c === cls) : all.students
  };
}

/* ── 채점용 읽기 (2026-10-27) ──
   선생님 PC의 채점 화면이 교사 열쇠로 부릅니다. 시트를 읽기만 하고 아무것도 쓰지 않습니다.
   학생마다 최종 글(Step 4)과 1·2회차 제출 시각, 최종 PDF 주소를 돌려줍니다.
   "명단" 탭에만 있고 한 번도 안 들어온 학생은 ph 가 빈 줄로 붙습니다(미응시 확인용). */
function gradeData(cls, key) {
  if (!gradeKeyOk(key)) return { error: "BAD_KEY" };
  const out = { ok: true, at: Date.now(), students: [] };
  try {
    const sh = draftSheet();
    const last = sh.getLastRow();
    const seen = {};
    if (last >= 2) {
      const rows = sh.getRange(2, 1, last - 1, COL.finalPdf).getValues();
      const stale = staleRows(rows.length, (i) => [rows[i][COL.sid - 1], rows[i][COL.name - 1], rows[i][COL.phase - 1], rows[i][COL.dup - 1], ms(rows[i][COL.at - 1])]);
      rows.forEach((r, i) => {
        const sid = String(r[COL.sid - 1] || "").trim();
        if (!sid || String(r[COL.dup - 1] || "") === "이어받음" || stale[i] !== undefined) return;
        const c = classOf(sid);
        if (cls && c !== cls) return;
        let st = {};
        try { st = JSON.parse(String(r[COL.json - 1] || "{}")) || {}; } catch (e) { st = {}; }
        seen[sid] = true;
        out.students.push({
          c: c, sid: sid, nm: String(r[COL.name - 1] || ""), ph: String(r[COL.phase - 1] || "research"),
          dup: String(r[COL.dup - 1] || "") === "Y" && !stale.n[i],
          dr: ms(r[COL.draftAt - 1]), fn: ms(r[COL.finalAt - 1]),
          final: String(st.final || ""), pdf: String(r[COL.finalPdf - 1] || "")
        });
      });
    }
    const rs = logBook().getSheetByName((CFG.overview || {}).rosterName || "명단");
    if (rs && rs.getLastRow() >= 2) {
      rs.getRange(2, 1, rs.getLastRow() - 1, 2).getValues().forEach((r) => {
        const id = String(r[0] || "").trim();
        if (!/^\d{3,}$/.test(id) || seen[id]) return;
        const c = classOf(id);
        if (cls && c !== cls) return;
        out.students.push({ c: c, sid: id, nm: String(r[1] || "").trim(), ph: "", dup: false, dr: 0, fn: 0, final: "", pdf: "" });
      });
    }
    const g = gradeRows();
    out.students.forEach((x) => { x.g = g[x.sid] ? g[x.sid].v : null; });
    out.students.sort((x, y) => Number(x.sid) - Number(y.sid));
  } catch (e) {
    logError("채점용 읽기", e, "");
    return { error: "READ_FAIL" };
  }
  try { out.forms = nformList(); } catch (e) { out.forms = {}; logError("업로드 서식 목록", e, ""); }
  return out;
}

/* ── 나이스 업로드 서식 글 (2026-12-08, 교장실 #3801·#3807) ──
   선생님 PC 의 tools/nform_upload.py 가 반마다 학번별 글({학번: 글})을 올려 두면(action=nformPut, 교사 열쇠)
   채점 화면의 그 반 탭이 그 반 명단(반/번호·성명)과 합쳐 나이스 과목세특 업로드 서식(.xlsx)을 만듭니다(action=nform 으로 글을 받음).
   '업로드 서식' 탭에 반마다 한 줄. 이름·학생개인번호는 받지도 적지도 않습니다(명단은 이미 있는 자료로). */
const NFORM_HEAD = ["반", "글(JSON 학번→글)", "올린 시각"];
const NFORM_MAX = 48000;   // 칸 하나 50,000자 한도 안
const NFORM_TEXT_MAX = 2000;
function nformSheet(create) {
  const ss = logBook();
  let sh = ss.getSheetByName("업로드 서식");
  if (!sh && create) {
    sh = ss.insertSheet("업로드 서식");
    sh.getRange(1, 1, 1, NFORM_HEAD.length).setValues([NFORM_HEAD]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}
function nformRows(sh) {
  const out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, NFORM_HEAD.length).getValues().forEach((r, i) => {
    const c = String(r[0] || "").trim();
    let items = {};
    try { items = JSON.parse(String(r[1] || "{}")) || {}; } catch (e) { items = {}; }
    if (c) out[c] = { row: i + 2, items: (items && typeof items === "object" && !Array.isArray(items)) ? items : {}, at: ms(r[2]) };
  });
  return out;
}
function nformList() {   // 채점 읽기에 붙임: 글이 올라온 반과 글 수·시각만 (글은 nform 으로 따로)
  const rows = nformRows(nformSheet(false)), out = {};
  Object.keys(rows).forEach((c) => { const n = Object.keys(rows[c].items).length; if (n) out[c] = { n: n, at: rows[c].at }; });
  return out;
}
function nformGet(p) {
  if (!gradeKeyOk(p.k)) return { error: "BAD_KEY" };
  const r = nformRows(nformSheet(false))[String(p.cls || "").trim()];   // 이름표 c 는 구글이 400 으로 막음 → cls
  if (!r || !Object.keys(r.items).length) return { error: "NONE" };
  return { ok: true, items: r.items, at: r.at };
}
function nformPut(p) {
  if (!gradeKeyOk(p.k)) return { error: "BAD_KEY" };
  const c = String(p.cls || "").trim();
  if (!/^\d학년 \d{1,2}반$/.test(c)) return { error: "BAD_CLASS" };
  if (String(p.items || "").length > NFORM_MAX) return { error: "TOO_BIG" };
  let items;
  try { items = JSON.parse(String(p.items || "")); } catch (e) { return { error: "BAD_ITEMS" }; }
  if (!items || typeof items !== "object" || Array.isArray(items)) return { error: "BAD_ITEMS" };
  const clean = {};
  for (const sid of Object.keys(items)) {
    if (!/^\d{5}$/.test(sid) || classOf(sid) !== c) return { error: "BAD_SID" };   // 다른 반 학번이 섞이면 통째로 거절
    const t = String(items[sid] == null ? "" : items[sid]).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "").trim();
    if (t.length > NFORM_TEXT_MAX) return { error: "TOO_LONG" };
    if (t) clean[sid] = t;
  }
  if (!Object.keys(clean).length) return { error: "EMPTY" };
  const json = JSON.stringify(clean);
  if (json.length > NFORM_MAX) return { error: "TOO_BIG" };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { error: "BUSY" };
  try {
    const sh = nformSheet(true), rows = nformRows(sh);
    const vals = [[c, json, new Date()]];
    if (rows[c]) sh.getRange(rows[c].row, 1, 1, NFORM_HEAD.length).setValues(vals);
    else sh.appendRow(vals[0]);
    SpreadsheetApp.flush();
    return { ok: true, c: c, n: Object.keys(clean).length };
  } finally { lock.releaseLock(); }
}
/* "채점" 탭: 학번 한 줄씩. 채점 페이지(docs/grade.html)가 쓰는 칸과 선생님 PC의 Claude 가 쓰는 칸이 따로입니다.
   점수 자체는 적지 않습니다(페이지가 규칙으로 계산). 적는 것은 사람이 정한 값과 AI 표시뿐입니다. */
const GRADE_HEAD = ["학번", "이름", "오류 수", "점수 고침(JSON)", "메모", "AI 표시(JSON)", "AI 표시 시각", "고친 시각", "가감(JSON)", "오류로 센 표시(JSON)"];
function gradeSheet() {
  const ss = logBook();
  let sh = ss.getSheetByName("채점");
  if (!sh) {
    sh = ss.insertSheet("채점");
    sh.getRange(1, 1, 1, GRADE_HEAD.length).setValues([GRADE_HEAD]).setFontWeight("bold");
    sh.getRange("A:A").setNumberFormat("@");
    sh.setFrozenRows(1);
  }
  return sh;
}
// { 학번: { row, v: { e, ov, memo, marks, mAt, at } } }
function gradeRows() {
  const sh = gradeSheet(), out = {};
  const last = sh.getLastRow();
  if (last < 2) return out;
  sh.getRange(2, 1, last - 1, GRADE_HEAD.length).getValues().forEach((r, i) => {
    const sid = String(r[0] || "").trim();
    if (!sid) return;
    const js = (v, d) => { try { return v ? JSON.parse(String(v)) : d; } catch (e) { return d; } };
    out[sid] = { row: i + 2, v: { e: r[2] === "" ? null : Number(r[2]), ov: js(r[3], {}), memo: String(r[4] || ""), marks: js(r[5], null), mAt: ms(r[6]), at: ms(r[7]), adj: js(r[8], []), ok: js(r[9], []) } };
  });
  return out;
}
function gradeRowFor(sh, rows, sid, name) {
  if (rows[sid]) return rows[sid].row;
  sh.appendRow([sid, safeCell(name || ""), "", "", "", "", "", "", "", ""]);
  return sh.getLastRow();
}
function gradeSave(p) {
  if (!gradeKeyOk(p.k)) return { error: "BAD_KEY" };
  const sid = String(p.sid || "").trim();
  if (!/^\d{3,}$/.test(sid)) return { error: "BAD_SID" };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { error: "BUSY" };
  try {
    const sh = gradeSheet(), rows = gradeRows();
    const row = gradeRowFor(sh, rows, sid, p.name);
    if (p.e !== undefined) {
      const e = String(p.e).trim();
      sh.getRange(row, 3).setValue(e === "" ? "" : Math.max(0, Math.min(99, Math.round(Number(e) || 0))));
    }
    if (p.ov !== undefined) {
      let ov = {};
      try { ov = JSON.parse(String(p.ov || "{}")) || {}; } catch (e) { ov = {}; }
      const top = { prep: 24, length: 12, grammar: 12, expr: 12 }, clean = {};
      Object.keys(top).forEach((k) => { if (ov[k] !== undefined && ov[k] !== "" && ov[k] !== null) clean[k] = Math.max(0, Math.min(top[k], Math.round(Number(ov[k]) || 0))); });
      sh.getRange(row, 4).setValue(Object.keys(clean).length ? JSON.stringify(clean) : "");
    }
    if (p.memo !== undefined) sh.getRange(row, 5).setValue(safeCell(String(p.memo || "").slice(0, 500)));
    if (p.adj !== undefined) {   // 선생님 가감: [{r: 사유, p: 점수}] 사유가 있는 줄만, 10줄까지
      let adj = [];
      try { adj = JSON.parse(String(p.adj || "[]")) || []; } catch (e) { adj = []; }
      const clean = (Array.isArray(adj) ? adj : []).map((a) => ({ r: String((a && a.r) || "").trim().slice(0, 100), p: Math.max(-60, Math.min(60, Math.round(Number(a && a.p) || 0))) }))
        .filter((a) => a.r && a.p).slice(0, 10);
      sh.getRange(row, 9).setValue(clean.length ? JSON.stringify(clean) : "");
    }
    if (p.ok !== undefined) {   // 선생님이 '오류로 셈'으로 고른 AI 표시: ["시작-끝", …]
      let ok = [];
      try { ok = JSON.parse(String(p.ok || "[]")) || []; } catch (e) { ok = []; }
      const clean = (Array.isArray(ok) ? ok : []).map((x) => String(x)).filter((x) => /^\d{1,5}-\d{1,5}$/.test(x)).slice(0, 60);
      sh.getRange(row, 10).setValue(clean.length ? JSON.stringify(clean) : "");
    }
    sh.getRange(row, 8).setValue(new Date());
    SpreadsheetApp.flush();
    return { ok: true, g: gradeRows()[sid].v };
  } finally { lock.releaseLock(); }
}
function gradeMarks(p) {
  const want = teacherKey();
  if (!want || String(p.k || "") !== want) return { error: "BAD_KEY" };
  let items;
  try { items = JSON.parse(String(p.items || "[]")); } catch (e) { return { error: "BAD_ITEMS" }; }
  if (!Array.isArray(items) || items.length > 80) return { error: "BAD_ITEMS" };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { error: "BUSY" };
  try {
    const sh = gradeSheet();
    let rows = gradeRows(), n = 0;
    items.forEach((it) => {
      const sid = String((it && it.sid) || "").trim();
      if (!/^\d{3,}$/.test(sid) || !Array.isArray(it.marks)) return;
      const marks = it.marks.slice(0, 60).map((m) => ({ s: Number(m.s) || 0, e: Number(m.e) || 0, k: String(m.k || "").slice(0, 6),
        q: String(m.q || "").slice(0, 120), f: String(m.f || "").slice(0, 120), w: String(m.w || "").slice(0, 120) }));
      const row = gradeRowFor(sh, rows, sid, it.name);
      if (!rows[sid]) rows[sid] = { row: row, v: {} };
      sh.getRange(row, 6, 1, 2).setValues([[JSON.stringify(marks), new Date(Number(it.at) || Date.now())]]);
      n++;
    });
    SpreadsheetApp.flush();
    return { ok: true, n: n };
  } finally { lock.releaseLock(); }
}
function jsonText(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// 현황 화면이 1분마다 따로 부르는 일: 총괄 탭 다시 쓰기 + 빠진 PDF 2개까지 채우기.
// 예전에는 3초마다 읽는 요청 안에서 했기 때문에, 그 요청이 10~30초 걸려 현황 화면이 1분마다 멈췄습니다(2026-10-21 부하 시험 최대 33초).
function overviewTick(key) {
  const want = teacherKey();
  if (!want || String(key || "") !== want) return { error: "BAD_KEY" };
  maybeRebuildOverview(OV_MONITOR_SEC);
  try {
    const props = PropertiesService.getScriptProperties();
    const at = Number(props.getProperty("pdfSweepAt") || 0);
    if (Date.now() - at > 60000) { props.setProperty("pdfSweepAt", String(Date.now())); fillMissingPdfs(2, 180); }
  } catch (e) { logError("빠진 PDF 채우기", e, ""); }
  return { ok: true };
}
/* ── 현황 화면에서 학생 조작 ──
   선생님이 현황 화면에서 카드를 오른쪽 클릭해 고른 조작을 학번별로 잠깐(6시간) 맡겨 두면,
   학생 화면이 20초마다 가져가 적용합니다. 가져가기는 캐시만 읽어 가볍습니다(시트·잠금 없음).
   조작 종류: add5(5분 더), unlock(잠금 풀고 5분), todraft(초안 단계로), submit(지금 제출), reopen(제출 취소), msg(메시지).
   학생 화면은 적용한 조작 번호를 기억해 같은 조작을 두 번 하지 않고, 자동집계 '교사조작'에 남깁니다. */
const TCMDS = { add5: 1, unlock: 1, todraft: 1, submit: 1, reopen: 1, msg: 1, openfinal: 1, closefinal: 1 };
function teacherCommand(p) {
  const want = teacherKey();
  if (!want || String(p.k || "") !== want) return { error: "BAD_KEY" };
  const cmd = String(p.cmd || "");
  if (!TCMDS[cmd]) return { error: "BAD_CMD" };
  const arg = cmd === "msg" ? String(p.arg || "").trim().slice(0, 300) : "";
  if (cmd === "msg" && !arg) return { error: "NO_TEXT" };
  if (cmd === "openfinal" || cmd === "closefinal") {   // 2회차 열기·닫기: 반 또는 학생 단위로 서버에 기록 + 기다리는 학생 화면에 알림
    if (!p.cls && !/^\d{3,}$/.test(String(p.sid || ""))) return { error: "NO_TARGET" };
    const until = setFinalOpen(p.cls ? "c:" + p.cls : "s:" + p.sid, cmd === "openfinal");
    try { CacheService.getScriptCache().remove("mon_all"); } catch (e) {}
    logError("현황판 조작 기록", new Error(cmd + " · " + (p.cls || p.sid)), until ? "열림 " + Utilities.formatDate(new Date(until), "Asia/Seoul", "HH:mm") + "까지" : "닫힘");
    if (cmd === "closefinal") return { ok: true, n: 0, until: 0 };
  }
  let sids = [];
  if (p.cls) {   // 반 전체: 지금 들어와 있는 학생만 (조작에 맞는 단계인지는 학생 화면이 다시 확인)
    const all = monitorAll();
    if (all.error) return all;
    sids = all.students.filter((s) => s.c === String(p.cls) && s.ph && s.ph !== "done").map((s) => s.sid);
    if (cmd === "openfinal" && !sids.length) return { ok: true, n: 0 };   // 아직 아무도 안 들어왔어도 반은 열림
  } else if (/^\d{3,}$/.test(String(p.sid || ""))) {
    sids = [String(p.sid)];
  }
  if (!sids.length) return { error: "NO_TARGET" };
  const cache = CacheService.getScriptCache();
  const item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cmd: cmd, arg: arg, t: Date.now() };
  const uniq = sids.filter((x, i) => sids.indexOf(x) === i);
  const got = cache.getAll(uniq.map((x) => "cmd:" + x));
  const put = {};
  uniq.forEach((x) => {
    let list = [];
    try { list = JSON.parse(got["cmd:" + x] || "[]"); } catch (e) {}
    list.push(item);
    put["cmd:" + x] = JSON.stringify(list.slice(-20));
  });
  cache.putAll(put, 21600);
  if (cmd !== "openfinal") logError("현황판 조작 기록", new Error(cmd + (p.cls ? " · " + p.cls + " " + uniq.length + "명" : " · " + uniq[0])), arg ? "메시지 " + arg.length + "자" : "");
  return { ok: true, n: uniq.length };
}
function studentCommands(sid) {
  if (!/^\d{3,}$/.test(String(sid || ""))) return { cmds: [] };
  let list = [];
  try { list = JSON.parse(CacheService.getScriptCache().get("cmd:" + sid) || "[]"); } catch (e) {}
  return { cmds: list };
}
function monitorAll() {
  const cache = (function () { try { return CacheService.getScriptCache(); } catch (e) { return null; } })();
  if (cache) {
    try { const hit = cache.get("mon_all"); if (hit) return JSON.parse(hit); } catch (e) {}
  }
  const data = readMonitorRows();
  if (cache && !data.error) {
    // 자료가 아주 커지면(학생이 매우 많으면) 보관에 실패할 수 있습니다. 그때는 그냥 매번 읽습니다.
    try { cache.put("mon_all", JSON.stringify(data), MON_CACHE_SEC); } catch (e) {}
  }
  return data;
}

function readMonitorRows() {
  const out = { ok: true, at: Date.now(), classes: [], students: [] };
  try {
    const sh = draftSheet();
    const last = sh.getLastRow();
    const seenCls = {};
    const seenSid = {};
    const rmiss = (function () { try { return PropertiesService.getScriptProperties().getProperties(); } catch (e) { return {}; } })();
    if (last >= 2) {
      const n = last - 1;
      const a = sh.getRange(2, 1, n, 8).getValues();          // 학번 … 자동집계
      const b = sh.getRange(2, COL.dup, n, 3).getValues();    // 중복, 초안제출시각, 최종제출시각
      const stale = staleRows(n, (i) => [a[i][COL.sid - 1], a[i][COL.name - 1], a[i][COL.phase - 1], b[i][0], ms(a[i][COL.at - 1])]);
      for (let i = 0; i < n; i++) {
        const sid = String(a[i][COL.sid - 1] || "").trim();
        if (!sid) continue;
        if (String(b[i][0] || "") === "이어받음") continue;          // 원래 줄에 이어 붙인 빈 줄은 보이지 않게
        if (stale[i] !== undefined) continue;                     // 다른 기기에서 로그인만 하고 멈춘 줄
        const c = classOf(sid);
        if (!seenCls[c]) { seenCls[c] = true; out.classes.push(c); }
        seenSid[sid] = true;
        const meta = String(a[i][COL.meta - 1] || "");
        const dup = String(b[i][0] || "") === "Y";
        const rm = rmiss["rmiss:" + String(a[i][COL.key - 1] || "")];
        const st = {
          rm: rm || "",
          c: c, sid: sid, nm: String(a[i][COL.name - 1] || ""), ph: String(a[i][COL.phase - 1] || "research"),
          lv: Number(num(meta, /화면이탈 (\d+)/) || 0), hg: Number(num(meta, /한글입력 (\d+)/) || 0),
          bs: Number(num(meta, /대량입력 (\d+)/) || 0), dc: Number(num(meta, /사전 (\d+)/) || 0),
          sn: Number(a[i][COL.count - 1] || 0),
          at: ms(a[i][COL.at - 1]), dr: ms(b[i][1]), fn: ms(b[i][2]),
          dup: dup && !stale.n[i], od: stale.n[i] || 0
        };
        if (dup && !stale.n[i]) {
          // 같은 학번·같은 이름의 원래 줄이 있으면 "기존 기록 잇기"를 할 수 있습니다 (열쇠 앞 6자로 이 줄을 가리킴)
          const nk = nameKey(a[i][COL.name - 1]);
          let orig = null;
          for (let j = 0; j < n; j++) {
            if (j === i || String(a[j][COL.sid - 1] || "").trim() !== sid || String(b[j][0] || "") === "이어받음") continue;
            const ph = String(a[j][COL.phase - 1] || "research");
            if (nameKey(a[j][COL.name - 1]) === nk && (orig === null || (PHASE_ORDER[ph] || 0) > (PHASE_ORDER[orig] || 0))) orig = ph;
          }
          // 이 줄이 원래 줄보다 앞서 있으면(여기서 글을 냄) 잇기를 내놓지 않습니다
          if (orig !== null && (PHASE_ORDER[st.ph] || 0) <= (PHASE_ORDER[orig] || 0)) { st.kp = String(a[i][COL.key - 1] || "").slice(0, 6); st.op = orig; }
        }
        out.students.push(st);
      }
    }
    out.fo = isFinalOpen();          // closeFinal 로 닫혀 있으면 현황 화면 위에 크게 알립니다
    out.fmode = finalMode();
    const om = openMap(), nowm = Date.now();
    out.openCls = {}; out.openSid = {};
    Object.keys(om).forEach((k) => { if (om[k] > nowm) (k.indexOf("c:") === 0 ? out.openCls : out.openSid)[k.slice(2)] = om[k]; });
    // "명단" 탭이 있으면 아직 한 번도 안 들어온 학생도 보여 줍니다 (누가 안 들어왔는지가 제일 급하므로)
    const ss = logBook();
    const rs = ss.getSheetByName((CFG.overview || {}).rosterName || "명단");
    if (rs && rs.getLastRow() >= 2) {
      rs.getRange(2, 1, rs.getLastRow() - 1, 2).getValues().forEach((r) => {
        const id = String(r[0] || "").trim();
        if (!/^\d{3,}$/.test(id)) return;
        const c = classOf(id);
        if (!seenCls[c]) { seenCls[c] = true; out.classes.push(c); }
        if (seenSid[id]) return;
        out.students.push({ c: c, sid: id, nm: String(r[1] || "").trim(), ph: "", lv: 0, hg: 0, bs: 0, dc: 0, sn: 0, at: 0, dr: 0, fn: 0, dup: false });
      });
    }
    out.classes.sort();
    out.students.sort((x, y) => Number(x.sid) - Number(y.sid));
  } catch (e) {
    logError("현황 화면 읽기", e, "");
    return { error: "READ_FAIL" };
  }
  return out;
}

/* ────────────────────────── 오류 기록 · PDF 다시 만들기 ────────────────────────── */

/* 편집기에서 diagnose() 를 실행하면 지금 상태를 한 번에 찍어 줍니다.
   실행 로그에 나온 글자를 그대로 복사해서 주시면 무엇이 잘못됐는지 바로 알 수 있습니다.
   학생 이름과 학생이 쓴 글은 찍지 않습니다. */
function diagnose() {
  const out = ["── 진단 " + Utilities.formatDate(new Date(), "Asia/Seoul", "MM-dd HH:mm:ss") + " ──"];
  try {
    const ss = logBook();
    out.push("파일: " + ss.getName());
    out.push("주소: " + ss.getUrl());
    out.push("탭 (이름 : 쓴 범위 / 만들어진 크기):");
    let cells = 0;
    ss.getSheets().forEach((s) => {
      const c = s.getMaxRows() * s.getMaxColumns();
      cells += c;
      out.push("   " + s.getName() + " : " + s.getLastRow() + "행 " + s.getLastColumn() + "열 / " + s.getMaxRows() + "×" + s.getMaxColumns());
    });
    out.push("탭 " + ss.getSheets().length + "개, 만들어진 칸 합계 약 " + cells + "개 (500만을 넘으면 파일이 느려집니다)");
    const sh = draftSheet();
    out.push("학생 줄 수: " + Math.max(0, sh.getLastRow() - 1));
    const ovAt = Number(PropertiesService.getScriptProperties().getProperty("ovAt") || 0);
    out.push("총괄 마지막 갱신: " + (ovAt ? Utilities.formatDate(new Date(ovAt), "Asia/Seoul", "MM-dd HH:mm:ss") : "(없음)"));
    out.push("선생님 화면 열쇠: " + (teacherKey() ? "설정됨" : "없음 → newTeacherKey() 실행 필요"));
    out.push("2회차: " + ({ all: "모두 열림", none: "모두 닫힘" }[finalMode()] || "반별") + " · 열린 곳 " + JSON.stringify(openMap()));
    const es = ss.getSheetByName("오류");
    if (es && es.getLastRow() >= 2) {
      const n = Math.min(8, es.getLastRow() - 1);
      out.push("최근 오류 " + n + "건 (전체 " + (es.getLastRow() - 1) + "건):");
      es.getRange(es.getLastRow() - n + 1, 1, n, 3).getValues().forEach((r) => {
        const t = (r[0] instanceof Date) ? Utilities.formatDate(r[0], "Asia/Seoul", "MM-dd HH:mm") : String(r[0]);
        out.push("   " + t + " | " + r[1] + " | " + String(r[2]).slice(0, 150));
      });
    } else out.push("오류 탭: 비어 있음 (좋습니다)");
  } catch (e) {
    out.push("진단 중 오류: " + (e && e.message || e));
  }
  const text = out.join("\n");
  Logger.log(text);
  return text;
}

function logError(where, err, extra) {
  try {
    const ss = logBook();
    let sh = ss.getSheetByName("오류");
    if (!sh) { sh = ss.insertSheet("오류"); sh.appendRow(["시각", "위치", "오류", "상세"]); sh.setFrozenRows(1); }
    sh.appendRow([new Date(), where, String(err && err.message || err), (String(err && err.stack || "").slice(0, 1500) + " | " + String(extra || "").slice(0, 300))]);
  } catch (e) {}
}

// 학생 한 명의 초안 PDF(또는 최종 PDF)를 시트에 저장된 내용으로 다시 만듭니다. 편집기에서 학번을 넣어 실행하세요.
// 예) regeneratePdf("10315", "draft")  /  regeneratePdf("10315", "final")
// 같은 학번 줄이 여러 개(중복)면 세 번째 값으로 [기기열쇠] 앞부분을 넣어 어느 줄인지 지정하세요.
//   예) regeneratePdf("10315", "final", "a1b2c3")
function regeneratePdf(sid, kind, keyPrefix) {
  kind = kind || "draft";
  const sh = draftSheet();
  const rows = allRows(sh);
  const hits = [];
  for (let i = 0; i < rows.length; i++) if (String(rows[i][COL.sid - 1]) === String(sid) && !isMerged(rows[i])) hits.push(i);
  if (!hits.length) throw new Error("학번 " + sid + " 줄이 없습니다.");
  let idx;
  if (keyPrefix) {
    const pick2 = hits.filter((i) => String(rows[i][COL.key - 1] || "").indexOf(String(keyPrefix)) === 0);
    if (!pick2.length) throw new Error("학번 " + sid + " 에서 열쇠가 \"" + keyPrefix + "\" 로 시작하는 줄이 없습니다.");
    idx = pick2[0];
  } else if (hits.length > 1) {
    throw new Error("학번 " + sid + " 줄이 " + hits.length + "개입니다(중복). 세 번째 값으로 열쇠 앞부분을 넣어 지정하세요: " +
      hits.map((i) => String(rows[i][COL.key - 1] || "(빈 열쇠)").slice(0, 6)).join(", "));
  } else idx = hits[0];

  const r = rows[idx];
  // 깨진 데이터를 조용히 넘기면 빈 PDF를 만들어 멀쩡한 링크를 덮어씁니다. 그래서 여기서 멈춥니다.
  let st = {};
  const raw = String(r[COL.json - 1] || "");
  if (raw) {
    try { st = JSON.parse(raw); }
    catch (e) { throw new Error("데이터(JSON) 칸을 읽을 수 없습니다 (길이 " + raw.length + "). 최종본이 여기에만 있으므로 PDF를 만들지 않았습니다. 오류: " + e.message); }
  }
  const finalText = String(st.final || "");
  if (kind === "final" && !finalText.trim()) throw new Error("저장된 최종본이 비어 있습니다. 기존 PDF 링크를 지우지 않으려고 만들지 않았습니다.");

  const bank = parseBank(PropertiesService.getScriptProperties().getProperty("bank") || "[]");
  const d = { sid: String(r[COL.sid - 1]), name: String(r[COL.name - 1] || ""), key: String(r[COL.key - 1] || ""), title: st.title || "영어 쓰기 수행평가", subtitle: st.subtitle || "",
    brainstorm: String(r[COL.brain - 1] || ""), draft: String(r[COL.draft - 1] || ""), final: finalText, meta: String(r[COL.meta - 1] || ""), bank: bank,
    dup: String(r[COL.dup - 1] || "") === "Y" };
  const files = savePdf(d, kind);   // 오류가 나면 편집기에 그대로 표시됩니다
  const url = files[0].getUrl();
  sh.getRange(idx + 2, kind === "final" ? COL.finalPdf : COL.pdf).setValue(url);
  Logger.log("만들어졌습니다: " + url);
  return url;
}

/* ────────────────────────── 메일 보내기 ────────────────────────── */

function sendMail(d, files) {
  const subject = CFG.subjectPrefix + " " + d.sid + " " + d.name;
  const bodyText =
    "학번: " + d.sid + "\n이름: " + d.name + "\n" +
    "제출: " + Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm") + "\n\n" +
    "[자동 집계]\n" + (d.meta || "-") + "\n\n" +
    "[최종본]\n" + (d.final || "(비어 있음)") + "\n";
  const opts = { to: CFG.notifyEmail, subject: subject, body: bodyText };
  if (CFG.attachToEmail) opts.attachments = files.map(function (f) { return f.getAs(f.getMimeType()); });
  MailApp.sendEmail(opts);
}

/* ────────────────────────── 도우미 ────────────────────────── */

function cut(s, n) { s = String(s); return s.length > n ? s.slice(0, n) + " …(생략)" : s; }
function textOut(msg) { return ContentService.createTextOutput(msg).setMimeType(ContentService.MimeType.TEXT); }

/* ────────────────────────── 테스트 ──────────────────────────
   함수 목록에서 testSubmit 을 고르고 "실행"을 누르면 샘플이 하나 처리됩니다. */

function testDraft() {
  const reg = loadOrRegister("10315", "김하늘", "");
  const bank = JSON.stringify([{ label: "rely on", source: "\\brel(?:y|ies|ied|ying)\\s+on\\b", flags: "i" }, { label: "a place where", source: "\\bplace\\s+where\\b", flags: "i" }]);
  doPost({ parameter: { token: CFG.token, phase: "draft", sid: "10315", name: "김하늘", key: reg.key,
    title: "Good for All of Us: A Place for Everyone", subtitle: "1학년 2학기 영어 쓰기 수행평가", bank: bank,
    brainstorm: "[Step 1]\nOpening: 1-4\n\n[Step 2]\n1. Place 학교 도서관\n2. Problem 입구에 계단이 있다",
    draft: "Part 1. Opening\n(1) Our school library is a place where many students study.\n(2) Many students rely on it.\n(3) \n\nPart 2. Suggestions & Expected Effects\n(4) First, we should build a ramp.",
    meta: "초안 문장 3 (표현 2) | 화면이탈 0회 | 한글입력 0회 | 한글선택 0회 | 대량입력 0회 | 사전 1회 [경사로→ramp]",
    data: JSON.stringify({ sid: "10315", name: "김하늘", phase: "draftDone", savedAt: Date.now(), draft: [["Our school library is a place where many students study.", "Many students rely on it.", ""], ["First, we should build a ramp.", "", "", ""], ["", ""]], final: "" }) } });
  Logger.log(JSON.stringify(loadOrRegister("10315", "김하늘", reg.key)).slice(0, 200));
}

function testSubmit() {
  const reg = loadOrRegister("10315", "김하늘", "");
  const bank = JSON.stringify([{ label: "rely on", source: "\\brel(?:y|ies|ied|ying)\\s+on\\b", flags: "i" }, { label: "make it easier for A to B", source: "\\bmake\\s+it\\s+easier\\b", flags: "i" }, { label: "regardless of", source: "\\bregardless\\s+of\\b", flags: "i" }]);
  doPost({ parameter: {
    token: CFG.token, phase: "final", key: reg.key,
    sid: "10315", name: "김하늘",
    title: "Good for All of Us: A Place for Everyone",
    subtitle: "1학년 2학기 영어 쓰기 수행평가", bank: bank,
    brainstorm: "[Step 1]\nOpening: 1-4\n\n[Step 2]\n1. Place 학교 도서관\n2. Problem 입구에 계단이 있다",
    draft: "Part 1. Opening\n(1) Our school library is a place where many students study.\n(2) Many students rely on it.",
    final: "Our school library is a place where many students study. Many students rely on it. However, the entrance has three steps. First, we should build a ramp. This will make it easier for everyone to enter. They will benefit everyone, regardless of age.",
    meta: "최종 문장 6 | 표현 3/9 (rely on, make it easier for A to B, regardless of) | 초안 문장 2 (표현 1) | 화면이탈 1회 [14:02 탭/앱 전환(초안)] | 한글입력 0회 | 한글선택 0회 | 대량입력 0회 | 사전 2회 [경사로→ramp, 표지판→sign] | 환경 홈화면앱 | 소요 조사 12분 / 초안 18분 / 최종 15분"
  }});
}
