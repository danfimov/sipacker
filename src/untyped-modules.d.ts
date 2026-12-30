declare module 'checkerboardjs' {
  export default function drawPattern(canvas: HTMLCanvasElement): void
}

declare module 'waveformer' {
  export default function generatePeaks(
    samples: number,
    urlOrAudioBuffer: string | ArrayBuffer
  ): Promise<number[]>
}

declare module 'xml-escape' {
  export default function xmlescape(text: string): string
  export default function xmlescape(text: string | undefined): string | undefined
}
