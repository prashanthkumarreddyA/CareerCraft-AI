import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import { SECTIONED_JD } from '../helpers/tailoringFixtures.js';
import { extractResumeFromPdf } from '../../services/pdf-extraction.service.js';

const origin = 'http://localhost:5180';
const target = await fetch('http://127.0.0.1:9229/json/new?about:blank', { method: 'PUT' }).then(r => r.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });
let seq = 0;
const pending = new Map();
const downloads = [];
const downloadPath = await mkdtemp(resolve(process.env.TEMP, 'careercraft-qa-downloads-'));
const responses = [];
socket.onmessage = ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.method === 'Page.downloadProgress') downloads.push(msg.params.state);
  if (msg.method === 'Network.responseReceived') responses.push([msg.params.response.url, msg.params.response.status]);
  if (!pending.has(msg.id)) return;
  const { ok, fail } = pending.get(msg.id);
  pending.delete(msg.id);
  if (msg.error) fail(Error(msg.error.message)); else ok(msg.result);
};
const cdp = (method, params = {}) => new Promise((ok, fail) => {
  pending.set(++seq, { ok, fail });
  socket.send(JSON.stringify({ id: seq, method, params }));
});
const js = async (expression) => {
  const result = await cdp('Runtime.evaluate', { expression, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
  return result.result.value;
};
const wait = async (expr, label) => {
  for (let i = 0; i < 100; i++) {
    if (await js(expr).catch(() => false)) return;
    await delay(150);
  }
  throw Error(label + ': ' + await js('location.pathname + " " + document.body.innerText.slice(-650)'));
};
const quoted = JSON.stringify;
const findButton = (label) => `[...document.querySelectorAll('button')].find(b => b.textContent.trim().toLowerCase().startsWith(${quoted(label.toLowerCase())}) && !b.disabled)`;
async function click(label) {
  const find = findButton(label);
  await wait(`Boolean(${find})`, 'button ' + label);
  await js(`${find}.click()`);
}
const contains = (text) => wait(`document.body.innerText.includes(${quoted(text)})`, text);
const url = (path) => wait(`location.pathname.startsWith(${quoted(path)})`, path);
async function go(path) {
  await cdp('Page.navigate', { url: origin + path });
  await url(path);
}
async function fill(selector, value) {
  await wait(`Boolean(document.querySelector(${quoted(selector)}))`, selector);
  await js(`(() => {
    const field = document.querySelector(${quoted(selector)});
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, ${quoted(value)});
    field.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
}
async function login(register = false) {
  await go(register ? '/register' : '/login');
  if (register) await fill('#name', 'Browser Fictional User');
  await fill('#email', register ? 'manual-' + Date.now() + '@example.com' : 'existing@example.com');
  await fill('#password', 'correct-horse-battery');
  await click(register ? 'Create account' : 'Sign in');
  await wait(`location.pathname === '/'`, 'dashboard');
}
async function analyze() {
  await go('/job-analysis');
  await fill('#companyName', 'Northwind Labs');
  await fill('#jobTitle', 'Senior Backend Engineer');
  await fill('#jobDescription', SECTIONED_JD);
  await click('Analyse job description');
  await url('/job-analysis/');
  await contains('Create tailored version');
  return js('location.pathname');
}
async function tailor() {
  await click('Create tailored version');
  await url('/tailored-resumes/');
  await wait(`Boolean(${findButton('Accept all suggestions')} || ${findButton('Approve content')})`, 'review');
  if (await js(`Boolean(${findButton('Accept all suggestions')})`)) await click('Accept all suggestions');
  await click('Approve content');
  await click('Generate PDF');
  const before = new Set(await readdir(downloadPath));
  const n = downloads.length;
  await click('Download');
  for (let i = 0; i < 100 && !downloads.slice(n).includes('completed'); i++) await delay(100);
  assert.ok(downloads.slice(n).includes('completed'), 'download must complete');
  let downloaded;
  for (let i = 0; i < 30 && !downloaded; i++) {
    downloaded = (await readdir(downloadPath)).find((filename) => filename.endsWith('.pdf') && !before.has(filename));
    if (!downloaded) await delay(100);
  }
  assert.ok(downloaded, 'a new PDF must be written by Chrome');
  const bytes = await readFile(resolve(downloadPath, downloaded));
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  assert.equal(pdf.getCreator(), 'CareerCraft AI');
  assert.equal(pdf.getProducer(), 'CareerCraft AI');
  return (await extractResumeFromPdf(bytes)).structuredResumeData;
}
try {
  await cdp('Page.enable');
  await cdp('Network.enable');
  await cdp('DOM.enable');
  await cdp('Page.setDownloadBehavior', { behavior: 'allow', downloadPath });
  await cdp('Storage.clearDataForOrigin', { origin, storageTypes: 'local_storage' });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await login();
  await go('/master-resume');
  await wait(`Boolean(document.querySelector('input[type=file]') || ${findButton('Replace PDF')})`, 'PDF controls');
  if (await js(`Boolean(${findButton('Replace PDF')})`)) await click('Replace PDF');
  await wait(`Boolean(document.querySelector('input[type=file]'))`, 'PDF input');
  const { root } = await cdp('DOM.getDocument');
  const { nodeId } = await cdp('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' });
  await cdp('DOM.setFileInputFiles', { nodeId, files: [resolve(process.env.TEMP, 'careercraft-browser-synthetic.pdf')] });
  await contains('Edit / Add details');
  const first = await analyze();
  await tailor();
  await go(first);
  const track = `[...document.querySelectorAll('a,button')].find(e => e.textContent.includes('Track this job'))`;
  await wait(`Boolean(${track})`, 'Track this job');
  await js(`${track}.click()`);
  await click('Add application');
  await wait(`/^\\/applications\\/[a-f0-9]{24}$/.test(location.pathname)`, 'saved application detail');
  await contains('Northwind Labs');
  console.log('Journey A PASS including signed-download stand-in and application tracking');

  await go('/master-resume');
  await click('Edit / Add details');
  await fill('fieldset input[required]', 'Updated Fictional User');
  await click('Save Profile');
  await contains('Updated Fictional User');
  await go(first);
  await contains('Outdated analysis');
  assert.equal(await js(`Boolean(${findButton('Create tailored version')})`), false);
  await analyze();
  await tailor();
  console.log('Journey C PASS including stale UI, reanalysis and download');

  await js('localStorage.clear()');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await login(true);
  await go('/master-resume');
  await click('Build profile manually');
  await fill('fieldset input[required]', 'Manual Fictional User');
  await fill('textarea', 'Develops JavaScript applications and maintains internal engineering tools.');
  await click('Save Profile');
  await contains('Manual Fictional User');
  await cdp('Page.reload');
  await contains('Manual Fictional User');
  await analyze();
  await tailor();
  console.log('Journey B PASS with a minimal profile at 390px including refresh and download');

  await go('/master-resume');
  await click('Edit / Add details');
  await click('Add skill group');
  await fill('[placeholder="e.g. Backend"]', 'Languages');
  await fill('[placeholder="Node.js, Express, MongoDB"]', 'JavaScript');
  await click('Add experience');
  await fill('[placeholder="Company *"]', 'Example Labs');
  await fill('[placeholder="Job Title"]', 'Developer');
  await fill('[placeholder="Start (e.g. Jan 2023)"]', 'Jan 2023');
  await fill('[placeholder="End (e.g. Present)"]', 'Present');
  await click('Add education');
  await fill('[placeholder="Institution *"]', 'Example University');
  await fill('[placeholder="Degree"]', 'Computer Science');
  await fill('[placeholder="Start Date"]', '2019');
  await fill('[placeholder="End Date"]', '2022');
  const added = [];
  for (const [index, name, credentialId] of [
    [0, 'Example Systems Certificate', 'ID-0001'],
    [1, 'Example Programming Certificate', 'ID' + 'X'.repeat(150)],
  ]) {
    await click('Add certification');
    const input = (placeholder) => `fieldset:has([placeholder="Certification Name *"]) > div:nth-of-type(${index + 2}) [placeholder="${placeholder}"]`;
    await fill(input('Certification Name *'), name);
    await fill(input('Credential ID (optional)'), credentialId);
    added.push({ name, issuer: '', date: '', credentialId });
  }
  await click('Save Profile');
  await contains('Example Programming Certificate');
  await cdp('Page.reload');
  await contains('Example Programming Certificate');
  await analyze();
  const complete = await tailor();
  assert.deepEqual(complete.certifications, added);
  console.log('Journey B PASS with a complete profile and two populated credential IDs');
} finally {
  console.log('API responses:', JSON.stringify(responses.filter(([url]) => url.includes('/api/') || url.includes('/qa-download/')).map(([url, status]) => [new URL(url).pathname, status])));
  socket.close();
}
