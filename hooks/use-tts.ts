'use client'
import { useCallback, useRef, useState } from 'react'

/**
 * TTS 播放状态
 */
export type TTSStatus = 'idle' | 'loading' | 'playing' | 'paused'

/**
 * useTTS - 封装文字转语音的请求和播放逻辑
 *
 * 功能：
 * - 调用 /api/tts 接口获取音频数据
 * - 使用 Audio 对象播放 mp3
 * - 维护单例播放器，新播放会停止旧的
 * - 暴露 play / pause / stop 方法
 */
export function useTTS() {
  const [status, setStatus] = useState<TTSStatus>('idle')
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  // 停止当前播放
  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
      audioRef.current = null
    }
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    setStatus('idle')
  }, [])

  // 暂停
  const pause = useCallback(() => {
    if (audioRef.current && status === 'playing') {
      audioRef.current.pause()
      setStatus('paused')
    }
  }, [status])

  // 恢复播放
  const resume = useCallback(() => {
    if (audioRef.current && status === 'paused') {
      audioRef.current.play()
      setStatus('playing')
    }
  }, [status])

  // 播放指定文本
  const play = useCallback(async (text: string) => {
    // 先停止当前的
    stop()

    if (!text || text.trim().length === 0) { return }

    const controller = new AbortController()
    abortRef.current = controller

    setStatus('loading')

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      })

      if (!response.ok) {
        console.error('TTS 请求失败:', response.status)
        setStatus('idle')
        return
      }

      const data = await response.json()

      if (!data.audio) {
        console.error('TTS 返回数据无 audio 字段')
        setStatus('idle')
        return
      }

      // 解码 base64 音频并播放
      const audioSrc = `data:audio/mp3;base64,${data.audio}`
      const audio = new Audio(audioSrc)
      audioRef.current = audio

      audio.addEventListener('ended', () => {
        setStatus('idle')
        audioRef.current = null
      })

      audio.addEventListener('error', () => {
        console.error('音频播放失败')
        setStatus('idle')
        audioRef.current = null
      })

      await audio.play()
      setStatus('playing')
    }
    catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('TTS 播放出错:', err)
      }
      setStatus('idle')
    }
  }, [stop])

  return {
    status,
    play,
    pause,
    resume,
    stop,
  }
}
