import assert from 'node:assert/strict';
import { readiness, collectDiagnostics, summarizeSchedules } from './booking-guard.mjs';

const valid = { buttonCount: 1, visible: true, disabled: false, ariaDisabled: false,
  classDisabled: false, selectedTime: '09:20-09:40（剩余2个）', hospitalPayChecked: true,
  loadingVisible: false, maskVisible: false };
assert.equal(readiness(valid).ready, true);
for (const change of [{ classDisabled: true }, { selectedTime: '请选择' }, { maskVisible: true },
  { loadingVisible: true }, { hospitalPayChecked: false }, { buttonCount: 2 }, { visible: false }]) {
  assert.equal(readiness({ ...valid, ...change }).ready, false);
}
assert.equal(readiness({ ...valid, selectedTime: '09:20—09:40' }).ready, true);
for (const selectedTime of ['3号 09:00—09:20', '3号\n09:00-09:20', '  09:00至09:20']) {
  assert.equal(readiness({ ...valid, selectedTime }).ready, true);
  assert.equal(readiness({ ...valid, selectedTime, hospitalPayChecked: false }).ready, false);
  assert.equal(readiness({ ...valid, selectedTime, classDisabled: true }).ready, false);
}
for (const selectedTime of ['3号', '3号 请选择', '请选择09:00—09:20', '25:00—25:20', '09:60—10:00']) {
  assert.equal(readiness({ ...valid, selectedTime }).ready, false);
}
console.log('Queue-number time formats accepted; missing/invalid times and payment/disabled protections verified.');

// Synthetic CDP data only; never contacts the hospital or submits an order.
const path = '/user-web/restapi/reservation/appointCreateOrder';
let batch = { cursor: 2, hasMore: false, truncated: false, events: [
  { method: 'Network.requestWillBeSent', params: { requestId: 'test', wallTime: 1,
    request: { url: 'https://example.invalid' + path + '?patientId=123456789', headers: { Cookie: 'secret' }, postData: 'private' } } },
  { method: 'Network.responseReceived', params: { requestId: 'test', response: { url: 'https://example.invalid' + path, status: 200 } } },
  { method: 'Network.loadingFinished', params: { requestId: 'test' } }
] };
const session = { cursor: 0, requests: new Map(), events: [], complete: true, cdp: {
  async readEvents() { return batch; },
  async send(method) {
    assert.equal(method, 'Network.getResponseBody');
    return { body: 'cb({"success":false,"resultCode":"TEST","msg":"预约未成功","data":{"patientId":"123456789","token":"secret"}})' };
  }
} };
const result = await collectDiagnostics(session);
assert.equal(result.orderRequestObserved, true);
assert.equal(result.events[1].httpStatus, 200);
assert.equal(result.events[1].success, false); // HTTP success is not booking success.
assert.equal(result.events[1].resultCode, 'TEST');
assert.equal(/secret|private|123456789|patientId|headers|postData/.test(JSON.stringify(result)), false);

batch = { cursor: 3, hasMore: false, truncated: true, events: [] };
const partial = await collectDiagnostics({ ...session, events: [], requests: new Map(), complete: true });
assert.equal(partial.complete, false);
assert.equal(partial.orderRequestObserved, false);
console.log('9 readiness cases and 7 diagnostic/privacy assertions passed; no live order submission.');

const sourcePath = '/user-web/restapi/common/reservation/numbersource';
let bodyReads = 0;
let delayedBatch = { cursor: 2, hasMore: false, truncated: false, events: [
  { method: 'Network.requestWillBeSent', params: { requestId: 'delayed', wallTime: 10, timestamp: 1,
    request: { url: 'https://example.invalid' + sourcePath } } },
  { method: 'Network.responseReceived', params: { requestId: 'delayed', timestamp: 1.5,
    response: { url: 'https://example.invalid' + sourcePath, status: 200 } } }
] };
const delayedSession = { cursor: 0, requests: new Map(), events: [], complete: true, cdp: {
  async readEvents() { return delayedBatch; },
  async send() { bodyReads++; return { body: '{"success":true,"data":{"needSource":true,"sourceList":[]}}' }; }
} };
const beforeBody = await collectDiagnostics(delayedSession);
assert.equal(bodyReads, 0);
assert.equal(beforeBody.complete, false);
assert.equal(beforeBody.events[1].bodyPending, true);
delayedBatch = { cursor: 3, hasMore: false, truncated: false, events: [
  { method: 'Network.loadingFinished', params: { requestId: 'delayed' } }
] };
const afterBody = await collectDiagnostics(delayedSession);
assert.equal(bodyReads, 1);
assert.equal(afterBody.complete, true);
assert.equal(afterBody.events[1].sourceCount, 0);
assert.equal(afterBody.events[1].responseLatencyMs, 500);
assert.equal(afterBody.orderRequestObserved, false);

