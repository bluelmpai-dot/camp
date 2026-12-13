import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { FocusPicker } from './FocusPicker'
import { placeCard, spotlightBox, type Box, type Placement } from './tourLayout'
import { TOUR_STEPS } from './tourSteps'
import { trapTab, useInertBackground } from './useModalLayer'
import { useStepTarget, type Measured } from './useStepTarget'

/** Air around the highlighted element, and the gap between it and the card. */
const SPOT_PAD = 8
const CARD_GAP = 14
const GUTTER = 16
/** Matches .tour-card's max width in tour.css. */
const CARD_MAX_WIDTH = 352
/** A typical card's height, to keep a card placed beside its target inside the window. */
const CARD_EST_HEIGHT = 240

interface Props {
  /** Called when the guide is finished or skipped. */
  readonly onDone: () => void
}

const cardWidth = (viewport: Measured['viewport']) => Math.min(CARD_MAX_WIDTH, viewport.width - GUTTER * 2)

function cardStyle(placement: Placement, spot: Box | null, viewport: Measured['viewport']): CSSProperties | undefined {
  if (!spot || placement === 'centre' || placement === 'dock') return undefined
  if (placement === 'right' || placement === 'left') {
    const top = Math.min(Math.max(GUTTER, spot.top), viewport.height - CARD_EST_HEIGHT - GUTTER)
    return placement === 'right' ? { top, left: spot.left + spot.width + CARD_GAP } : { top, right: viewport.width - spot.left + CARD_GAP }
  }
  const left = Math.min(Math.max(GUTTER, spot.left), viewport.width - cardWidth(viewport) - GUTTER)
  return placement === 'below' ? { top: spot.top + spot.height + CARD_GAP, left } : { bottom: viewport.height - spot.top + CARD_GAP, left }
}

/** The first-run guide: dims the page and walks through CAMP one stop at a time. */
export function OnboardingTour({ onDone }: Props) {
  const [index, setIndex] = useState(0)
  const step = TOUR_STEPS[index]
  const last = index === TOUR_STEPS.length - 1
  const { box, viewport } = useStepTarget(step)
  const spot = box ? spotlightBox(box, viewport, SPOT_PAD) : null
  const placement = placeCard(spot, viewport, cardWidth(viewport) + CARD_GAP + GUTTER)
  const layerRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  useInertBackground(layerRef)

  const next = useCallback(() => (last ? onDone() : setIndex((i) => i + 1)), [last, onDone])
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), [])
  useEffect(() => cardRef.current?.focus(), [index])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') onDone()
    else if (event.key === 'Tab' && cardRef.current) trapTab(event, cardRef.current)
    else if (event.target === cardRef.current && event.key === 'ArrowRight') next()
    else if (event.target === cardRef.current && event.key === 'ArrowLeft') back()
  }

  return createPortal(
    <div ref={layerRef} className="tour-layer" data-placement={placement}>
      {spot ? (
        <div
          key={step.id}
          className="tour-spot"
          aria-hidden="true"
          style={{ transform: `translate(${spot.left}px, ${spot.top}px)`, width: spot.width, height: spot.height }}
        />
      ) : (
        <div className="tour-scrim" aria-hidden="true" />
      )}
      <div
        key={`card-${step.id}`}
        ref={cardRef}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        style={cardStyle(placement, spot, viewport)}
        onKeyDown={onKeyDown}
      >
        <TourCardBody index={index} onBack={back} onNext={next} onSkip={onDone} />
      </div>
    </div>,
    document.body,
  )
}

interface BodyProps {
  readonly index: number
  readonly onBack: () => void
  readonly onNext: () => void
  readonly onSkip: () => void
}

function TourCardBody({ index, onBack, onNext, onSkip }: BodyProps) {
  const step = TOUR_STEPS[index]
  const last = index === TOUR_STEPS.length - 1
  return (
    <>
      <p className="t-caption tour-count">
        Step {index + 1} of {TOUR_STEPS.length}
      </p>
      <h2 className="tour-title" id="tour-title">
        {step.title}
      </h2>
      <p className="t-body tour-body" id="tour-body">
        {step.body}
      </p>
      {step.id === 'welcome' && <FocusPicker />}
      <div className="tour-dots" aria-hidden="true">
        {TOUR_STEPS.map((s, i) => (
          <span key={s.id} className="tour-dot" data-state={i < index ? 'past' : i === index ? 'current' : 'next'} />
        ))}
      </div>
      <div className="tour-actions">
        {!last && (
          <button type="button" className="btn btn-ghost pressable tour-skip" onClick={onSkip}>
            Skip guide
          </button>
        )}
        {index > 0 && (
          <button type="button" className="btn btn-secondary pressable" onClick={onBack}>
            Back
          </button>
        )}
        <button type="button" className="btn btn-primary pressable" onClick={onNext}>
          {last ? 'Start using CAMP' : 'Next'}
        </button>
      </div>
    </>
  )
}
