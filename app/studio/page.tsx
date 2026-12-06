async function playSceneWavIntoStream(
  audioDataUrl: string | null | undefined,
  audioCtx: AudioContext | null,
  audioDest: MediaStreamAudioDestinationNode | null
): Promise<void> {
  if (!audioDataUrl || !audioDataUrl.startsWith("data:audio/")) return;

  await new Promise<void>((resolve) => {
    try {
      const audioEl = new Audio(audioDataUrl);
      audioEl.volume = 1.0;

      if (audioCtx && audioDest) {
        const src = audioCtx.createMediaElementSource(audioEl);
        src.connect(audioDest);
        src.connect(audioCtx.destination);
      }

      const timer = setTimeout(() => resolve(), 7500);
      audioEl.onended = () => {
        clearTimeout(timer);
        resolve();
      };
      audioEl.onerror = () => {
        clearTimeout(timer);
        resolve();
      };
      audioEl.play().catch(() => {
        clearTimeout(timer);
        resolve();
      });
    } catch {
      resolve();
    }
  });
}
