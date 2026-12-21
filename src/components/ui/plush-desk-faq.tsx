"use client"

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as RKeyboardEvent, type ReactNode } from "react"

import "@fontsource/cormorant-garamond/latin-600-italic.css"

/**
 * PlushDeskFaq
 *
 * A plush mascot working at its
 * desk beside the questions. The mascot watches you: point at the list and it turns to
 * look, open an answer and it waves. One question opens at a time on an eased height
 * transition; the plus turns into a minus and the answer rises in after the row opens.
 *

 * - The card, headline lines and rows build in one after another when scrolled into view,
 *   then the mascot waves hello.
 * - Keyboard: Tab to a question, Enter or Space toggles it, Up/Down/Home/End move between
 *   questions. Under prefers-reduced-motion nothing moves; poses still change.
 *
 * Install-safe: one file, React only, the art is local WebP, a fixed palette on its own
 * root, a definite height from the `height` prop, `maxWidth: "none"` on every image.
 */

export interface PlushFaqItem {
  q: string
  /** Plain text. An email address in it becomes a mailto link. */
  a: string
}

export interface PlushDeskFaqProps {
  /** Two headline lines; the second is set in the accent blue. */
  title?: [string, string]
  items?: PlushFaqItem[]
  /** Address that is linked wherever it appears in an answer. */
  email?: string
  /** Index of the question open on load, or null for all closed. */
  defaultOpen?: number | null
  /** Component height, a definite length. */
  height?: string
  className?: string
  style?: CSSProperties
}

const DEFAULT_ITEMS: PlushFaqItem[] = [
  {
    q: "How do I book a visit?",
    a: "Choose your services, pick a date and time, then enter your details. Open WhatsApp and tap Send to share your request with the salon.",
  },
  {
    q: "Can I book more than one service?",
    a: "Yes. Select each service you want in the first booking step. Tap a service again to remove it.",
  },
  {
    q: "How long does a haircut take?",
    a: "Allow about 45 minutes for a Signature Haircut. If you add another service, check the total time in your booking summary.",
  },
  {
    q: "Where can I see the prices?",
    a: "Select a tool in Our Services to see the estimated price and duration. Your booking summary shows the estimate for your full visit.",
  },
  {
    q: "Is my time slot confirmed?",
    a: "The time you choose is a request. Once you send it on WhatsApp, wait for the salon to confirm your appointment.",
  },
  {
    q: "How do I change my appointment?",
    a: "Reply in the same WhatsApp chat with your original booking details and your preferred new time. The salon can check availability for you.",
  },
  {
    q: "How do I find the salon?",
    a: "Scroll down to the location section, choose your branch and open directions to plan your route.",
  },
]

// #region faq
/** Which pose the mascot shows: 0 at rest, 1 looking at the list, 2 waving. */
export function moodFor(s: { wave: boolean; hover: boolean }) {
  return s.wave ? 2 : s.hover ? 1 : 0
}

/** Roving focus between question buttons. Returns -1 for keys it does not handle. */
export function nextIndex(i: number, key: string, n: number) {
  if (key === "ArrowDown") return (i + 1) % n
  if (key === "ArrowUp") return (i - 1 + n) % n
  if (key === "Home") return 0
  if (key === "End") return n - 1
  return -1
}

/** The list keeps the height of its rows plus the tallest answer, so opening one never resizes the card. */
export function listHeight(rows: number[], gap: number, tallestAnswer: number) {
  if (!rows.length) return 0
  return rows.reduce((s, h) => s + h, 0) + gap * (rows.length - 1) + tallestAnswer
}

/** Top of the wide card: centred while closed, but never so low that the tallest answer pushes it within 12px of the bottom. */
export function cardTop(frame: number, closed: number, tallestAnswer: number) {
  return Math.round(Math.max(12, Math.min((frame - closed) / 2, frame - 12 - closed - tallestAnswer)))
}

/** Cut an answer into text and mailto links. */
export function splitEmail(text: string, email: string) {
  if (!email || text.indexOf(email) < 0) return [text]
  const out: string[] = []
  text.split(email).forEach((part, i) => {
    if (i) out.push("@@" + email)
    if (part) out.push(part)
  })
  return out
}
// #endregion

// Mascot frames: three full transparent poses; only the bear differs between them.
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect
const MASCOT_GAP = 24
const ART_W = 497
const ART_H = 580
/** Space under the mascot's feet in the wide layout. */
const FLOOR = 34

