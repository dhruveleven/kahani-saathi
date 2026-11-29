// Microphone helpers around the browser's speech recognition:
// - measures the room's noise floor before the child speaks (orange ring + "come closer")
// - drives the listening ring from real mic levels
// - records the child's voice so saved stories can replay it (where the phone allows
//   recognition and recording to share the mic)

export const MIC = {
  CALIBRATE_MS: 350,  // measure the room before the child starts
  NOISY_FLOOR: 0.03,  // RMS above which the room counts as noisy (TV, siblings, traffic)
};

let ctx = null;

/** Must be called from a user gesture the first time (autoplay policy). */
export async function unlockAudio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  // iOS leaves the context 'interrupted' after dictation; resume() can then hang until a tap.
  if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 1000))]);
  return ctx;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Open the mic and measure how loud the room is.
 * @returns {Promise<{floor:number, noisy:boolean, level:()=>number, startRecording:()=>void, stopRecording:()=>Promise<Blob|null>, close:()=>void}>}
 */
export async function openMic() {
  await unlockAudio();
  if (ctx.state !== 'running') throw new Error(`audio ${ctx.state}`); // iOS 'interrupted': don't hang
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);

  const level = () => {
    analyser.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / buf.length);
  };

  // Calibrate: median level over the first few hundred ms.
  const samples = [];
  const t0 = performance.now();
  while (performance.now() - t0 < MIC.CALIBRATE_MS) {
    samples.push(level());
    await sleep(25);
  }
  samples.sort((a, b) => a - b);
  const floor = samples[Math.floor(samples.length / 2)] || 0;

  let recorder = null;
  let chunks = [];

  return {
    floor,
    noisy: floor > MIC.NOISY_FLOOR,
    level,
    startRecording() {
      if (!window.MediaRecorder) return;
      try {
        recorder = new MediaRecorder(stream);
        chunks = [];
        recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        recorder.start();
      } catch {
        recorder = null;
      }
    },
    stopRecording() {
      return new Promise((resolve) => {
        if (!recorder || recorder.state === 'inactive') return resolve(null);
        recorder.onstop = () => resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null);
        recorder.stop();
      });
    },
    close() {
      try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch {}
      try { source.disconnect(); } catch {}
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
