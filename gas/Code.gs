// 엘뮤 2027 겨울 작곡 캠프 준비 사이트 · 구글 시트 연결 코드
// 이 코드를 붙여넣고 '웹 앱'으로 배포하면, 사이트에서 쓴 의견과 체크가 이 시트에 저장돼요.
// 처음 실행될 때 '결정', '프로그램', '의견' 탭을 알아서 만들어요.
// 시간표 만들기 페이지가 쓰는 '설정', '시간표' 탭과 사이트 캘린더의 '캘린더' 탭도 필요할 때 만들어요. 학생 이름이 든 시간표는 이름으로 찾을 때만 한 명씩 돌려줘요.

const TZ = 'Asia/Seoul';
const TABS = {
  '결정': ['항목', '설명', '상태', '담당', '메모'],
  '프로그램': ['프로그램', '종류', '1월', '2월', '횟수·시간', '담당', '상태', '동의한 선생님', '출처', '메모'],
  '의견': ['날짜', '이름', '항목', '의견'],
};
const SEED = { '결정': [["캠프 기간 1월 4주 + 2월 4주", "1.4–1.29, 2.1–2.26 · 설 연휴 2.8–2.9 휴강 · 수업일 38일", "확정", "", ""], ["달력 디자인은 ‘깔끔 7 · 주차별 표’", "흰 바탕 주차별 표, 일정 종류는 세 가지 차분한 색", "확정", "", ""], ["캘린더는 학생·학부모·선생님 3종", "대상마다 파랑·초록·보라 · A4 가로 인쇄용과 카톡용 세로", "확정", "", ""], ["캠프 북 3권 · A4 인쇄·제본", "학생용은 캠프 안내 · 달력 · 하루 기록 · 과목별 복습 문제. 지금은 견본 21쪽까지", "확정", "", ""], ["작업 원칙", "확실하지 않은 정보는 빈칸으로 두고, 결과물은 늘 디자인해서 공유", "확정", "", ""], ["2027 프로그램 구성", "정기반과 특강을 무엇으로 몇 번 넣을지 · ‘프로그램’ 탭에서 정해요", "논의 중", "", ""], ["날짜별 일정 내용", "원장님이 정리하면 캘린더 3종과 캠프 북에 나눠 채워요", "논의 중", "", ""], ["시간 · 장소 · 수강료 · 규칙", "캘린더와 캠프 북에 빈칸으로 남아 있어요", "논의 중", "", ""], ["학년 표기 방식", "‘예비 고3’처럼 새 학년으로 쓸지", "논의 중", "", ""], ["2026년 2월에 8명이 빠진 이유", "1월 27명 → 2월 19명. 이유를 알면 2월 프로그램에 반영할 수 있어요", "논의 중", "", ""], ["캠프 북 나머지 쪽과 청음 음원", "견본 확정 뒤 2주차 이후 복습 문제와 청음 음원 만들기", "논의 중", "", ""]], '프로그램': [["그룹 청음 · 매일", "매일 기본", "O", "O", "매일 · 그룹당 1시간", "", "후보", "", "네 번 모두", "수준별 3~4그룹 (중급 · 고급 · 서울대반)"], ["피아노 연습 · 매일", "매일 기본", "O", "O", "매일 · 하루 5타임 (2026 기준)", "", "후보", "", "네 번 모두", ""], ["서울대반 청음", "매일 기본", "O", "O", "매일 1시간", "", "후보", "", "세 번 · 2025년 2월부터", ""], ["저녁 화성 정기반", "화성·작곡", "O", "O", "주 2회 · 월·금 6:00–8:00", "임창민", "후보", "", "2026년", "2026년 1월 코랄, 2월 코랄화성·낭만화성"], ["입시화성 특강", "화성·작곡", "", "O", "2회 · 2:00–4:00", "박건욱", "후보", "", "2025년 2월", ""], ["작곡 특강", "화성·작곡", "", "O", "2회 · 2:00–4:00", "김종훈", "후보", "", "2025년 2월", ""], ["대위 · 음형 특강", "화성·작곡", "O", "", "주 2회 (화 음형 · 목 대위)", "김형준 · 김종훈", "후보", "", "2025년 1월", ""], ["사보 특강", "이론·분석·사보", "O", "O", "달마다 1회", "", "후보", "", "2026년", ""], ["음악 분석", "이론·분석·사보", "", "O", "주 1회 · 목 10:30–12:30 (2그룹)", "", "후보", "", "2026년 2월", ""], ["음악 이론 특강", "이론·분석·사보", "O", "", "1회", "강가영", "후보", "", "2026년 1월", ""], ["시벨리우스 특강", "이론·분석·사보", "", "O", "1회", "", "후보", "", "2026년 2월", ""], ["악기론 특강", "교양", "O", "O", "달마다 1회 · 2:30–4:00", "", "후보", "", "세 번", "바이올린 · 오보에 · 비올라"], ["음악사 특강", "교양", "O", "", "1월 1회", "", "후보", "", "두 번", "진윤수(2025), 전민재(2026)"], ["장르특강 (영화음악)", "교양", "", "O", "1회", "", "후보", "", "2025년 2월", ""], ["피아노 전곡연주 발표회", "발표·입시", "O", "", "마지막 날", "", "후보", "", "2025년 1월", ""], ["피아노 마스터클래스", "발표·입시", "", "O", "1회", "", "후보", "", "2025년 2월", ""], ["입시설명회 · 멘토링", "발표·입시", "", "O", "마지막 날", "", "후보", "", "2025년 2월", ""], ["개인 과제 카톡방 제출", "평가·관리", "O", "O", "매일 · 화·금", "", "후보", "", "2026년", "음형 사보 · 코랄 · 샬랑 · 낭만화성 · 기초 이론"], ["첫날 진단 테스트", "평가·관리", "O", "", "첫날 1회", "", "후보", "", "새 제안 · 정리 문서", "캠프 전후 실력 비교용"], ["마지막 주 모의 실기", "평가·관리", "", "O", "마지막 주 1회", "", "후보", "", "새 제안 · 정리 문서", "외부 강사 평가"], ["주간 학부모 리포트", "평가·관리", "O", "O", "주 1회", "", "후보", "", "새 제안 · 정리 문서", "캠프 북 학부모용 9쪽 양식"]] };

