/* 语音录制：MediaRecorder 录音 → 生成 File 交给上层直传 OSS（上层负责 upload/confirm）。
   录音需要安全上下文（HTTPS 且证书受信，或 localhost）；不可用/被拒时给出内联提示，
   上层始终保留「选择音频文件」兜底入口。 */
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'

/** 按浏览器支持度挑选录音容器格式。优先 mp4/aac（跨端可播，iOS 也支持），
 *  仅当不支持时回落 webm/opus（Chrome/Firefox）。这样 Safari 录出的音频在各端都能播。 */
function pickMimeType(): string | undefined {
  const candidates = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm']
  return candidates.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t))
}

function extOfMime(mime: string): string {
  if (mime.includes('mp4')) return 'm4a'
  if (mime.includes('aac')) return 'aac'
  if (mime.includes('ogg')) return 'ogg'
  return 'webm'
}

function fmtSec(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function VoiceRecorder({
  onRecorded,
  disabled,
}: {
  /** 录音结束后回调；上层拿到 File 走直传。 */
  onRecorded: (file: File) => void
  disabled?: boolean
}) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [err, setErr] = useState<string | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const canRecord =
    typeof window !== 'undefined' && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && !!window.MediaRecorder

  // 卸载兜底：停录音、放麦克风、清计时器（正常停止路径在 stop() 里做）
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      const rec = recorderRef.current
      if (rec && rec.state !== 'inactive') {
        rec.onstop = null // 卸载后不再产出文件
        rec.stop()
        rec.stream.getTracks().forEach((t) => t.stop())
      }
    }
  }, [])

  const start = async () => {
    setErr(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = pickMimeType()
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const mime = rec.mimeType || mimeType || 'audio/webm'
        const blob = new Blob(chunks, { type: mime })
        if (blob.size > 0) {
          onRecorded(new File([blob], `voice-${Date.now()}.${extOfMime(mime)}`, { type: mime }))
        }
      }
      recorderRef.current = rec
      rec.start()
      setSeconds(0)
      setRecording(true)
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch {
      setErr('无法访问麦克风：请检查浏览器权限，或改用下方「选择音频文件」')
    }
  }

  const stop = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    setRecording(false)
    const rec = recorderRef.current
    if (rec && rec.state !== 'inactive') rec.stop()
    recorderRef.current = null
  }

  if (!canRecord) {
    return (
      <div className="faint" style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Icon name="mic" size={14} /> 当前环境不支持在线录音（需 HTTPS 且证书受信），请用下方「选择音频文件」上传
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {recording ? (
          <Button danger onClick={stop} icon={<Icon name="check" size={15} />}>
            结束录音
          </Button>
        ) : (
          <Button onClick={() => void start()} disabled={disabled} icon={<Icon name="mic" size={15} />}>
            开始录音
          </Button>
        )}
        {recording && (
          <span className="num" style={{ fontSize: 13, color: 'var(--danger, #FF3A5C)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{ width: 8, height: 8, borderRadius: '50%', background: 'currentColor' }}
            />
            录音中 {fmtSec(seconds)}
          </span>
        )}
      </div>
      {err && (
        <div className="faint" style={{ fontSize: 12, marginTop: 6, color: '#a33' }}>
          {err}
        </div>
      )}
    </div>
  )
}
