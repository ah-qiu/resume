import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'

/**
 * TTS API 路由 - 代理调用火山引擎语音合成 V1 HTTP 接口
 * 前端发送文本，服务端调用火山引擎返回音频 base64
 */
export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: '缺少 text 参数' }, { status: 400 })
    }

    const appId = process.env.VOLC_TTS_APPID
    const token = process.env.VOLC_TTS_TOKEN
    const voiceType = process.env.VOLC_TTS_VOICE_TYPE || 'zh_female_tianmeixiaoyuan_moon_bigtts'

    console.log('DEBUG TTS - appId exists:', !!appId, 'token exists:', !!token)

    if (!appId || !token) {
      console.error('TTS 错误: 环境变量未配置 (appId/token)')
      return NextResponse.json({ error: '未配置火山引擎 TTS 凭证' }, { status: 500 })
    }

    // 截取前 800 字避免超过 V1 接口限制
    const truncatedText = text.length > 800 ? text.slice(0, 800) : text

    const reqId = uuidv4()

    const volcResponse = await fetch('https://openspeech.bytedance.com/api/v1/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer;${token}`,
        'Resource-Id': 'volc.service_type.10029',
      },
      body: JSON.stringify({
        app: {
          appid: appId,
          token: 'access_token',
          cluster: 'volcano_tts',
        },
        user: {
          uid: 'web_user',
        },
        audio: {
          voice_type: voiceType,
          encoding: 'mp3',
          speed_ratio: 1.0,
        },
        request: {
          reqid: reqId,
          text: truncatedText,
          operation: 'query',
        },
      }),
    })

    if (!volcResponse.ok) {
      const errorText = await volcResponse.text()
      console.error('火山 TTS 调用失败:', errorText)
      return NextResponse.json({ error: '语音合成失败' }, { status: 502 })
    }

    const volcData = await volcResponse.json()

    if (volcData.code !== 3000) {
      console.error('火山 TTS 返回错误:', volcData)
      return NextResponse.json({ error: volcData.message || '语音合成失败' }, { status: 502 })
    }

    // 返回 base64 编码的音频数据
    return NextResponse.json({
      audio: volcData.data,
      truncated: text.length > 800,
    })
  }
  catch (error) {
    console.error('TTS API 错误:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
