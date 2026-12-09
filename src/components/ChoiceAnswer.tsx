type Props = {
  choices: string[]
  selected: number | null
  /** 확인을 누른 뒤에는 정답/오답 색을 보여 준다 */
  reveal: { answer: number } | null
  onSelect: (index: number) => void
}

/** 보기 버튼 목록 (4지선다, 뜻 고르기, 빈칸 채우기에서 공용) */
export default function ChoiceAnswer({ choices, selected, reveal, onSelect }: Props) {
  return (
    <div className="choices">
      {choices.map((choice, i) => {
        let state = ''
        if (reveal) {
          if (i === reveal.answer) state = 'is-correct'
          else if (i === selected) state = 'is-wrong'
        } else if (i === selected) state = 'is-selected'
        return (
          <button
            key={i}
            className={`choice ${state}`}
            disabled={reveal !== null}
            aria-pressed={i === selected}
            onClick={() => onSelect(i)}
          >
            {choice}
          </button>
        )
      })}
    </div>
  )
}
