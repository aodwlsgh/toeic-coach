// 토익 Part 6 (글 빈칸 채우기): 독해 지문의 한 줄에 빈칸(___)이 있는 문제.
import type { Story } from './types.ts'

export const BLANK = '___'

/** 빈칸(___)이 있는 줄 번호. 없으면 -1 */
export function passageBlankLine(passage: Story): number {
  return passage.lines.findIndex((l) => l.en.includes(BLANK))
}

/** 빈칸에 말을 넣은 줄. 줄 전체가 빈칸이면 (문장 넣기 문제) 그 문장이 그대로 들어간다 */
export function fillBlank(line: string, word: string): string {
  return line.replace(BLANK, word)
}