const CSS =
  "@media(max-width:759px){.pdf-root{min-height:800px}}@media(max-width:375px){.pdf-root{min-height:880px}}" +
  ".pdf-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;isolation:isolate;container-type:size;container-name:pdf;" +
  "font-family:var(--font-sans),ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;text-align:left}" +
  ".pdf-root *,.pdf-root *::before,.pdf-root *::after{box-sizing:border-box}" +

  ".pdf-panel{position:absolute;left:50%;top:50%;width:min(1640px,90%);" +
  "translate:-50% -50%;display:grid;grid-template-columns:minmax(0,45fr) minmax(0,55fr);" +
  "padding:40px 0}" +

  ".pdf-left{display:flex;flex-direction:column;justify-content:space-between;align-self:start;min-width:0;padding-right:clamp(16px,3cqw,48px)}" +
  ".pdf-h{margin:0;font-family:var(--font-display);font-weight:600;" +
  "font-size:clamp(28px,min(5.2cqw,10.4cqh),94px);line-height:1;letter-spacing:-.04em;color:var(--brand-ivory);padding-top:.18em}" +
  ".pdf-line{display:block;overflow:hidden;padding:.14em 0 .12em;margin:-.14em 0 -.12em}" +
  ".pdf-line>span{display:block;translate:0 125%;transition:translate .9s cubic-bezier(.22,1,.36,1) var(--d,0s)}" +
  ".pdf-line.is-accent{color:#bdc488;font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:1.08em;letter-spacing:-.025em}" +
  ".pdf-root.is-in .pdf-line>span{translate:0 0}" +
  ".pdf-mascot{position:relative;width:min(100%,var(--mw,300px));aspect-ratio:497/580;margin-top:24px;flex:none;" +
  "opacity:0;translate:0 18px;transition:opacity .8s ease .7s,translate .9s cubic-bezier(.22,1,.36,1) .7s}" +
  ".pdf-root.is-in .pdf-mascot{opacity:1;translate:0 0}" +
  ".pdf-bob{position:absolute;inset:0;transform-origin:50% 100%}" +
  ".pdf-bob[data-b='a']{animation:pdf-boing-a .46s cubic-bezier(.3,.7,.4,1)}" +
  ".pdf-bob[data-b='b']{animation:pdf-boing-b .46s cubic-bezier(.3,.7,.4,1)}" +
  "@keyframes pdf-boing-a{0%{transform:scale(1,1)}35%{transform:scale(1.012,.982)}70%{transform:scale(.996,1.006)}100%{transform:scale(1,1)}}" +
  "@keyframes pdf-boing-b{0%{transform:scale(1,1)}35%{transform:scale(1.012,.982)}70%{transform:scale(.996,1.006)}100%{transform:scale(1,1)}}" +
  ".pdf-img{position:absolute;left:0;top:0;width:100%;height:auto;max-width:none;display:block;user-select:none;-webkit-user-drag:none}" +
  ".pdf-pose{visibility:hidden}" +
  ".pdf-root[data-mood='0'] .pdf-pose.is-0,.pdf-root[data-mood='1'] .pdf-pose.is-1,.pdf-root[data-mood='2'] .pdf-pose.is-2{visibility:visible}" +
  ".pdf-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:clamp(6px,1.1cqh,10px);min-width:0;height:var(--lh,auto);--rowh:clamp(48px,8.1cqh,82px);--qs:clamp(18px,1.38cqw,25px);--as:clamp(16px,1.08cqw,19px)}" +
  ".pdf-item{border:1px solid #e8ddc830;border-radius:16px;background:#ffffff08;overflow:hidden;" +
  "opacity:0;translate:18px 0;transition:opacity .6s ease var(--d,0s),translate .8s cubic-bezier(.22,1,.36,1) var(--d,0s),border-color .35s ease,background-color .35s ease,box-shadow .35s ease}" +
  ".pdf-root.is-in .pdf-item{opacity:1;translate:0 0}" +
  ".pdf-item:hover{border-color:#8f9268;background:#77795b2b}" +
  ".pdf-item.is-open{border-color:#b4bb79a0;background:#77795b40}" +
  ".pdf-q{all:unset;box-sizing:border-box;display:grid;grid-template-columns:20px minmax(0,1fr);align-items:start;column-gap:18px;width:100%;" +
  "padding:0 26px 0 24px;cursor:pointer;font:inherit;font-size:var(--qs,18px);line-height:1.3;color:var(--brand-ivory);letter-spacing:-.005em}" +
  ".pdf-q:focus-visible{outline:2px solid #e6bf81;outline-offset:-3px;border-radius:16px}" +
  ".pdf-qt{display:block;padding:calc((var(--rowh,50px) - 1.3em) / 2 - 1px) 0;transition:translate .45s cubic-bezier(.22,1,.36,1),color .35s ease}" +
  ".pdf-item:hover .pdf-qt{translate:3px 0}" +
  ".pdf-item.is-open .pdf-qt{color:#e6bf81}" +
  ".pdf-pm{position:relative;width:14px;height:14px;justify-self:center;margin-top:calc((var(--rowh,50px) - 1.3em) / 2 - 1px + .65em - 7px);transition:rotate .55s cubic-bezier(.22,1,.36,1)}" +
  ".pdf-pm::before,.pdf-pm::after{content:'';position:absolute;left:0;top:6.25px;width:14px;height:1.5px;border-radius:1px;background:var(--brand-ivory);" +
  "transition:rotate .55s cubic-bezier(.22,1,.36,1),background-color .35s ease}" +
  ".pdf-pm::after{rotate:90deg}" +
  ".pdf-item:hover .pdf-pm{rotate:90deg}" +
  ".pdf-item.is-open .pdf-pm{rotate:180deg}" +
  ".pdf-item.is-open .pdf-pm::after{rotate:0deg}" +
  ".pdf-item.is-open .pdf-pm::before,.pdf-item.is-open .pdf-pm::after{background:#e6bf81}" +
  ".pdf-a{display:grid;grid-template-rows:0fr;transition:grid-template-rows .72s cubic-bezier(.6,0,.2,1)}" +
  ".pdf-item.is-open .pdf-a{grid-template-rows:1fr}" +
  ".pdf-ai{min-height:0;overflow:hidden}" +
  ".pdf-at{margin:0;max-width:44em;padding:0 26px 22px 62px;font-size:var(--as,14.5px);line-height:1.55;color:#cec7bb;" +
  "opacity:0;translate:0 -6px;transition:opacity .3s ease,translate .4s cubic-bezier(.22,1,.36,1)}" +
  ".pdf-item.is-open .pdf-at{opacity:1;translate:0 0;transition:opacity .5s ease .26s,translate .7s cubic-bezier(.22,1,.36,1) .26s}" +
  ".pdf-at a{color:#e6bf81;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;overflow-wrap:anywhere}" +
  ".pdf-at a:focus-visible{outline:2px solid #e6bf81;outline-offset:2px;border-radius:3px}" +
  ".pdf-panel{opacity:0;transition:opacity .45s ease,translate .9s cubic-bezier(.22,1,.36,1);translate:-50% calc(-50% + 22px)}" +
  ".pdf-root.is-in .pdf-panel{opacity:1;translate:-50% -50%}" +
  // wide frames anchor the card at a measured top; the query (not a class set after measuring) owns the translate,
  // so anchoring never starts a translate transition
  "@container pdf (min-width:760px) and (min-height:521px){" +
  ".pdf-panel{top:var(--pt,12px);translate:-50% 22px}.pdf-root.is-in .pdf-panel{translate:-50% 0}}" +
  "@container pdf (max-width:759px) and (min-height:521px){" +
  ".pdf-panel{width:calc(100% - 24px);grid-template-columns:minmax(0,1fr);padding:58px 16px 18px}" +
  ".pdf-left{flex-direction:row;align-items:flex-end;justify-content:space-between;gap:12px;padding:0 0 18px 2px}" +
  ".pdf-h{font-size:clamp(24px,7cqw,32px)}" +
  ".pdf-mascot{width:clamp(96px,30cqw,128px);flex:none;margin-top:0}" +
  ".pdf-q{padding:0 14px 0 12px;column-gap:10px}.pdf-list{--rowh:50px;--qs:14.5px;--as:13.5px}" +
  ".pdf-at{padding:0 16px 14px 42px}}" +
  "@container pdf (max-height:520px) and (min-width:560px){" +
  ".pdf-panel{top:12px;translate:-50% 22px;width:min(1050px,calc(100% - 24px));grid-template-columns:clamp(170px,26cqw,300px) minmax(0,1fr);padding:14px 18px 14px 20px}" +
  ".pdf-root.is-in .pdf-panel{translate:-50% 0}" +
  ".pdf-left{justify-content:flex-start;gap:12px;padding-right:20px}" +
  ".pdf-mascot{order:-1;width:min(100%,clamp(120px,20cqw,170px));margin-top:0}" +
  ".pdf-h{font-size:clamp(20px,2.7cqw,28px)}" +
  ".pdf-list{--rowh:32px;gap:4px;--qs:13.5px;--as:12.5px}" +
  ".pdf-q{padding:0 12px;column-gap:10px}" +
  ".pdf-at{padding:0 14px 8px 42px;line-height:1.45}}" +
  "@media (prefers-reduced-motion: reduce){" +
  ".pdf-root *,.pdf-root *::before,.pdf-root *::after{transition:none!important;animation:none!important}" +
  "}"

