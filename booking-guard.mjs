// Load in cua_repl. Passive diagnostics and DOM checks only: no booking requests,
// clicks, hidden application state, cookies, credentials, or request payloads.
const ORDER = '/user-web/restapi/reservation/appointCreateOrder';
const CHECK = '/user-web/restapi/patient/queryPatientExtendInfo';
const SOURCE = '/user-web/restapi/common/reservation/numbersource';
const SCHEDULE = '/user-web/ws/query/doct/v1/schedule';
const PATHS = new Set([ORDER, CHECK, SOURCE, SCHEDULE]);
const METHODS = ['Network.requestWillBeSent', 'Network.responseReceived',
  'Network.loadingFinished', 'Network.loadingFailed', 'Runtime.exceptionThrown'];

export function readiness(view) {
  const reasons = [];
  if (view.buttonCount !== 1) reasons.push('confirmation_button_not_unique');
  if (!view.visible) reasons.push('confirmation_button_not_visible');
  if (view.disabled || view.ariaDisabled || view.classDisabled) reasons.push('confirmation_button_disabled');
  // The normal UI may prefix the selected time with a queue number.
  // Accept only that known prefix, not arbitrary text containing a time.
  if (!/^\s*(?:\d+\s*号\s*)?(?:[01]?\d|2[0-3]):[0-5]\d\s*[-—–~至]\s*(?:[01]?\d|2[0-3]):[0-5]\d(?=$|[^\d])/.test(view.selectedTime || '')) reasons.push('specific_time_not_selected');
  if (!view.hospitalPayChecked) reasons.push('hospital_payment_not_selected');
  if (view.loadingVisible || view.maskVisible) reasons.push('page_busy_or_dialog_open');
  return { ready: reasons.length === 0, reasons };
}

export async function inspectConfirmation(tab) {
  const view = await tab.playwright.evaluate(() => {
    const visible = el => {
      if (!el) return false;
      const s = getComputedStyle(el), r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0 &&
        r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    };
    const buttons = Array.from(document.querySelectorAll('button')).filter(el => el.innerText.trim() === '确认预约');
    const b = buttons[0];
    return {
      buttonCount: buttons.length,
      visible: visible(b),
      disabled: b ? b.disabled : true,
      ariaDisabled: b?.getAttribute('aria-disabled') === 'true',
      classDisabled: b?.classList.contains('disabled') || false,
      backgroundColor: b ? getComputedStyle(b).backgroundColor : null,
      selectedTime: document.querySelector('#patientTime .selectTime')?.innerText.trim() || '',
      hospitalPayChecked: document.querySelector('#radio-hospitalPay')?.checked === true,
      loadingVisible: Array.from(document.querySelectorAll('div,span,p')).some(el =>
        el.childElementCount === 0 && ['请稍等...', '加载中...'].includes(el.textContent.trim()) && visible(el)),
      maskVisible: Array.from(document.querySelectorAll('.mask,.m-ytu-popup-mask')).some(visible)
    };
  });
  return { ...view, ...readiness(view) };
}

export async function startDiagnostics(tab) {
  const cdp = await tab.capabilities.get('cdp');
  await cdp.send('Network.enable');
  await cdp.send('Runtime.enable');
  const { cursor } = await cdp.readEvents({ methods: METHODS, limit: 1 });
  return { cdp, cursor, requests: new Map(), pendingResponses: new Map(),
    events: [], complete: true };
}

