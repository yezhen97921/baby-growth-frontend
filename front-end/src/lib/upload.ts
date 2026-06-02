/* 媒体直传 hook：POST /api/upload/sts → ali-oss 直传 OSS → 返回 storageKey。
   正文/日记只引用 storageKey，签名 URL 由后端读取时下发（见产品文档 6.1）。 */
import { useCallback, useState } from 'react'
import { api } from './api'

interface StsCredentials {
  accessKeyId: string
  accessKeySecret: string
  securityToken: string
  expiration: string
}

interface StsResponse {
  storageKey: string
  credentials: StsCredentials
  uploadHost: string
}

type OwnerType = 'diary' | 'milestone' | 'growth' | 'plan_task'

/** 从 uploadHost(https://{bucket}.{region}.aliyuncs.com) 解析 bucket / region。 */
function parseHost(host: string): { bucket: string; region: string } {
  const m = host.replace(/^https?:\/\//, '').match(/^([^.]+)\.([^.]+)\.aliyuncs\.com/)
  if (!m) throw new Error('无法解析 OSS uploadHost')
  return { bucket: m[1], region: m[2] }
}

function extOf(file: File): string {
  const parts = file.name.split('.')
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : 'bin'
}

export interface UploadResult {
  storageKey: string
  type: 'image' | 'video' | 'audio'
}

function mediaTypeOf(file: File): UploadResult['type'] {
  if (file.type.startsWith('video/')) return 'video'
  if (file.type.startsWith('audio/')) return 'audio'
  return 'image'
}

export function useUpload(babyId: string, ownerType: OwnerType = 'diary') {
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = useCallback(
    async (file: File): Promise<UploadResult> => {
      setUploading(true)
      setError(null)
      setProgress(0)
      try {
        const sts = await api.post<StsResponse>('/upload/sts', {
          babyId,
          ext: extOf(file),
          ownerType,
        })
        const { bucket, region } = parseHost(sts.uploadHost)
        // 按需加载 ali-oss，避免进主包（只有真正上传时才拉取）
        const OSS = (await import('ali-oss')).default
        const client = new OSS({
          region: `oss-${region.replace(/^oss-/, '')}`,
          bucket,
          accessKeyId: sts.credentials.accessKeyId,
          accessKeySecret: sts.credentials.accessKeySecret,
          stsToken: sts.credentials.securityToken,
          secure: true,
        })
        await client.multipartUpload(sts.storageKey, file, {
          progress: (p: number) => setProgress(Math.round(p * 100)),
        })
        // 直传完成后必须确认落库：后端据此建 Media 记录并下发签名 URL。
        // 日记/里程碑创建按 storageKey 关联媒体，未确认会被后端判为「未确认媒体」而 422。
        await api.post('/media/confirm', {
          babyId,
          storageKey: sts.storageKey,
          type: mediaTypeOf(file),
          ownerType,
        })
        return { storageKey: sts.storageKey, type: mediaTypeOf(file) }
      } catch (e) {
        const msg = e instanceof Error ? e.message : '上传失败'
        setError(msg)
        throw e
      } finally {
        setUploading(false)
      }
    },
    [babyId, ownerType],
  )

  return { upload, progress, uploading, error }
}