function doGet(e) {
  const p = (e && e.parameter) || {};
  let res;
  try {
    ensure_();
    const a = p.action || 'read';
    if (a === 'config') return out_(p, configRes_());
    if (a === 'scheduleInfo') return out_(p, scheduleInfo_());
    if (a === 'mine') return out_(p, mine_(p.name));
    if (a === 'cal') return out_(p, { ok: true, events: calList_(), at: Utilities.formatDate(new Date(), TZ, 'HH:mm') });
    if (a === 'tbRead') return out_(p, tbRead_(p.key, p.rev));
    if (a === 'atRead') return out_(p, atRead_(p.key, p.rev));
    if (a !== 'read') {
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        if (a === 'note') addNote_(p);
        else if (a === 'status') setStatus_(p);
        else if (a === 'month') toggleMonth_(p);
        else if (a === 'like') toggleLike_(p);
      } finally { lock.releaseLock(); }
    }
    res = { ok: true, data: readAll_(), at: Utilities.formatDate(new Date(), TZ, 'HH:mm') };
  } catch (err) {
    res = { ok: false, error: String(err) };
  }
  return out_(p, res);
}

function out_(p, res) {
  const s = JSON.stringify(res), cb = p.callback;
  if (cb && /^[A-Za-z0-9_]+$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + s + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

// 시간표 만들기 페이지에서 보내는 저장 (조건, 학생 시간표)
function doPost(e) {
  const p = (e && e.parameter) || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (p.action === 'saveConfig') {
      const data = String(p.data || '');
      JSON.parse(data);
      if (data.length > 45000) throw new Error('조건이 너무 길어요');
      const sh = sheetOrNew_('설정');
      sh.getRange(1, 1, 1, 3).setValues([['조건', data, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')]]);
    } else if (p.action === 'calSave') {
      calSave_(JSON.parse(String(p.data || '[]')), clip_(p.name, 30));
    } else if (p.action === 'tbSave') {
      tbSave_(p.key, JSON.parse(String(p.ops || '{}')), clip_(p.name, 30));
    } else if (p.action === 'tbSetPass') {
      tbSetPass_(p.key);
    } else if (p.action === 'tbPass') {
      if (tbCheck_(p.key)) throw new Error('비밀번호가 맞지 않아요');
      tbSetPass_(p.newKey, true);
    } else if (p.action === 'atSave') {
      atSave_(p.key, JSON.parse(String(p.ops || '[]')), clip_(p.name, 30));
    } else if (p.action === 'atInfo') {
      atInfo_(p.key, JSON.parse(String(p.data || '[]')));
    } else if (p.action === 'tbSetView') {
      tbSetView_(p.key, p.newKey);
    } else if (p.action === 'calDelete') {
      calDelete_(JSON.parse(String(p.ids || '[]')));
    } else if (p.action === 'itemEdit') {
      itemEdit_(p.tab, p.key, JSON.parse(String(p.data || '{}')));
    } else if (p.action === 'itemAdd') {
      itemAdd_(p.tab, JSON.parse(String(p.data || '{}')));
    } else if (p.action === 'saveSchedule') {
      const list = JSON.parse(String(p.data || '[]'));
      const sh = sheetOrNew_('시간표');
      sh.clear();
      const rows = [['이름', '학년', '청음', '시간표 데이터']].concat(list.map(function (c) {
        return [safe_(clip_(c.n, 40)), safe_(clip_(c.g, 20)), safe_(clip_(c.grp, 40)), JSON.stringify(c).slice(0, 45000)];
      }));
      sh.getRange(1, 1, rows.length, 4).setValues(rows);
      sh.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#5b4b8a').setFontColor('#ffffff');
      sh.setFrozenRows(1);
      const meta = sheetOrNew_('설정');
      meta.getRange(2, 1, 1, 4).setValues([['시간표', clip_(p.stamp, 40), clip_(p.camp, 80), list.length]]);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function configRes_() {
  const sh = sheet_('설정');
  if (!sh) return { ok: true, config: '', at: '' };
  const v = sh.getRange(1, 1, 1, 3).getDisplayValues()[0];
  return { ok: true, config: v[0] === '조건' ? v[1] : '', at: v[2] };
}
function scheduleInfo_() {
  const sh = sheet_('설정');
  if (!sh || sh.getLastRow() < 2) return { ok: true, stamp: '', camp: '', count: 0 };
  const v = sh.getRange(2, 1, 1, 4).getDisplayValues()[0];
  return { ok: true, stamp: v[1], camp: v[2], count: +v[3] || 0 };
}
function mine_(name) {
  const key = String(name || '').replace(/\s/g, '');
  if (!key) return { ok: true, found: false };
  const sh = sheet_('시간표');
  if (!sh || sh.getLastRow() < 2) return { ok: true, found: false, empty: true };
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues();
  for (let i = 0; i < v.length; i++) {
    if (String(v[i][0]).replace(/^'/, '').replace(/\s/g, '') === key) return { ok: true, found: true, data: JSON.parse(v[i][3]) };
  }
  return { ok: true, found: false };
}
function sheetOrNew_(name) {
  return sheet_(name) || SpreadsheetApp.getActiveSpreadsheet().insertSheet(name);
}

// 처음 한 번: 탭이 없으면 만들고 지금까지의 내용을 채워요.
function ensure_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) {
    if (ss.getSheetByName(name)) return;
    const sh = ss.insertSheet(name), h = TABS[name];
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#5b4b8a').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    const rows = SEED[name] || [];
    if (rows.length) sh.getRange(2, 1, rows.length, h.length).setValues(rows);
    sh.autoResizeColumns(1, h.length);
  });
  ss.getSheets().forEach(function (sh) {
    if (/^(시트\d+|Sheet\d+)$/.test(sh.getName()) && sh.getLastRow() === 0 && ss.getSheets().length > 3) ss.deleteSheet(sh);
  });
}

function readAll_() {
  const out = {};
  Object.keys(TABS).forEach(function (name) {
    const v = sheet_(name).getDataRange().getDisplayValues(), h = v.shift();
    out[name] = v.filter(function (r) { return r.some(function (c) { return c !== ''; }); })
      .map(function (r) { const o = {}; h.forEach(function (k, i) { o[k] = r[i]; }); return o; });
  });
  return out;
}

function addNote_(p) {
  const text = clip_(p.text, 500);
  if (!text) throw new Error('의견이 비어 있어요');
  sheet_('의견').appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), safe_(clip_(p.name, 30) || '선생님'), safe_(clip_(p.item, 80)), safe_(text)]);
}
function setStatus_(p) {
  const prog = p.tab === 'programs', tab = prog ? '프로그램' : '결정';
  const allowed = prog ? ['후보', '확정', '제외'] : ['확정', '논의 중', '보류'];
  if (allowed.indexOf(p.value) < 0) throw new Error('상태 값이 맞지 않아요');
  cell_(tab, prog ? '프로그램' : '항목', p.key, '상태').setValue(p.value);
}
function toggleMonth_(p) {
  if (['1월', '2월'].indexOf(p.month) < 0) throw new Error('달 값이 맞지 않아요');
  const c = cell_('프로그램', '프로그램', p.key, p.month);
  c.setValue(String(c.getDisplayValue()).trim().toUpperCase() === 'O' ? '' : 'O');
}
function toggleLike_(p) {
  const name = clip_(p.name, 30);
  if (!name) throw new Error('이름이 필요해요');
  const c = cell_('프로그램', '프로그램', p.key, '동의한 선생님');
  const list = String(c.getDisplayValue()).split(',').map(function (s) { return s.trim(); }).filter(String);
  const i = list.indexOf(name);
  if (i >= 0) list.splice(i, 1); else list.push(name);
  c.setValue(safe_(list.join(', ')));
}

// ----- 캘린더 (사이트에서 날짜를 눌러 일정 넣기) -----
const CAL = ['아이디', '날짜', '시작', '끝', '제목', '종류', '메모', '묶음', '쓴 사람', '고친 시각', '대상'];
function calSheet_() {
  let sh = sheet_('캘린더');
  if (!sh) {
    sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet('캘린더');
    sh.getRange(1, 1, 1, CAL.length).setValues([CAL]).setFontWeight('bold').setBackground('#5b4b8a').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1000, CAL.length).setNumberFormat('@');
  } else if (sh.getRange(1, CAL.length).getDisplayValue() !== CAL[CAL.length - 1]) {
    sh.getRange(1, 1, 1, CAL.length).setValues([CAL]).setFontWeight('bold').setBackground('#5b4b8a').setFontColor('#ffffff');
  }
  return sh;
}
function calList_() {
  const sh = sheet_('캘린더');
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, CAL.length).getDisplayValues().filter(function (r) { return r[0]; })
    .map(function (r) { return { id: r[0], d: r[1], s: r[2], e: r[3], t: r[4], k: r[5], m: r[6], g: r[7], by: r[8], at: r[9], w: r[10] || '전체' }; });
}
function calSave_(list, name) {
  const sh = calSheet_(), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
  const fresh = [];
  list.slice(0, 400).forEach(function (ev) {
    const id = clip_(ev.id, 40);
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(String(ev.d))) return;
    const row = [id, ev.d, clip_(ev.s, 5), clip_(ev.e, 5), safe_(clip_(ev.t, 80)), clip_(ev.k, 12), safe_(clip_(ev.m, 300)), clip_(ev.g, 40), safe_(name || '선생님'), now, safe_(clip_(ev.w || '전체', 20))];
    const i = ids.indexOf(id);
    if (i >= 0) sh.getRange(i + 2, 1, 1, CAL.length).setNumberFormat('@').setValues([row]);
    else fresh.push(row);
  });
  if (fresh.length) sh.getRange(sh.getLastRow() + 1, 1, fresh.length, CAL.length).setNumberFormat('@').setValues(fresh);
}
function calDelete_(ids) {
  const sh = sheet_('캘린더');
  if (!sh || sh.getLastRow() < 2) return;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues();
  for (let i = v.length - 1; i >= 0; i--) if (ids.indexOf(v[i][0]) >= 0) sh.deleteRow(i + 2);
}
// ----- 결정·프로그램 항목 고치기 (사이트 업데이트용) -----
function itemEdit_(tab, key, data) {
  const name = tab === '프로그램' ? '프로그램' : '결정', keyCol = name === '프로그램' ? '프로그램' : '항목';
  const sh = sheet_(name), v = sh.getDataRange().getDisplayValues(), h = v[0], kc = h.indexOf(keyCol);
  for (let r = 1; r < v.length; r++) {
    if (v[r][kc] !== key) continue;
    Object.keys(data).forEach(function (col) { const c = h.indexOf(col); if (c >= 0) sh.getRange(r + 1, c + 1).setValue(safe_(clip_(data[col], 500))); });
    return;
  }
  throw new Error('항목을 찾지 못했어요: ' + key);
}
function itemAdd_(tab, data) {
  const name = tab === '프로그램' ? '프로그램' : '결정', h = TABS[name];
  sheet_(name).appendRow(h.map(function (col) { return safe_(clip_(data[col] || '', 500)); }));
}

