export class AudioRecorder {
  private audioContext: AudioContext | null = null
  private mediaStream: MediaStream | null = null
  private processor: ScriptProcessorNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private audioData: Float32Array[] = []
  private recording: boolean = false

  async start() {
    this.audioData = []
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    })
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 16000,
    })
    this.source = this.audioContext.createMediaStreamSource(this.mediaStream)

    // Use ScriptProcessorNode (deprecated but widely supported and simplest for PCM capture)
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1)

    this.processor.onaudioprocess = (e) => {
      if (!this.recording) { return }
      const inputData = e.inputBuffer.getChannelData(0)
      this.audioData.push(new Float32Array(inputData))
    }

    this.recording = true
    this.source.connect(this.processor)

    // Connect to a muted GainNode to keep the script processor active without causing an echo/feedback loop
    const gainNode = this.audioContext.createGain()
    gainNode.gain.value = 0
    this.processor.connect(gainNode)
    gainNode.connect(this.audioContext.destination)
  }

  async stop(): Promise<Blob> {
    this.recording = false

    if (this.processor && this.source && this.audioContext) {
      this.source.disconnect(this.processor)
      this.processor.disconnect()
      this.processor = null
      this.source = null
      if (this.audioContext.state !== 'closed') {
        await this.audioContext.close()
      }
    }

    const sampleRate = this.audioContext?.sampleRate || 48000
    this.audioContext = null

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop())
      this.mediaStream = null
    }

    return this.exportWav(sampleRate)
  }

  private exportWav(originalSampleRate: number): Blob {
    // 1. Merge all float32arrays
    const totalLength = this.audioData.reduce((acc, val) => acc + val.length, 0)
    const result = new Float32Array(totalLength)
    let offset = 0
    for (let i = 0; i < this.audioData.length; i++) {
      result.set(this.audioData[i], offset)
      offset += this.audioData[i].length
    }

    // 2. Downsample to 16000Hz safely
    const targetSampleRate = 16000
    const ratio = originalSampleRate / targetSampleRate
    const downsampledLength = Math.round(totalLength / ratio)
    const downsampled = new Float32Array(downsampledLength)
    for (let i = 0; i < downsampledLength; i++) {
      let idx = Math.floor(i * ratio)
      if (idx >= totalLength) { idx = totalLength - 1 }
      downsampled[i] = result[idx]
    }

    // 3. Convert Float32 to Int16 with a 3x Volume Boost to defeat strict VAD silent thresholds
    const int16Data = new Int16Array(downsampledLength)
    for (let i = 0; i < downsampledLength; i++) {
      let s = downsampled[i] * 3.0 // 提升300%音量
      s = Math.max(-1, Math.min(1, s))
      int16Data[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
    }

    // 4. Encode to WAV
    const buffer = new ArrayBuffer(44 + int16Data.length * 2)
    const view = new DataView(buffer)

    const writeString = (view: DataView, offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i))
      }
    }

    writeString(view, 0, 'RIFF')
    view.setUint32(4, 36 + int16Data.length * 2, true)
    writeString(view, 8, 'WAVE')
    writeString(view, 12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true) // PCM Format
    view.setUint16(22, 1, true) // Mono channel
    view.setUint32(24, targetSampleRate, true) // Sample Rate
    view.setUint32(28, targetSampleRate * 2, true) // Byte Rate
    view.setUint16(32, 2, true) // Block Align
    view.setUint16(34, 16, true) // Bits per sample
    writeString(view, 36, 'data')
    view.setUint32(40, int16Data.length * 2, true)

    const int16View = new Int16Array(buffer, 44)
    for (let i = 0; i < int16Data.length; i++) {
      int16View[i] = int16Data[i]
    }

    return new Blob([buffer], { type: 'audio/wav' })
  }
}
