/* WHO 生长标准百分位参考线（男孩，按月龄粗锚点；移植自设计稿 data.js）。
   用于在成长曲线上叠加 P15–P85 区间带 + P50 中位线。 */
import type { GrowthMetric } from '@/lib/types'

export interface WhoBand {
  p15: number[]
  p50: number[]
  p85: number[]
}

export const WHO: Record<GrowthMetric, WhoBand> = {
  height: {
    p50: [49.9, 57.1, 62.1, 67.6, 72.0, 75.7, 79.1, 82.3, 85.1, 87.8, 90.4, 91.9],
    p15: [48.0, 55.0, 59.9, 65.2, 69.4, 72.9, 76.0, 78.9, 81.4, 83.9, 86.2, 87.6],
    p85: [51.8, 59.3, 64.3, 70.1, 74.7, 78.6, 82.1, 85.7, 88.8, 91.7, 94.6, 96.2],
  },
  weight: {
    p50: [3.3, 5.6, 7.0, 7.9, 8.9, 9.6, 10.3, 10.9, 11.5, 12.2, 12.7, 13.3],
    p15: [2.9, 4.9, 6.2, 7.1, 7.9, 8.5, 9.1, 9.6, 10.1, 10.7, 11.1, 11.6],
    p85: [3.9, 6.3, 7.9, 8.8, 9.9, 10.7, 11.4, 12.1, 12.8, 13.6, 14.2, 14.9],
  },
  head: {
    p50: [34.5, 38.3, 41.0, 43.3, 45.2, 46.1, 47.4, 48.4, 49.1],
    p15: [33.2, 37.0, 39.7, 41.9, 43.8, 44.7, 46.0, 46.9, 47.6],
    p85: [35.7, 39.5, 42.3, 44.6, 46.6, 47.5, 48.9, 49.9, 50.7],
  },
}

export const WHO_AGES: Record<GrowthMetric, number[]> = {
  height: [0, 2, 4, 6, 9, 12, 15, 18, 21, 24, 27, 28],
  weight: [0, 2, 4, 6, 9, 12, 15, 18, 21, 24, 27, 28],
  head: [0, 2, 4, 6, 9, 12, 18, 24, 28],
}

export const METRIC_META: Record<GrowthMetric, { label: string; unit: string; color: string }> = {
  height: { label: '身高', unit: 'cm', color: 'var(--primary)' },
  weight: { label: '体重', unit: 'kg', color: 'var(--warning)' },
  head: { label: '头围', unit: 'cm', color: 'var(--danger)' },
}
