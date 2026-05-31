/* 写给未来的信 API。本质是带 unlock_at 的日记；后端只在已解锁时返回正文。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Letter } from '@/lib/types'

export interface LetterOccasion {
  key: string
  label: string
  date: string
  age: string
}

export const LETTER_OCCASIONS: LetterOccasion[] = [
  { key: 'school', label: '上学那天', date: '2030-09-01', age: '约 6 岁' },
  { key: 'ten', label: '10 岁生日', date: '2034-01-15', age: '10 岁' },
  { key: 'adult', label: '18 岁成人', date: '2042-01-15', age: '18 岁' },
  { key: 'wedding', label: '结婚那天', date: '2050-01-01', age: '由你决定' },
]

export function useLetters(babyId: string | undefined) {
  return useQuery({
    queryKey: ['letters', babyId],
    queryFn: () => api.get<Letter[]>(`/letters?babyId=${babyId}`),
    enabled: !!babyId,
  })
}

export interface LetterDraft {
  babyId: string
  to: string
  occasion: string
  unlockAt: string
  body: string
}

export function useCreateLetter(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: LetterDraft) => api.post<Letter>('/letters', draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['letters', babyId] })
    },
  })
}
