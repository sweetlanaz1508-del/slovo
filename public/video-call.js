/**
 * Browser-side peer-to-peer video call for SLOVO.
 * The caller must provide the room ID returned by the teacher/student API routes.
 * No media is sent through the SLOVO server; the server carries SDP/ICE signalling only.
 */
export class SlovoVideoCall extends EventTarget {
  constructor({
    role,
    roomId,
    basePath = '/api/video',
    studentBasePath = '/api/student/video',
    iceServers = [],
    pollIntervalMs = 700,
    fetchImpl = globalThis.fetch?.bind(globalThis),
    mediaDevices = globalThis.navigator?.mediaDevices,
    peerConnectionClass = globalThis.RTCPeerConnection,
  } = {}) {
    super();
    if (!['teacher', 'student'].includes(role)) throw new TypeError('role must be teacher or student');
    if (!roomId) throw new TypeError('roomId is required');
    if (typeof fetchImpl !== 'function') throw new Error('Fetch API is unavailable');
    if (typeof peerConnectionClass !== 'function') throw new Error('WebRTC is not supported by this browser');
    this.role = role;
    this.roomId = roomId;
    this.basePath = role === 'teacher' ? basePath : studentBasePath;
    this.iceServers = iceServers;
    this.pollIntervalMs = Math.max(250, Number(pollIntervalMs) || 700);
    this.fetchImpl = fetchImpl;
    this.mediaDevices = mediaDevices;
    this.PeerConnection = peerConnectionClass;
    this.peer = null;
    this.localStream = null;
    this.running = false;
    this.lastSignalId = 0;
    this.pendingCandidates = [];
    this.pollPromise = null;
  }

  emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }

  async request(path, { method = 'GET', body, signal } = {}) {
    const response = await this.fetchImpl(`${this.basePath}/rooms/${encodeURIComponent(this.roomId)}${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* handled below */ }
    if (!response.ok) throw new Error(data?.error || data?.message || `Video API error (${response.status})`);
    return data;
  }

  assertSecureContext() {
    const hostname = globalThis.location?.hostname || '';
    const localHost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
    if (globalThis.isSecureContext === false && !localHost) {
      throw new Error('Камера и микрофон требуют HTTPS. На телефоне локальный HTTP-адрес SLOVO не подходит.');
    }
  }

  async start({ audio = true, video = true } = {}) {
    if (this.running) return this;
    this.assertSecureContext();
    if (!this.mediaDevices?.getUserMedia) throw new Error('Браузер не предоставляет доступ к камере и микрофону');

    this.localStream = await this.mediaDevices.getUserMedia({ audio, video });
    try {
      if (this.role === 'student') await this.request('/join', { method: 'POST', body: {} });
      this.peer = new this.PeerConnection({ iceServers: this.iceServers });
      for (const track of this.localStream.getTracks()) this.peer.addTrack(track, this.localStream);

      this.peer.ontrack = (event) => this.emit('remote-track', {
        streams: event.streams,
        track: event.track,
      });
      this.peer.onconnectionstatechange = () => this.emit('connection-state', this.peer?.connectionState);
      this.peer.onicecandidate = (event) => {
        if (event.candidate) {
          this.sendSignal('ice-candidate', event.candidate.toJSON?.() || event.candidate)
            .catch((error) => this.emit('error', error));
        }
      };

      this.running = true;
      this.pollPromise = this.pollLoop();
      if (this.role === 'teacher') {
        const offer = await this.peer.createOffer();
        await this.peer.setLocalDescription(offer);
        await this.sendSignal('offer', this.peer.localDescription.toJSON?.() || this.peer.localDescription);
      }
      this.emit('started', { role: this.role, roomId: this.roomId });
      return this;
    } catch (error) {
      await this.releaseMedia();
      throw error;
    }
  }

  async sendSignal(type, payload) {
    if (!this.running && type !== 'hangup') return;
    await this.request('/signals', { method: 'POST', body: { type, payload } });
  }

  async pollLoop() {
    while (this.running) {
      try {
        const result = await this.request(`/signals?after=${this.lastSignalId}`);
        for (const message of result?.signals || []) {
          this.lastSignalId = Math.max(this.lastSignalId, Number(message.id) || 0);
          await this.handleSignal(message);
        }
        if (!this.running) break;
      } catch (error) {
        if (this.running) this.emit('error', error);
      }
      await new Promise((resolve) => setTimeout(resolve, this.pollIntervalMs));
    }
  }

  async flushCandidates() {
    if (!this.peer?.remoteDescription) return;
    const pending = this.pendingCandidates.splice(0);
    for (const candidate of pending) await this.peer.addIceCandidate(candidate);
  }

  async handleSignal(message) {
    const { type, payload } = message;
    if (type === 'hangup') {
      this.emit('remote-hangup', payload);
      await this.releaseMedia();
      return;
    }
    if (type === 'offer' && this.role === 'student') {
      await this.peer.setRemoteDescription(payload);
      await this.flushCandidates();
      const answer = await this.peer.createAnswer();
      await this.peer.setLocalDescription(answer);
      await this.sendSignal('answer', this.peer.localDescription.toJSON?.() || this.peer.localDescription);
      return;
    }
    if (type === 'answer' && this.role === 'teacher') {
      await this.peer.setRemoteDescription(payload);
      await this.flushCandidates();
      return;
    }
    if (type === 'ice-candidate') {
      if (this.peer?.remoteDescription) await this.peer.addIceCandidate(payload);
      else this.pendingCandidates.push(payload);
    }
  }

  async releaseMedia() {
    this.running = false;
    if (this.peer) {
      this.peer.ontrack = null;
      this.peer.onicecandidate = null;
      this.peer.close();
      this.peer = null;
    }
    for (const track of this.localStream?.getTracks?.() || []) track.stop();
    this.localStream = null;
    this.pendingCandidates = [];
  }

  async stop() {
    if (!this.running) return;
    try {
      await this.request(this.role === 'teacher' ? '/close' : '/leave', { method: 'POST', body: {} });
    } catch (error) {
      this.emit('error', error);
    }
    await this.releaseMedia();
    this.emit('stopped', { roomId: this.roomId });
  }
}