export default function PlushDeskFaq({
  title = ["Good questions,", "honest answers"],
  items = DEFAULT_ITEMS,
  email = "",
  defaultOpen = null,
  height = "max(720px, 100svh)",
  className,
  style,
}: PlushDeskFaqProps) {
  const rootRef = useRef(null as HTMLDivElement | null)

  const listRef = useRef(null as HTMLUListElement | null)
  const btnRefs = useRef([] as (HTMLButtonElement | null)[])
  const [open, setOpen] = useState(defaultOpen as number | null)
  const [hover, setHover] = useState(false)
  const [wave, setWave] = useState(false)
  const [inView, setInView] = useState(false)
  const [lh, setLh] = useState(0)
  const [ch, setCh] = useState(0)
  const [pt, setPt] = useState(null as number | null)
  const [mw, setMw] = useState(0)
  const [bump, setBump] = useState(0)
  const waveTimer = useRef(0)
  const mood = moodFor({ wave, hover })
  const lastMood = useRef(mood)

  // a little squash every time the pose changes, so the cut reads like a sprite, never a crossfade
  useEffect(() => {
    if (lastMood.current !== mood) {
      lastMood.current = mood
      setBump((b) => b + 1)
    }
  }, [mood])

  const waveFor = (ms: number) => {
    window.clearTimeout(waveTimer.current)
    setWave(true)
    waveTimer.current = window.setTimeout(() => setWave(false), ms)
  }
  useEffect(() => () => window.clearTimeout(waveTimer.current), [])

  // build in when a quarter is on screen, then wave hello
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let t = 0
    const go = () => {
      setInView(true)
      t = window.setTimeout(() => waveFor(1500), reduce ? 400 : 2000)
    }
    if (typeof IntersectionObserver === "undefined") {
      go()
      return () => window.clearTimeout(t)
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect()
          go()
        }
      },
      { threshold: 0.25 }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(t)
    }
  }, [])

  // the list reserves room for its tallest answer, so the card never changes size.
  // measured before paint: measuring after it would slide the card in from its unanchored spot on a cold load
  useIsoLayoutEffect(() => {
    const root = rootRef.current
    const list = listRef.current
    if (!root || !list) return
    const measure = () => {
      const rows = [...list.querySelectorAll(".pdf-q")].map((b) => (b as HTMLElement).offsetHeight)
      const answers = [...list.querySelectorAll(".pdf-at")].map((p) => (p as HTMLElement).offsetHeight)
      const li = list.children
      const gap = li.length > 1 ? (li[1] as HTMLElement).offsetTop - ((li[0] as HTMLElement).offsetTop + (li[0] as HTMLElement).offsetHeight) : 0
      const tallest = answers.length ? Math.max(...answers) : 0
      const borders = 2 * rows.length
      const wide = root.clientWidth >= 760 && root.clientHeight > 520
      if (wide && li.length) {

        // fractional sizes keep the card centred without rounding drift
        const qs = [...list.querySelectorAll(".pdf-q")].map((e) => e.getBoundingClientRect().height)
        const r0 = li[0].getBoundingClientRect()
        const g = li.length > 1 ? li[1].getBoundingClientRect().top - r0.bottom : 0
        const inner = listHeight(qs, g, 0) + borders
        const h2 = (root.querySelector(".pdf-h") as HTMLElement).getBoundingClientRect().height
        const top = cardTop(root.clientHeight, 2 * list.offsetTop + inner, tallest)
        // the mascot stands on the section's floor, below the end of the list
        const column = root.clientHeight - top - list.offsetTop - FLOOR
        setMw(Math.floor(((column - h2 - MASCOT_GAP) * ART_W) / ART_H))
        setLh(0)
        setCh((cur) => (Math.abs(cur - column) > 0.25 ? column : cur))
        setPt((cur) => (cur !== null && Math.abs(cur - top) < 0.5 ? cur : top))
      } else {
        // phone and short frames: the list reserves its tallest answer, so the card never changes size
        const next = Math.ceil(listHeight(rows, gap, tallest)) + borders
        setLh((cur) => (Math.abs(cur - next) > 0.5 ? next : cur))
        setCh(0)
        setPt(null)
        setMw(0)
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure)
    const t = window.setTimeout(measure, 1200)
    return () => {
      ro.disconnect()
      window.clearTimeout(t)
    }
  }, [items])

  const toggle = (i: number) => {
    const next = open === i ? null : i
    setOpen(next)
    if (next !== null) waveFor(1300)
  }

  const onKey = (e: RKeyboardEvent, i: number) => {
    const j = nextIndex(i, e.key, items.length)
    if (j < 0) return
    e.preventDefault()
    btnRefs.current[j]?.focus()
  }

  const answer = (text: string): ReactNode[] =>
    splitEmail(text, email).map((part, k) =>
      part.startsWith("@@") ? (
        <a key={k} href={"mailto:" + email}>
          {email}
        </a>
      ) : (
        <span key={k}>{part}</span>
      )
    )

  return (
    <div
      id="faq"
      ref={rootRef}
      className={"pdf-root" + (inView ? " is-in" : "") + (className ? " " + className : "")}
      data-mood={mood}
      style={{ height, background: "radial-gradient(ellipse 38% 46% at 24% 82%, #77795b52, transparent 72%), var(--brand-black)", color: "var(--brand-ivory)", ...style }}
    >
      <style>{CSS}</style>
      <section
        className="pdf-panel"
        aria-labelledby="pdf-title"
        style={pt !== null ? ({ "--pt": pt + "px" } as CSSProperties) : undefined}
      >
        <div className="pdf-left" style={ch ? { height: ch + "px" } : undefined}>
          <h2 id="pdf-title" className="pdf-h">
            <span className="pdf-line" style={{ "--d": ".42s" } as CSSProperties}>
              <span>{title[0]}</span>
            </span>
            <span className="pdf-line is-accent" style={{ "--d": ".54s" } as CSSProperties}>
              <span>{title[1]}</span>
            </span>
          </h2>
          <div className="pdf-mascot" aria-hidden="true" style={mw ? ({ "--mw": mw + "px" } as CSSProperties) : undefined}>
            <div className="pdf-bob" data-b={bump ? (bump % 2 ? "a" : "b") : undefined}>
              {POSES.map((src, k) => (
                <img key={src} className={"pdf-img pdf-pose is-" + k} src={src} width={ART_W} height={ART_H} alt="" draggable={false} />
              ))}
            </div>
          </div>
        </div>

        <ul
          ref={listRef}
          className="pdf-list"
          style={lh ? ({ "--lh": lh + "px" } as CSSProperties) : undefined}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHover(false)
          }}
        >
          {items.map((it, i) => {
            const isOpen = open === i
            return (
              <li
                key={i}
                className={"pdf-item" + (isOpen ? " is-open" : "")}
                style={{ "--d": (0.6 + i * 0.07).toFixed(2) + "s" } as CSSProperties}
              >
                <button
                  ref={(el) => {
                    btnRefs.current[i] = el
                  }}
                  type="button"
                  className="pdf-q"
                  id={"pdf-q-" + i}
                  aria-expanded={isOpen}
                  aria-controls={"pdf-a-" + i}
                  onClick={() => toggle(i)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  <span className="pdf-pm" aria-hidden="true" />
                  <span className="pdf-qt">{it.q}</span>
                </button>
                <div
                  className="pdf-a"
                  id={"pdf-a-" + i}
                  role="region"
                  aria-labelledby={"pdf-q-" + i}
                  ref={(el) => {
                    if (el) el.inert = !isOpen
                  }}
                >
                  <div className="pdf-ai">
                    <p className="pdf-at">{answer(it.a)}</p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

// #region art

const POSES = [0, 1, 2].map((k) => `/assets/faq/desk-${k}.webp`)
// #endregion
