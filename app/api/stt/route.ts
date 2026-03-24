import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

/**
 * 二进制协议打包 Header (适配火山引擎开源语音自定义 WS 协议)
 */
function generateHeader(
  messageType = 0b0001,
  specificFlags = 0b0000,
  serialMethod = 0b0001,
  compressionType = 0b0000,
) {
  const header = Buffer.alloc(4)
  header[0] = (0b0001 << 4) | 1 // version 1, header_size 1 (1*4=4 bytes)
  header[1] = (messageType << 4) | specificFlags
  header[2] = (serialMethod << 4) | compressionType
  header[3] = 0x00 // reserved
  return header
}

/**
 * STT(ASR) API 路由 - 通过短语音的 WebSocket (v2) 接口代理实现
 */
export async function POST(request: NextRequest) {
  try {
    const arrayBuffer = await request.arrayBuffer()
    const audioData = Buffer.from(arrayBuffer)

    if (!audioData || audioData.length === 0) {
      return NextResponse.json({ error: '缺少音频数据' }, { status: 400 })
    }

    const appId = process.env.VOLC_STT_APPID || process.env.VOLC_TTS_APPID
    const token = process.env.VOLC_STT_TOKEN || process.env.VOLC_TTS_TOKEN
    const cluster = process.env.VOLC_STT_CLUSTER || 'volcengine_input_common'

    if (!appId || !token) {
      console.error('STT 错误: 环境变量未配置 (appId/token)')
      return NextResponse.json({ error: '未配置火山引擎接口凭证' }, { status: 500 })
    }

    // 强行关闭 ws 的原生 C++ 扩展加载，阻止 Next.js Webpack 提供空对象导致 bufferUtil.mask 报错
    process.env.WS_NO_BUFFER_UTIL = '1'
    process.env.WS_NO_UTF_8_VALIDATE = '1'

    // 通过 eval 绕过 Next.js Webpack 强制打包 native addons
    // eslint-disable-next-line no-eval
    const WS = eval('require("ws")')
    const reqId = crypto.randomUUID()

    return new Promise((resolve) => {
      const wsUrl = 'wss://openspeech.bytedance.com/api/v2/asr'
      const ws = new WS(wsUrl, {
        headers: {
          Authorization: `Bearer; ${token}`,
        },
      })

      let finalResult = ''
      let isResolved = false

      const safeResolve = (data: any, status = 200) => {
        if (!isResolved) {
          isResolved = true
          resolve(NextResponse.json(data, { status }))
        }
      }

      ws.on('open', () => {
        // 1. 构造 Full Client Request
        const requestJson = {
          app: {
            appid: appId,
            cluster,
            token,
          },
          user: {
            uid: 'web_user',
          },
          request: {
            reqid: reqId,
            nbest: 1,
            workflow: 'audio_in,resample,partition,vad,fe,decode,itn,nlu_punctuate',
            show_language: false,
            show_utterances: false,
            result_type: 'full',
            sequence: 1,
          },
          audio: {
            format: 'wav',
            rate: 16000,
            bits: 16,
            channel: 1,
            codec: 'raw',
          },
        }

        const payloadBytes = Buffer.from(JSON.stringify(requestJson), 'utf-8')
        const header = generateHeader(0b0001, 0b0000, 0b0001, 0b0000)
        const sizeBuf = Buffer.alloc(4)
        sizeBuf.writeInt32BE(payloadBytes.length, 0)

        const fullRequest = Buffer.concat([header, sizeBuf, payloadBytes])
        ws.send(fullRequest)

        // 2. 切片发送 Audio Data
        const chunkSize = 16000
        let offset = 0
        while (offset < audioData.length) {
          const chunk = audioData.subarray(offset, Math.min(offset + chunkSize, audioData.length))
          offset += chunkSize
          const isLast = offset >= audioData.length

          const flags = isLast ? 0b0010 : 0b0000
          const audioHeader = generateHeader(0b0010, flags, 0b0000, 0b0000)
          const aSizeBuf = Buffer.alloc(4)
          aSizeBuf.writeInt32BE(chunk.length, 0)

          ws.send(Buffer.concat([audioHeader, aSizeBuf, chunk]))
        }
      })

      ws.on('message', (data: Buffer) => {
        const headerSize = data[0] & 0x0F
        const messageType = data[1] >> 4
        const serializationMethod = data[2] >> 4

        const SERVER_FULL_RESPONSE = 0b1001
        const SERVER_ERROR_RESPONSE = 0b1111

        const payloadOffset = headerSize * 4

        if (messageType === SERVER_FULL_RESPONSE) {
          const payloadSize = data.readInt32BE(payloadOffset)
          const payloadMsg = data.subarray(payloadOffset + 4, payloadOffset + 4 + payloadSize)

          if (serializationMethod === 0b0001) { // JSON
            try {
              const resData = JSON.parse(payloadMsg.toString('utf-8'))
              if (resData.code === 1000) {
                const text = resData.result?.[0]?.text || ''
                if (text) {
                  finalResult = text
                }

                // sequence 小于 0 代表这是最后一块数据了，可以主动断开连接返回给前端了
                if (resData.sequence < 0) {
                  console.log('STT 识别成功:', finalResult)
                  safeResolve({ text: finalResult })
                  ws.close()
                }
              }
              else {
                console.error('Volcengine WS Error Payload:', resData)
                safeResolve({ error: resData.message || '识别失败' }, 502)
                ws.close()
              }
            }
            catch (err) {
              console.error('Failed to parse JSON response:', err)
            }
          }
        }
        else if (messageType === SERVER_ERROR_RESPONSE) {
          const errorCode = data.readInt32BE(payloadOffset)
          const payloadSize = data.readInt32BE(payloadOffset + 4)
          const errMsg = data.subarray(payloadOffset + 8, payloadOffset + 8 + payloadSize).toString('utf-8')
          console.error(`Volcengine Server Error Code ${errorCode}: ${errMsg}`)
          safeResolve({ error: errMsg }, 502)
          ws.close()
        }
      })

      ws.on('close', () => {
        safeResolve({ text: finalResult })
      })

      ws.on('error', (err: any) => {
        console.error('WebSocket connection error:', err)
        safeResolve({ error: 'WebSocket 连接火山引擎失败' }, 502)
      })
    })
  }
  catch (error: any) {
    console.error('STT API 内部错误:', error)
    return NextResponse.json({ error: error.message || '服务器内部错误' }, { status: 500 })
  }
}