function sheet_(name) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); }
function cell_(tab, keyCol, key, col) {
  const sh = sheet_(tab), v = sh.getDataRange().getDisplayValues(), h = v[0];
  const kc = h.indexOf(keyCol), cc = h.indexOf(col);
  if (kc < 0 || cc < 0) throw new Error('시트 제목줄을 찾지 못했어요');
  for (let r = 1; r < v.length; r++) if (v[r][kc] === key) return sh.getRange(r + 1, cc + 1);
  throw new Error('항목을 찾지 못했어요: ' + key);
}
function clip_(s, n) { return String(s || '').trim().slice(0, n); }
function safe_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }

// ----- 캠프 시간표 정리판 (학생 이름이 들어가서 비밀번호로 잠가요) -----
const TB = ['아이디', '캠프', '요일', '시작', '끝', '과목', '반', '선생님', '강의실', '학생', '메모', '묶음', '고친 사람', '고친 시각', '데이터'];
const TB_DAYS = ['월', '화', '수', '목', '금', '토', '일'];
function tbProps_() { return PropertiesService.getScriptProperties(); }
function tbHash_(key) {
  const p = tbProps_();
  let salt = p.getProperty('TB_SALT');
  if (!salt) { salt = Utilities.getUuid(); p.setProperty('TB_SALT', salt); }
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + key, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function tbCheck_(key) {
  const h = tbProps_().getProperty('TB_PASS');
  if (!h) return 'set';
  key = String(key || '');
  return key.length >= 4 && tbHash_(key) === h ? '' : 'key';
}
// 선생님용 비밀번호(TB_VIEW)로는 읽기만 돼요. 저장은 관리자 비밀번호(TB_PASS)만 받아요.
function tbRole_(key) {
  key = String(key || '');
  if (key.length < 4) return '';
  const p = tbProps_(), h = tbHash_(key), v = p.getProperty('TB_VIEW');
  if (h === p.getProperty('TB_PASS')) return 'admin';
  return v && h === v ? 'view' : '';
}
function tbSetView_(key, newKey) {
  if (tbCheck_(key)) throw new Error('비밀번호가 맞지 않아요');
  const p = tbProps_();
  newKey = String(newKey || '');
  if (!newKey) { p.deleteProperty('TB_VIEW'); return; }
  if (newKey.length < 4 || newKey.length > 60) throw new Error('비밀번호는 4~60글자로 해 주세요');
  if (tbHash_(newKey) === p.getProperty('TB_PASS')) throw new Error('관리자 비밀번호와 다르게 해 주세요');
  p.setProperty('TB_VIEW', tbHash_(newKey));
}
function tbSetPass_(key, change) {
  key = String(key || '');
  if (key.length < 4 || key.length > 60) throw new Error('비밀번호는 4~60글자로 해 주세요');
  const p = tbProps_();
  if (!change && p.getProperty('TB_PASS')) throw new Error('이미 비밀번호가 있어요');
  if (tbHash_(key) === p.getProperty('TB_VIEW')) throw new Error('선생님용 비밀번호와 다르게 해 주세요');
  p.setProperty('TB_PASS', tbHash_(key));
}
function tbSheet_() {
  let sh = sheet_('캠프 시간표');
  if (!sh) {
    sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet('캠프 시간표');
    sh.getRange(1, 1, 1, TB.length).setValues([TB]).setFontWeight('bold').setBackground('#111111').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
function tbCfgSheet_() {
  let sh = sheet_('캠프 시간표 설정');
  if (!sh) sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet('캠프 시간표 설정');
  return sh;
}
function tbCfg_() {
  const sh = sheet_('캠프 시간표 설정');
  if (!sh || sh.getLastRow() < 2) return null;
  const raw = sh.getRange(2, 1, 1, 10).getDisplayValues()[0].join('');
  try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
function tbRev_() { return Number(tbProps_().getProperty('TB_REV') || 0); }
function tbRead_(key, rev) {
  const role = tbRole_(key), admin = role === 'admin';
  if (!role) return { ok: false, need: tbProps_().getProperty('TB_PASS') ? 'key' : 'set' };
  const r = tbRev_();
  if (rev && Number(rev) === r) return { ok: true, same: true, rev: r, role: role };
  const sh = sheet_('캠프 시간표'), lessons = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, TB.length).getDisplayValues().forEach(function (x) {
    if (!x[0]) return;
    try {
      const l = JSON.parse(x[14]);
      if (!admin) { delete l.by; delete l.at; if (!l.ot) delete l.m; } // 선생님용에는 메모와 고친 사람을 보내지 않아요
      lessons.push(l);
    } catch (e) {}
  });
  const cfg = tbCfg_(), res = { ok: true, rev: r, role: role, cfg: cfg, lessons: lessons, at: Utilities.formatDate(new Date(), TZ, 'HH:mm') };
  if (admin) res.view = !!tbProps_().getProperty('TB_VIEW');
  else if (cfg && cfg.students) cfg.students = cfg.students.map(function (s) { return { n: s.n, t: s.t, lv: s.lv }; });
  return res;
}
function tbTime_(m) { m = Number(m); return isFinite(m) ? ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2) : ''; }
function tbSave_(key, ops, name) {
  if (tbCheck_(key)) throw new Error('비밀번호가 맞지 않아요');
  const sh = tbSheet_(), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
  const fresh = [], freshAt = {};
  (ops.up || []).slice(0, 800).forEach(function (l) {
    const id = clip_(l.id, 40);
    if (!id) return;
    l.by = clip_(name || l.by, 30); l.at = now;
    const st = Array.isArray(l.st) ? l.st.map(function (n) { return clip_(n, 40); }).slice(0, 120) : [];
    l.st = st;
    const row = [id, clip_(l.c, 4) + '월', TB_DAYS[Number(l.d)] || '', tbTime_(l.s), tbTime_(l.e), safe_(clip_(l.sub, 40)), safe_(clip_(l.lv, 40)),
      safe_(clip_(l.tc, 40)), safe_(clip_(l.rm, 40)), safe_(st.join(', ').slice(0, 2000)), safe_(clip_(l.m, 300)), clip_(l.g, 40), safe_(l.by), now, JSON.stringify(l).slice(0, 45000)];
    const i = ids.indexOf(id);
    if (i >= 0) sh.getRange(i + 2, 1, 1, TB.length).setNumberFormat('@').setValues([row]);
    else if (freshAt[id] >= 0) fresh[freshAt[id]] = row;
    else { freshAt[id] = fresh.length; fresh.push(row); }
  });
  if (fresh.length) sh.getRange(sh.getLastRow() + 1, 1, fresh.length, TB.length).setNumberFormat('@').setValues(fresh);
  const del = (ops.del || []).map(String);
  if (del.length && sh.getLastRow() > 1) {
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues();
    for (let i = v.length - 1; i >= 0; i--) if (del.indexOf(v[i][0]) >= 0) sh.deleteRow(i + 2);
  }
  if (ops.cfg) {
    const json = JSON.stringify(ops.cfg);
    if (json.length > 400000) throw new Error('설정이 너무 길어요');
    const cs = tbCfgSheet_(), parts = [];
    for (let i = 0; i < 10; i++) parts.push(json.slice(i * 40000, (i + 1) * 40000));
    cs.clear();
    cs.getRange(1, 1, 1, 3).setValues([['설정 데이터 (앱이 읽어요 · 직접 고치지 마세요)', '', now]]);
    cs.getRange(2, 1, 1, 10).setNumberFormat('@').setValues([parts]);
    const st = (ops.cfg.students || []).slice(0, 400);
    const rows = [['학생', '구분', '청음 반', '메모']].concat(st.map(function (x) { return [safe_(clip_(x.n, 40)), safe_(clip_(x.t, 20)), safe_(clip_(x.lv, 20)), safe_(clip_(x.m, 200))]; }));
    cs.getRange(4, 1, rows.length, 4).setValues(rows);
    cs.getRange(4, 1, 1, 4).setFontWeight('bold');
  }
  tbProps_().setProperty('TB_REV', String(tbRev_() + 1));
}

// ----- 출석표 (관리자와 선생님 모두 누를 수 있어요 · 시간표는 바꾸지 못해요) -----
const AT = ['날짜', '학생', '출석', '적은 사람', '적은 시각'];
const AT_V = { O: '출석', L: '지각', X: '결석', N: '예정된 불참' };
const AT_I = ['학생', '학년', '참고사항', '피아노 타임'];
function atSheet_(name, head) {
  let sh = sheet_(name);
  if (!sh) {
    sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#1e5b8c').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
function atRows_(name, n) {
  const sh = sheet_(name);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, n).getDisplayValues() : [];
}
function atRev_() { return tbRev_() + '.' + (tbProps_().getProperty('AT_REV') || 0); }
function atBump_() { const p = tbProps_(); p.setProperty('AT_REV', String(Number(p.getProperty('AT_REV') || 0) + 1)); }
function atRead_(key, rev) {
  const role = tbRole_(key);
  if (!role) return { ok: false, need: tbProps_().getProperty('TB_PASS') ? 'key' : 'set' };
  const r = atRev_();
  if (rev && String(rev) === r) return { ok: true, same: true, rev: r, role: role };
  const info = {}, code = {}, marks = [];
  Object.keys(AT_V).forEach(function (k) { code[AT_V[k]] = k; });
  atRows_('출석 명단', AT_I.length).forEach(function (x) { if (x[0]) info[x[0]] = x; });
  atRows_('출석', AT.length).forEach(function (x) { if (x[0] && x[1] && code[x[2]]) marks.push([x[0], x[1], code[x[2]], x[3], x[4]]); });
  const cfg = tbCfg_() || {};
  const students = (cfg.students || []).map(function (s) {
    const i = info[s.n] || [], g = String(s.m || '').match(/^(초|중|고)\s?[1-6]$/);
    return { n: s.n, t: s.t || '', g: i[1] || (g ? s.m : ''), r: i[2] || '', p: i[3] || '' };
  });
  return { ok: true, rev: r, role: role, students: students, marks: marks, at: Utilities.formatDate(new Date(), TZ, 'HH:mm') };
}
function atSave_(key, ops, name) {
  if (!tbRole_(key)) throw new Error('비밀번호가 맞지 않아요');
  const names = {}, now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  ((tbCfg_() || {}).students || []).forEach(function (s) { names[s.n] = 1; });
  const sh = atSheet_('출석', AT), idx = {}, fresh = [];
  atRows_('출석', 2).forEach(function (x, i) { idx[x[0] + '|' + x[1]] = i + 2; });
  (Array.isArray(ops) ? ops : []).slice(0, 1200).forEach(function (o) {
    const d = String(o.d || ''), n = clip_(o.n, 40), v = String(o.v || '');
    if (!/^2027-(01|02)-\d\d$/.test(d) || !names[n] || (v && !AT_V[v])) return;
    const row = [d, n, v ? AT_V[v] : '', safe_(clip_(name, 30)), now], k = d + '|' + n;
    if (idx[k] > 0) sh.getRange(idx[k], 1, 1, AT.length).setNumberFormat('@').setValues([row]);
    else if (idx[k] < 0) fresh[-idx[k] - 1] = row;
    else if (v) { fresh.push(row); idx[k] = -fresh.length; }
  });
  if (fresh.length) sh.getRange(sh.getLastRow() + 1, 1, fresh.length, AT.length).setNumberFormat('@').setValues(fresh);
  atBump_();
}
function atInfo_(key, rows) {
  if (tbCheck_(key)) throw new Error('비밀번호가 맞지 않아요');
  const sh = atSheet_('출석 명단', AT_I), idx = {}, fresh = [];
  atRows_('출석 명단', 1).forEach(function (x, i) { idx[x[0]] = i + 2; });
  (Array.isArray(rows) ? rows : []).slice(0, 200).forEach(function (o) {
    const row = [clip_(o.n, 40), clip_(o.g, 10), clip_(o.r, 60), clip_(o.p, 10)].map(safe_);
    if (!row[0]) return;
    if (idx[row[0]]) sh.getRange(idx[row[0]], 1, 1, AT_I.length).setNumberFormat('@').setValues([row]); else fresh.push(row);
  });
  if (fresh.length) sh.getRange(sh.getLastRow() + 1, 1, fresh.length, AT_I.length).setNumberFormat('@').setValues(fresh);
  atBump_();
}
