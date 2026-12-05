import express from 'express';
import { resolve } from 'node:path';
import { startTestApp, registerUser, stopTestApp } from '../helpers/testApp.js';
import { SECTIONED_ANALYSIS_ANSWER } from '../helpers/tailoringFixtures.js';
import { samplePdf } from '../helpers/fixtures.js';
import { writeFile } from 'node:fs/promises';
if (process.env.TEST_MONGODB_URI !== 'mongodb://127.0.0.1:27187/careercraft-browser-test') throw Error('Set the isolated browser database URI');
const { app, ai, storage } = await startTestApp();
ai.respondWith((req) => req.task === 'job-analysis' ? SECTIONED_ANALYSIS_ANSWER : { summary: null, bullets: [] });
await registerUser(app, { email: 'existing@example.com' });
await writeFile(resolve(process.env.TEMP, 'careercraft-browser-synthetic.pdf'), await samplePdf());
const site = express();
const downloads = new Map();
storage.getSignedUrl = (publicId) => {
  const ticket = globalThis.crypto.randomUUID();
  downloads.set(ticket, publicId);
  return { url: 'http://localhost:5180/qa-download/' + ticket, expiresAt: new Date(Date.now() + 300000).toISOString() };
};
site.get('/qa-download/:ticket', async (req, res) => {
  const publicId = downloads.get(req.params.ticket);
  if (!publicId) return res.sendStatus(404);
  res.attachment('qa-resume-' + req.params.ticket + '.pdf').type('pdf').send(await storage.fetchFile(publicId));
});
site.use('/api', (req, res) => { req.url = req.originalUrl; app(req, res); });
site.use(express.static(resolve('frontend/dist')));
site.get(/.*/, (_req, res) => res.sendFile(resolve('frontend/dist/index.html')));
const server = site.listen(5180, '127.0.0.1');
process.on('SIGINT', async () => { server.close(); await stopTestApp(); });
