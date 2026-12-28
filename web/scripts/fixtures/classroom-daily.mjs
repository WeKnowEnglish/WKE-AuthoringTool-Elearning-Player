// Synthetic Daily adapter for the opt-in local real-shell fixture. No devices,
// accounts, hosted rooms or credentials. Only the existing Daily interface is mocked.
export default { createCallObject() {
  const role = new URLSearchParams(location.search).get('role') || 'teacher';
  const other = role === 'teacher' ? 'student' : 'teacher';
  const uid = r => r === 'teacher' ? '10000000-0000-4000-8000-000000000001' : '50000000-0000-4000-8000-000000000001';
  const tracks = () => ({ audio: {state:'off'}, video: {state:'off'}, screenVideo: {state:'off'}, screenAudio: {state:'off'} });
  const roster = {
    [role]: {session_id:role,local:true,user_id:uid(role),user_name:`Synthetic ${role}`,tracks:tracks()},
    [other]: {session_id:other,local:false,user_id:uid(other),user_name:`Synthetic ${other}`,tracks:tracks()},
  };
  const events = new Map(), channel = new BroadcastChannel('synthetic-classroom-media');
  let destroyed = false;
  const emit = (name, value = {}) => events.get(name)?.forEach(callback => callback(value));
  const instance = {
    on(name, callback) { if(!events.has(name))events.set(name,new Set());events.get(name).add(callback);return instance; },
    off(name, callback) { events.get(name)?.delete(callback);return instance; },
    async join() { emit('joined-meeting'); },
    async destroy() { destroyed=true;channel.close(); },
    async leave() { emit('left-meeting'); },
    isDestroyed() { return destroyed; }, participants() { return roster; },
    setLocalAudio() { emit('participant-updated'); }, setLocalVideo() { emit('participant-updated'); },
    async enumerateDevices() { return {devices:[]}; }, async getInputDevices() { return {camera:{deviceId:''},mic:{deviceId:''},speaker:{deviceId:''}}; },
    async setInputDevicesAsync() {}, async setOutputDeviceAsync() {},
    startScreenShare() {
      const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
      const context=canvas.getContext('2d');context.fillStyle='#e8f2ef';context.fillRect(0,0,960,540);context.fillStyle='#163e3b';context.font='32px sans-serif';context.fillText('Synthetic shared screen',80,150);
      const track=canvas.captureStream(1).getVideoTracks()[0];roster[role].tracks.screenVideo={state:'playable',track,persistentTrack:track};roster[role].screen=true;emit('local-screen-share-started');emit('participant-updated');
    },
    stopScreenShare() { roster[role].tracks.screenVideo.track?.stop();roster[role].tracks.screenVideo={state:'off'};roster[role].screen=false;emit('local-screen-share-stopped');emit('participant-updated'); },
    sendAppMessage(data,to) { channel.postMessage({fromId:role,data,to}); },
  };
  channel.onmessage = event => { if (!event.data.to || event.data.to === role) emit('app-message',event.data); };
  return instance;
} };
