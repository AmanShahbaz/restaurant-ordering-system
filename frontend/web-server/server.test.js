// Integration tests for the frontend web server, with a fake API behind it
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { createWebServer } from './server.js';

let web, fakeApi, wsServer, base, distDir;
const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

beforeAll(async () => {
  distDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-'));
  fs.writeFileSync(path.join(distDir, 'index.html'), '<h1>Spice Route</h1>');
  fs.mkdirSync(path.join(distDir, 'assets'));
  fs.writeFileSync(path.join(distDir, 'assets', 'app-123.js'), 'console.log(1)');

  // Fake API: answers with what it received, and echoes WebSocket messages
  fakeApi = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ method: req.method, url: req.url, body, forwardedFor: req.headers['x-forwarded-for'] }));
    });
  });
  wsServer = new WebSocketServer({ server: fakeApi, path: '/ws' });
  wsServer.on('connection', (socket, req) => {
    socket.send(`hello ${new URL(req.url, 'http://x').searchParams.get('token')}`);
    socket.on('message', (m) => socket.send(`echo ${m}`));
  });
  const apiPort = await listen(fakeApi);

  web = createWebServer({ distDir, apiUrl: `http://127.0.0.1:${apiPort}` });
  base = `http://127.0.0.1:${await listen(web)}`;
});

afterAll(() => {
  web.close();
  wsServer.close();
  fakeApi.close();
  fs.rmSync(distDir, { recursive: true, force: true });
});

describe('frontend web server', () => {
  it('serves the React app, and index.html for any other address', async () => {
    expect(await (await fetch(`${base}/`)).text()).toContain('Spice Route');
    expect(await (await fetch(`${base}/some/page`)).text()).toContain('Spice Route');
    const asset = await fetch(`${base}/assets/app-123.js`);
    expect(asset.headers.get('cache-control')).toContain('immutable');
  });

  it('passes API calls on with their method, path and body', async () => {
    const res = await fetch(`${base}/api/orders?x=1`, { method: 'POST', body: '{"a":1}', headers: { 'Content-Type': 'application/json' } });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ method: 'POST', url: '/api/orders?x=1', body: '{"a":1}' });
  });

  it('tells the API the real visitor address, ignoring a forged one', async () => {
    const res = await fetch(`${base}/api/health`, { headers: { 'X-Forwarded-For': '6.6.6.6' } });
    expect((await res.json()).forwardedFor).toBe('127.0.0.1');
  });

  it('passes WebSocket connections on, both ways', async () => {
    const socket = new WebSocket(`${base.replace('http', 'ws')}/ws?token=abc`);
    const messages = [];
    await new Promise((resolve, reject) => {
      socket.on('message', (m) => {
        messages.push(String(m));
        if (messages.length === 1) socket.send('ping');
        if (messages.length === 2) resolve();
      });
      socket.on('error', reject);
    });
    socket.close();
    expect(messages).toEqual(['hello abc', 'echo ping']);
  });

  it('answers 502 with a clear message when the API is down', async () => {
    const down = createWebServer({ distDir, apiUrl: 'http://127.0.0.1:1' });
    const port = await listen(down);
    const res = await fetch(`http://127.0.0.1:${port}/api/menu`);
    expect(res.status).toBe(502);
    expect((await res.json()).message).toMatch(/not reachable/);
    down.close();
  });
});
