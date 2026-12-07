// Two fixed mastery marks for the card in front, plus optional card
// navigation controls and a quiet position indicator.

import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, ArrowRight01Icon, MultiplicationSignIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import './MasteryMarks.css'

export default function MasteryMarks({
    card,
    onMastery,
    index = 0,
    total = 0,
    onPrev = null,
    onNext = null,
}) {
    if (!card) {
        return null
    }
    const showNav = total > 1 && typeof onPrev === 'function' && typeof onNext === 'function'

    return (
        <div className="mastery-marks">
            <div className="mastery-marks__bar">
                {showNav ? (
                    <button
                        type="button"
                        className="mastery-marks__nav"
                        aria-label="Previous card"
                        title="Previous card (ArrowLeft)"
                        onClick={onPrev}
                    >
                        <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color="currentColor" aria-hidden="true" />
                    </button>
                ) : null}
                <button
                    type="button"
                    className="mastery-marks__button mastery-marks__button--mastered"
                    aria-label="Mastered"
                    title="Mastered (1 or M)"
                    aria-pressed={card.mastery === 'mastered'}
                    onClick={() => onMastery(card.id, 'mastered')}
                >
                    <HugeiconsIcon icon={Tick02Icon} size={26} color="currentColor" aria-hidden="true" />
                </button>
                {total > 0 ? (
                    <span className="mastery-marks__progress" aria-label={`Card ${index + 1} of ${total}`}>
                        {index + 1} / {total}
                    </span>
                ) : null}
                <button
                    type="button"
                    className="mastery-marks__button mastery-marks__button--unmastered"
                    aria-label="Not mastered"
                    title="Not mastered (2 or U)"
                    aria-pressed={card.mastery === 'unmastered'}
                    onClick={() => onMastery(card.id, 'unmastered')}
                >
                    <HugeiconsIcon icon={MultiplicationSignIcon} size={26} color="currentColor" aria-hidden="true" />
                </button>
                {showNav ? (
                    <button
                        type="button"
                        className="mastery-marks__nav"
                        aria-label="Next card"
                        title="Next card (ArrowRight)"
                        onClick={onNext}
                    >
                        <HugeiconsIcon icon={ArrowRight01Icon} size={20} color="currentColor" aria-hidden="true" />
                    </button>
                ) : null}
            </div>
        </div>
    )
}
