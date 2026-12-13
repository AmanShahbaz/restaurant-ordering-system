// Shared set-up for the integration tests. They use a separate database
// (spice_route_test), so they never touch your real data.
import http from 'node:http';
import mongoose from 'mongoose';
import request from 'supertest';
import { WebSocket } from 'ws';
import { createApp } from '../src/app.js';
import { RealtimeServer } from '../src/realtime/RealtimeServer.js';
import { seedIfEmpty } from '../src/seed.js';

const TEST_DB = process.env.MONGO_URL_TEST || 'mongodb://127.0.0.1:27017/spice_route_test';

export async function startTestServer() {
  await mongoose.connect(TEST_DB);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
  await seedIfEmpty();

  const server = http.createServer(createApp());
  const realtime = new RealtimeServer(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    http: request(server),
    wsUrl: `ws://127.0.0.1:${port}/ws`,
    async stop() {
      realtime.close();
      await new Promise((resolve) => server.close(resolve));
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    },
  };
}

export async function loginAs(http, name) {
  const res = await http.post('/api/auth/login').send({ email: `${name}@demo.com`, password: `${name}123` });
  return { token: res.body.token, user: res.body.user, auth: { Authorization: `Bearer ${res.body.token}` } };
}

export async function findDish(http, name) {
  const { body } = await http.get('/api/menu');
  return body.find((dish) => dish.name === name);
}

// A WebSocket client that remembers every message it receives
export async function openSocket(url, token) {
  const socket = new WebSocket(`${url}?token=${token}`);
  const messages = [];
  socket.on('message', (data) => messages.push(JSON.parse(data)));
  const closed = new Promise((resolve) => socket.on('close', resolve));

  async function waitFor(type) {
    for (let i = 0; i < 100; i++) {
      const index = messages.findIndex((m) => m.type === type);
      if (index !== -1) return messages.splice(index, 1)[0].payload;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error(`No "${type}" message arrived`);
  }

  return { socket, messages, closed, waitFor };
}
