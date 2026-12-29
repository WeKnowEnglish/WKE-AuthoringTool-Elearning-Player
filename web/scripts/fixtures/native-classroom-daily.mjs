// Implements the SDK boundary only. No camera/mic, provider or remote media.
const daily = { createCallObject() {
  const id = document.cookie.match(/fixture_id=([a-z0-9-]+)/)?.[1] || 'teacher';
  const handlers = new Map(); let destroyed = false, state = 'new';
  const tracks = { audio: { state: 'off' }, video: { state: 'off' }, screenVideo: { state: 'off' }, screenAudio: { state: 'off' } };
  const local = { local: true, session_id: id, user_id: id, user_name: id, tracks };
  const emit = (name, data = {}) => handlers.get(name)?.forEach(fn => fn(data));
  const call = {
    on(name, fn) { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(fn); return call; },
    off(name, fn) { handlers.get(name)?.delete(fn); return call; },
    participants: () => ({ local }), meetingState: () => state, isDestroyed: () => destroyed,
    async join() { state = 'joined-meeting'; emit('joined-meeting'); },
    async destroy() { destroyed = true; state = 'left-meeting'; },
    async leave() { state = 'left-meeting'; emit('left-meeting'); },
    setLocalAudio() {}, setLocalVideo() {}, sendAppMessage() {},
    async enumerateDevices() { return { devices: [] }; },
    async getInputDevices() { return { camera: {}, mic: {}, speaker: {} }; },
    async setInputDevicesAsync() {}, async setOutputDeviceAsync() {},
    startScreenShare() { emit('local-screen-share-started'); }, stopScreenShare() { emit('local-screen-share-stopped'); },
  };
  return call;
} };
export default daily;
