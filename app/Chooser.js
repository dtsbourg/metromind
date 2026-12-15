'use client'
import { Children, useId, useRef, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

// The menu is portaled out of scrolling map panels and flips at the viewport edge.
export default function Chooser({
  children,
  onChange,
  value,
  disabled,
  'aria-label': label,
}) {
  const options = Children.toArray(children),
    id = useId(),
    trigger = useRef(),
    list = useRef()
  const selected = Math.max(
    0,
    options.findIndex((o) => String(o.props.value) === String(value)),
  )
  const [box, show] = useState(null),
    [index, highlight] = useState(0)
  function close() {
    show(null)
    trigger.current.focus({ preventScroll: true })
  }
  function open() {
    const r = trigger.current.getBoundingClientRect(),
      width = Math.min(innerWidth - 20, Math.max(245, r.width))
    const up =
      innerHeight - r.bottom < Math.min(300, options.length * 46 + 16) &&
      r.top > innerHeight - r.bottom
    highlight(selected)
    show({
      width,
      left: Math.max(10, Math.min(innerWidth - width - 10, r.left)),
      maxHeight: Math.min(310, (up ? r.top : innerHeight - r.bottom) - 12),
      ...(up ? { bottom: innerHeight - r.top + 5 } : { top: r.bottom + 5 }),
    })
  }
  useEffect(() => {
    if (!box) return
    // Scroll events can arrive after the click that opened the menu.
    // Only dismiss for scrolling that actually moved the anchor.
    const anchor = trigger.current.getBoundingClientRect()
    const dismiss = (e) => {
      if (e.type === 'scroll' && trigger.current) {
        const now = trigger.current.getBoundingClientRect()
        if (
          Math.abs(now.top - anchor.top) < 1 &&
          Math.abs(now.left - anchor.left) < 1
        )
          return
      }
      if (
        !list.current?.contains(e.target) &&
        !trigger.current?.contains(e.target)
      )
        show(null)
    }
    list.current.focus({ preventScroll: true })
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('scroll', dismiss, true)
    window.addEventListener('resize', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [box])
  useEffect(() => {
    if (box) list.current.children[index]?.scrollIntoView({ block: 'nearest' })
  }, [box, index])
  function pick(i) {
    if (options[i].props.disabled) return
    close()
    onChange({ target: { value: String(options[i].props.value) } })
  }
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className="choose7"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={!!box}
        aria-controls={box ? id : undefined}
        disabled={disabled}
        onClick={() => (box ? close() : open())}
        onKeyDown={(e) => {
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.stopPropagation()
            e.preventDefault()
            open()
          }
        }}
      >
        <span>{options[selected]?.props.children}</span>
        <ChevronDown size={17} />
      </button>
      {box &&
        createPortal(
          <div
            className="menu7"
            id={id}
            ref={list}
            tabIndex={-1}
            role="listbox"
            aria-label={label}
            style={box}
            aria-activedescendant={id + index}
            onBlur={() => show(null)}
            onClick={(e) => {
              e.stopPropagation()
              e.preventDefault()
            }}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Tab') {
                close()
                return
              }
              e.preventDefault()
              if (e.key === 'Escape') close()
              else if (['Enter', ' '].includes(e.key)) pick(index)
              else if (e.key === 'ArrowDown')
                highlight((index + 1) % options.length)
              else if (e.key === 'ArrowUp')
                highlight((index + options.length - 1) % options.length)
              else if (e.key === 'Home') highlight(0)
              else if (e.key === 'End') highlight(options.length - 1)
              else if (e.key.length === 1) {
                const i = options.findIndex((o) =>
                  String(o.props.children)
                    .toLowerCase()
                    .startsWith(e.key.toLowerCase()),
                )
                if (i >= 0) highlight(i)
              }
            }}
          >
            {options.map((o, i) => (
              <div
                id={id + i}
                role="option"
                key={o.key}
                aria-selected={i === selected}
                data-active={i === index}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(i)}
              >
                {o.props.children}
                {i === selected && <Check size={18} />}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
