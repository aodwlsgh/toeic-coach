// 콘텐츠 검사를 사람이 읽기 쉬운 한국어로 보여 준다.
// 사용: npm run check:content
import { loadContentFromDisk, loadDictionary } from '../src/content/load-from-disk.ts'
import { validateCoach, validateCurriculum, validateLessons, validateWordDict } from '../src/content/validate.ts'

const root = process.cwd()
const { lessons, coach, curriculum, words, files } = loadContentFromDisk(root)
const problems = [...validateLessons(lessons, loadDictionary(root)), ...validateCoach(coach), ...validateCurriculum(curriculum, lessons), ...validateWordDict(words, lessons)]
const count = lessons.reduce((n, l) => n + l.questions.length, 0)
const byType: Record<string, number> = {}
for (const l of lessons) for (const q of l.questions) byType[q.type] = (byType[q.type] ?? 0) + 1

console.log(`📚 레슨 파일 ${files.length}개, 문제 ${count}개를 검사했어요.`)
console.log(`   단어 사전: ${Object.keys(words).length}개`)
console.log(`   유형별: ${Object.entries(byType).map(([t, n]) => `${t} ${n}개`).join(', ')}`)
if (problems.length === 0) {
  console.log('✅ 문제 없음! (보기 중복, 정답 없음, 빈칸 개수, 오타, 빈칸/문장 부호, 학습 지도, 단어 사전 모두 통과)')
} else {
  console.log(`❌ 고칠 곳 ${problems.length}개:`)
  for (const p of problems) console.log(`   - [${p.where}] ${p.message}`)
  process.exit(1)
}
