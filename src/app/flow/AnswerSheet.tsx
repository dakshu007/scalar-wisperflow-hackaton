/**
 * Ask your home: the answer to a question, said aloud and shown here.
 * Nothing is sent to anyone.
 */
import { IMic as Mic, IPhone } from '../ui/Icons'
import type { Answer } from '../../lib/ask'
import { haptic } from '../../lib/native'
import { PlayButton, Sheet } from '../ui/kit'
import { useTr } from '../../lib/uiText'

export function AnswerSheet({ open, said, answer, onAgain, onClose }: {
  open: boolean
  said: string
  answer: Answer | null
  onAgain: () => void
  onClose: () => void
}) {
  const tl = useTr()
  return (
    <Sheet open={open} onClose={onClose} label="Answer" title={tl('askHome')}>
      {said && <p className="u-bubble me" style={{ marginBottom: 14 }}>{said}</p>}
      {answer && (
        <div className="u-bubble ai u-answer">
          <p className="u-via"><IPhone size={14} /> <span>Answered <b>on this phone</b> from your home's records · nothing was sent</span></p>
          <div className="u-answer-row">
            <PlayButton text={answer.text} lang="en" />
            <p>{answer.text}</p>
          </div>
        </div>
      )}
      <div className="u-sticky-actions">
        <div style={{ flex: 1 }} />
        <button className="u-btn ghost" style={{ height: 50, padding: '0 16px' }} onClick={() => { haptic('light'); onAgain() }} aria-label="Ask something else"><Mic size={18} /></button>
        <button className="u-btn primary" onClick={() => { haptic('light'); onClose() }} aria-label="Done">{tl('done')}</button>
      </div>
    </Sheet>
  )
}