// A displayed total of 14 must remain distinct from an empty time list.
const schedulePath = '/user-web/ws/query/doct/v1/schedule';
const scheduleData = [{ corpId: 'private-example', items: [{ date: '2030-01-01', schNoons: [{
  schStatus: 1, detail: [{ medAmPm: 1, regAmount: 2500, restnum: 14,
    scheduleId: 'private-example', patientId: 'private-example' }]
}] }] }];
const summary = summarizeSchedules(scheduleData);
assert.equal(summary[0].remaining, 14);
assert.equal(summary[0].feeCny, 25);
assert.equal(/private-example|scheduleId|patientId|corpId/.test(JSON.stringify(summary)), false);
let scheduleBatch = { cursor: 6, hasMore: false, truncated: false, events: [
  { method: 'Network.requestWillBeSent', params: { requestId: 'schedule', request: {url: 'https://example.invalid' + schedulePath} } },
  { method: 'Network.responseReceived', params: { requestId: 'schedule', response: {url: 'https://example.invalid' + schedulePath, status: 200} } },
  { method: 'Network.loadingFinished', params: {requestId: 'schedule'} }
] };
const scheduleSession = {cursor:0, requests:new Map(), events:[], complete:true, cdp:{
  async readEvents(){ return scheduleBatch; },
  async send(){ return {body:JSON.stringify({success:true,data:scheduleData})}; }
} };
const bothResults = await collectDiagnostics(scheduleSession);
assert.equal(bothResults.events[1].schedules[0].remaining, 14);
assert.equal(afterBody.events[1].sourceCount, 0);
assert.equal(bothResults.orderRequestObserved, false);

const failedBody = {...scheduleSession, requests:new Map(), events:[], complete:true,
  pendingResponses:new Map(), cdp:{async readEvents(){return scheduleBatch;}, async send(){throw Error('evicted');}}};
const unavailable = await collectDiagnostics(failedBody);
assert.equal(unavailable.complete,false);
assert.equal(unavailable.events[1].bodyUnavailable,true);
assert.equal(unavailable.events[1].schedules,undefined);
console.log('Delayed bodies, schedule/time mismatch, privacy, and unavailable evidence cases passed.');

// Free text must never leak through response messages or script exceptions.
batch = {cursor: 9, hasMore: false, truncated: false, events: [
 {method: 'Runtime.exceptionThrown', params: {exceptionDetails: {text: 'PRIVATE_PERSON private@example.invalid'}}}
]};
const safeException = await collectDiagnostics({...session, events: [], requests: new Map(), pendingResponses: new Map(), complete: true});
assert.equal(/PRIVATE_PERSON|private@example/.test(JSON.stringify(safeException)), false);
assert.equal(result.events[1].message, undefined);
console.log('Public diagnostics omit free-form messages and exception descriptions.');

const malformedRow = { path: sourcePath };
const malformed = await collectDiagnostics({
  ...delayedSession,
  requests: new Map([['delayed', { path: sourcePath }]]),
  pendingResponses: new Map([['delayed', malformedRow]]),
  events: [malformedRow],
  complete: true,
  cdp: {
    async readEvents() { return delayedBatch; },
    async send() {
      return { body: JSON.stringify({
        success: true, resultCode: [100],
        data: { needSource: { name: 'PRIVATE_PERSON' }, sourceList: { length: 0 } },
      }) };
    },
  },
});
assert.doesNotMatch(JSON.stringify(malformed), /PRIVATE_PERSON/);
assert.equal(malformedRow.needSource, undefined);
assert.equal(malformedRow.sourceCount, undefined);
assert.equal(malformedRow.resultCode, undefined);

delayedBatch = { cursor: 4, hasMore: false, events: [
  { method: 'Network.loadingFailed', params: { requestId: 'delayed' } }
] };
const failure = await collectDiagnostics(delayedSession);
assert.equal(failure.complete, false);
