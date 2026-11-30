// Browser client contract checks with mocked camera, RTCPeerConnection and fetch.
import assert from 'node:assert/strict';
import { SlovoVideoCall } from '../public/video-call.js';

class FakePeerConnection {
  constructor(config) {
    this.config = config;
    this.connectionState = 'new';
    this.remoteDescription = null;
    this.localDescription = null;
    this.tracks = [];
  }
  addTrack(track, stream) { this.tracks.push({ track, stream }); }
  async createOffer() { return { type: 'offer', sdp: 'fake-offer' }; }
  async createAnswer() { return { type: 'answer', sdp: 'fake-answer' }; }
  async setLocalDescription(description) { this.localDescription = { ...description, toJSON() { return { type: this.type, sdp: this.sdp }; } }; }
  async setRemoteDescription(description) { this.remoteDescription = description; }
  async addIceCandidate(candidate) { this.lastCandidate = candidate; }
  close() { this.connectionState = 'closed'; }
}

const tracks = [{ stopped: false, stop() { this.stopped = true; } }];
const stream = { getTracks: () => tracks };
const calls = [];
const fetchImpl = async (url, options = {}) => {
  calls.push({ url, method: options.method || 'GET', body: options.body ? JSON.parse(options.body) : undefined });
  return { ok: true, status: 200, text: async () => JSON.stringify({ signals: [] }) };
};
const call = new SlovoVideoCall({
  role: 'teacher', roomId: 'room-test', fetchImpl,
  mediaDevices: { getUserMedia: async () => stream },
  peerConnectionClass: FakePeerConnection,
  iceServers: [{ urls: 'stun:example.invalid:3478' }],
  pollIntervalMs: 250,
});
await call.start();
assert.equal(call.peer.config.iceServers[0].urls, 'stun:example.invalid:3478');
assert.equal(call.peer.tracks.length, 1);
assert.ok(calls.some((entry) => entry.method === 'POST' && entry.url.endsWith('/signals') && entry.body.type === 'offer'));
await call.stop();
assert.equal(tracks[0].stopped, true);
assert.ok(calls.some((entry) => entry.url.endsWith('/close')));
console.log('  ✓ преподаватель получает медиапоток, отправляет offer и останавливает вызов');

const studentCalls = [];
let deliveredOffer = false;
const studentFetch = async (url, options = {}) => {
  studentCalls.push({ url, method: options.method || 'GET', body: options.body ? JSON.parse(options.body) : undefined });
  let data = {};
  if ((options.method || 'GET') === 'GET' && url.includes('/signals')) {
    if (!deliveredOffer) {
      deliveredOffer = true;
      data = { signals: [{ id: 1, senderRole: 'teacher', type: 'offer', payload: { type: 'offer', sdp: 'remote-offer' } }] };
    } else data = { signals: [] };
  }
  return { ok: true, status: 200, text: async () => JSON.stringify(data) };
};
const student = new SlovoVideoCall({
  role: 'student', roomId: 'room-test', fetchImpl: studentFetch,
  mediaDevices: { getUserMedia: async () => stream },
  peerConnectionClass: FakePeerConnection,
  pollIntervalMs: 250,
});
await student.start();
await new Promise((resolve) => setTimeout(resolve, 30));
assert.deepEqual(student.peer.remoteDescription, { type: 'offer', sdp: 'remote-offer' });
assert.ok(studentCalls.some((entry) => entry.url.endsWith('/join')));
assert.ok(studentCalls.some((entry) => entry.method === 'POST' && entry.url.endsWith('/signals') && entry.body.type === 'answer'));
await student.stop();
console.log('  ✓ ученик входит в комнату, принимает offer и отправляет answer');

console.log('\nИТОГ: успешно 2, ошибок 0');
