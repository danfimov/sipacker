declare module 'checkerboardjs' {
  export default function drawPattern(canvas: HTMLCanvasElement): void
}

declare module 'waveformer' {
  export default function generatePeaks(
    samples: number,
    urlOrAudioBuffer: string | ArrayBuffer
  ): Promise<number[]>
}
