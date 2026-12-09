# 결정 사항 기록

## Phase 0 질문 답변 (2026-12-09)

| 항목 | 결정 | 앱에 미치는 영향 |
|---|---|---|
| 스마트폰 | iPhone | Safari "홈 화면에 추가"로 설치. iOS 음성(Web Speech API) 기준으로 소리 점검 |
| 하루 학습 시간 | 15분 | 오늘의 퀘스트 = 새 문제 약 15개 + 복습 약 5개 |
| 코치 캐릭터 | 아기 수달 "달콩이" (조개를 꼭 쥔 오리지널 캐릭터) | 말투: 다정한 존댓말. 맞히면 조개를 모음 |
| 수준 진단 테스트 | 본다 (약 5분) | 맞힌 단원은 건너뛰기 가능 |
| 호스팅 | GitHub Pages | 창고(repository)는 Public. 학습 기록은 폰에만 저장 |

## 기술 스택 (사용자가 미리 정함)

- Vite + React + TypeScript + vite-plugin-pwa
- 저장: LocalStorage (데이터 버전 번호 + 이전(migration) 함수), 백업 코드 내보내기/불러오기
- 서버/DB 없음 (Supabase는 마지막 선택 단계)
- 소리: 브라우저 음성합성(speechSynthesis)
- 학습 콘텐츠는 코드와 분리된 JSON 파일
- 모바일 세로 화면 우선, 큰 버튼, 큰 글자, 밝고 귀여운 톤

## 학습 규칙

- 하루 기준: 새벽 4시
- 하트 5개, 0개가 되면 복습 퀘스트로 회복 (기다리기/결제 없음)
- 라이트너 복습 간격: 틀림 → 1일, 맞힘 → 3일 → 7일 → 14일 → 30일
- 문제는 정답이 딱 하나. 실제 토익 기출 복사 금지, 오리지널 문제만 사용

## Phase 1 결정 (2026-12-09)

- 앱 주소: https://aodwlsgh.github.io/toeic-coach/
- 배포: main에 push하면 GitHub Actions가 자동으로 조립(build)해서 Pages에 올림 (.github/workflows/deploy.yml)
- 앱 이름: "달콩이 토익 코치" (홈 화면 아이콘 이름: 달콩이토익)
- 아이콘: scripts/make-icons.mjs 로 Dalkong.tsx 그림에서 PNG 생성