export async function collectDiagnostics(session) {
  // Read the response body only after loadingFinished. responseReceived can fire
  // before the body is available, and a later navigation may discard it entirely.
  session.pendingResponses ||= new Map();
  let more = true;
  for (let page = 0; more && page < 10; page++) {
    const batch = await session.cdp.readEvents({ afterSequence: session.cursor, methods: METHODS, limit: 200 });
    session.cursor = batch.cursor;
    if (batch.truncated) session.complete = false;
    for (const event of batch.events) {
      const p = event.params || {};
      if (event.method === 'Network.requestWillBeSent') {
        let path;
        try { path = new URL(p.request.url).pathname; } catch { continue; }
        if (!PATHS.has(path)) continue;
        session.requests.set(p.requestId, { path, started: p.timestamp });
        session.events.push({ kind: 'request', path, timestamp: p.wallTime });
      } else if (event.method === 'Network.responseReceived') {
        let path;
        try { path = new URL(p.response.url).pathname; } catch { continue; }
        if (!PATHS.has(path)) continue;
        const request = session.requests.get(p.requestId);
        const row = { kind: 'response', path, httpStatus: p.response.status,
          observedAt: new Date().toISOString(), bodyPending: true };
        if (Number.isFinite(request?.started) && Number.isFinite(p.timestamp))
          row.responseLatencyMs = Math.max(0, Math.round((p.timestamp - request.started) * 1000));
        session.events.push(row);
        session.pendingResponses.set(p.requestId, row);
      } else if (event.method === 'Network.loadingFinished' && session.pendingResponses.has(p.requestId)) {
        const row = session.pendingResponses.get(p.requestId);
        const path = row.path;
        delete row.bodyPending;
        try {
          const body = await session.cdp.send('Network.getResponseBody', { requestId: p.requestId });
          const raw = body.base64Encoded ? Buffer.from(body.body, 'base64').toString('utf8') : body.body;
          const parsed = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
          row.success = typeof parsed.success === 'boolean' ? parsed.success : undefined;
          const code = parsed.resultCode;
          if ((typeof code === 'string' || typeof code === 'number') && /^(?:[0-9]{1,5}|TEST)$/.test(String(code))) {
            row.resultCode = code;
          }
          // Free-form server messages are intentionally excluded from public diagnostics.
          // Never retain full data, patient identifiers, headers, or request bodies.
          if (path === CHECK) {
            const { needUpdate, needAdd } = parsed.data ?? {};
            if (typeof needUpdate === 'boolean') row.needUpdate = needUpdate;
            if (typeof needAdd === 'boolean') row.needAdd = needAdd;
          }
          if (path === SOURCE && row.success === true) {
            const { needSource, sourceList } = parsed.data ?? {};
            if (typeof needSource === 'boolean') row.needSource = needSource;
            if (Array.isArray(sourceList)) row.sourceCount = sourceList.length;
          }
          if (path === SCHEDULE) row.schedules = summarizeSchedules(parsed.data);
        } catch { row.bodyUnavailable = true; session.complete = false; }
        session.pendingResponses.delete(p.requestId);
      } else if (event.method === 'Network.loadingFailed' && session.requests.has(p.requestId)) {
        session.complete = false;
        const pending = session.pendingResponses.get(p.requestId);
        if (pending) { delete pending.bodyPending; pending.bodyUnavailable = true; }
        session.pendingResponses.delete(p.requestId);
        session.events.push({ kind: 'network_failure', path: session.requests.get(p.requestId).path, canceled: p.canceled === true });
      } else if (event.method === 'Runtime.exceptionThrown') {
        session.events.push({ kind: 'script_exception', observed: true });
      }
    }
    more = batch.hasMore;
  }
  if (more) session.complete = false;
  return { complete: session.complete && session.pendingResponses.size === 0, events: session.events,
    orderRequestObserved: session.events.some(e => e.kind === 'request' && e.path === ORDER) };
}

// Public schedule facts only. Do not retain schedule IDs, request parameters,
// patient fields, headers, or the complete server response.
export function summarizeSchedules(data) {
  const result = [];
  for (const group of Array.isArray(data) ? data : data ? [data] : []) {
    for (const day of group.items || []) {
      for (const noon of day.schNoons || []) {
        for (const detail of noon.detail || []) {
          const row = {
            date: /^\d{4}-\d{2}-\d{2}$/.test(day.date || '') ? day.date : null,
            period: ({ 0: '全天', 1: '上午', 2: '下午', 5: '夜间' })[detail.medAmPm] || null,
            feeCny: Number.isFinite(Number(detail.regAmount)) && detail.regAmount != null ? Number(detail.regAmount) / 100 : null,
            remaining: Number.isFinite(Number(detail.restnum)) && detail.restnum != null ? Number(detail.restnum) : null,
            status: Number(detail.restnum) === -1 ? '停诊' : Number(detail.restnum) === 0 ? '约满' : '以可见界面为准'
          };
          result.push(row);
          if (result.length >= 100) return result;
        }
      }
    }
  }
  return result;
}

export async function stopDiagnostics(session) {
  await session.cdp.send('Network.disable');
  await session.cdp.send('Runtime.disable');
}
