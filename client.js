window.__ModuleLoader__.load({
  id: '@local/header-clock',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PRESETS = [15, 30, 60, 120, 180]
    const MAX_MINUTES = 1440
    const PANEL_WIDTH = 264

    const COLOR = {
      text: 'var(--dsw-alias-label-primary)',
      dim: 'var(--dsw-alias-label-secondary)',
      border: 'var(--dsw-alias-border-l1)',
      borderStrong: 'var(--dsw-alias-border-l2)',
      surface: 'var(--dsw-alias-bg-layer-1)',
      overlay: 'var(--dsw-alias-bg-overlay)',
      brand: 'var(--dsw-alias-brand-primary)',
      warn: 'var(--dsw-alias-state-warn-primary)',
    }

    const EN = {
      title: 'Pomodoro',
      close: 'Close',
      duration: 'Duration',
      custom: 'Custom',
      minutes: 'min',
      start: 'Start',
      pause: 'Pause',
      resume: 'Resume',
      reset: 'Reset',
      paused: 'Paused',
      finished: 'Time is up',
    }

    const ZH = {
      title: '番茄钟',
      close: '关闭',
      duration: '时长',
      custom: '自定义',
      minutes: '分钟',
      start: '开始',
      pause: '暂停',
      resume: '继续',
      reset: '重置',
      paused: '已暂停',
      finished: '时间到',
    }

    const TRIGGER = {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      height: 24,
      padding: '0 6px',
      border: 'none',
      borderRadius: 6,
      color: COLOR.dim,
      fontFamily: 'inherit',
      fontSize: 12,
      fontWeight: 500,
      lineHeight: 1,
      letterSpacing: '0.04em',
      fontVariantNumeric: 'tabular-nums',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
    }

    const PANEL = {
      position: 'fixed',
      zIndex: 1000,
      width: PANEL_WIDTH,
      boxSizing: 'border-box',
      padding: 12,
      borderRadius: 12,
      border: '1px solid ' + COLOR.borderStrong,
      background: COLOR.overlay,
      color: COLOR.text,
      fontFamily: 'inherit',
      fontSize: 12,
      lineHeight: 1.4,
      textAlign: 'left',
    }

    function pad(value) {
      return value < 10 ? '0' + value : String(value)
    }

    /** 24-hour local time with seconds. */
    function formatClock(date) {
      return pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
    }

    /** Countdown text; hours appear only above 59 minutes. */
    function formatRemaining(ms) {
      const total = Math.max(0, Math.ceil(ms / 1000))
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const seconds = total % 60
      return hours > 0
        ? hours + ':' + pad(minutes) + ':' + pad(seconds)
        : pad(minutes) + ':' + pad(seconds)
    }

    function Btn({ children, onClick, disabled, style, title }) {
      const [hover, setHover] = React.useState(false)
      return h(
        'button',
        {
          type: 'button',
          onClick,
          disabled,
          title,
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => setHover(false),
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: 28,
            padding: '0 10px',
            borderRadius: 6,
            border: '1px solid ' + COLOR.border,
            background: hover && !disabled ? COLOR.surface : 'transparent',
            color: disabled ? COLOR.dim : COLOR.text,
            fontSize: 12,
            fontFamily: 'inherit',
            lineHeight: 1,
            whiteSpace: 'nowrap',
            cursor: disabled ? 'default' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            ...style,
          },
        },
        children,
      )
    }

    /**
     * Countdown state shared by the header chip and the panel, so it survives
     * Session switches (which remount the slot entry) and keeps running while
     * the panel is closed.
     */
    function createPomodoro(onFinish) {
      let status = 'idle'
      let durationMs = 0
      let endsAt = 0
      let remainingMs = 0
      let timer = 0
      const listeners = new Set()

      const snapshot = () =>
        status === 'running'
          ? { status, durationMs, remainingMs: Math.max(0, endsAt - Date.now()) }
          : { status, durationMs, remainingMs }

      const notify = () => {
        const next = snapshot()
        for (const listener of Array.from(listeners)) listener(next)
      }

      const clear = () => {
        if (timer) {
          window.clearTimeout(timer)
          timer = 0
        }
      }

      const arm = () => {
        clear()
        timer = window.setTimeout(() => {
          timer = 0
          if (status !== 'running') return
          if (Date.now() >= endsAt) {
            status = 'finished'
            remainingMs = 0
            notify()
            onFinish()
            return
          }
          notify()
          arm()
        }, Math.max(20, 1000 - (Date.now() % 1000)))
      }

      const start = (minutes) => {
        const clamped = Math.max(1, Math.min(MAX_MINUTES, Math.round(minutes)))
        durationMs = clamped * 60000
        remainingMs = durationMs
        endsAt = Date.now() + durationMs
        status = 'running'
        arm()
        notify()
      }

      const pause = () => {
        if (status !== 'running') return
        remainingMs = Math.max(0, endsAt - Date.now())
        status = 'paused'
        clear()
        notify()
      }

      const resume = () => {
        if (status !== 'paused') return
        endsAt = Date.now() + remainingMs
        status = 'running'
        arm()
        notify()
      }

      const reset = () => {
        clear()
        status = 'idle'
        durationMs = 0
        remainingMs = 0
        endsAt = 0
        notify()
      }

      const subscribe = (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }

      const dispose = () => {
        clear()
        listeners.clear()
      }

      return { snapshot, subscribe, start, pause, resume, reset, dispose }
    }

    function PomodoroClock({ store, t, locale, primeAudio }) {
      const [now, setNow] = React.useState(() => new Date())
      const [snap, setSnap] = React.useState(() => store.snapshot())
      const [open, setOpen] = React.useState(false)
      const [pos, setPos] = React.useState(null)
      const [hover, setHover] = React.useState(false)
      const [custom, setCustom] = React.useState('25')
      const [, bumpLocale] = React.useState(0)
      const triggerRef = React.useRef(null)
      const panelRef = React.useRef(null)

      React.useEffect(() => {
        let timer = 0
        const schedule = () => {
          // Re-align to the next whole second so ticks do not drift.
          timer = window.setTimeout(() => {
            setNow(new Date())
            schedule()
          }, 1000 - (Date.now() % 1000) + 4)
        }
        schedule()
        return () => window.clearTimeout(timer)
      }, [])

      React.useEffect(() => {
        setSnap(store.snapshot())
        return store.subscribe(setSnap)
      }, [store])

      React.useEffect(() => {
        if (!locale || typeof locale.subscribe !== 'function') return undefined
        return locale.subscribe(() => bumpLocale((value) => value + 1))
      }, [locale])

      React.useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          const target = event.target
          if (panelRef.current && panelRef.current.contains(target)) return
          if (triggerRef.current && triggerRef.current.contains(target)) return
          setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      const status = snap.status
      const active = status === 'running' || status === 'paused'
      const customMinutes = Number(custom)
      const customValid =
        Number.isInteger(customMinutes) && customMinutes >= 1 && customMinutes <= MAX_MINUTES

      const toggle = () => {
        if (open) {
          setOpen(false)
          return
        }
        const trigger = triggerRef.current
        if (trigger) {
          const rect = trigger.getBoundingClientRect()
          const left = Math.max(
            8,
            Math.min(rect.right - PANEL_WIDTH, window.innerWidth - PANEL_WIDTH - 8),
          )
          const top = Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 320))
          setPos({ left, top })
        }
        setOpen(true)
      }

      const startMinutes = (minutes) => {
        primeAudio()
        store.start(minutes)
        setOpen(false)
      }

      const startCustom = () => {
        if (customValid) startMinutes(customMinutes)
      }

      const chipText =
        status === 'finished' ? t('finished') : active ? formatRemaining(snap.remainingMs) : null
      const chipColor =
        status === 'finished' ? COLOR.warn : status === 'paused' ? COLOR.dim : COLOR.brand

      const trigger = h(
        'button',
        {
          ref: triggerRef,
          type: 'button',
          onClick: toggle,
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => setHover(false),
          title: t('title'),
          'aria-label': t('title'),
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'data-plugin': 'header-clock',
          style: {
            ...TRIGGER,
            background: hover || open ? 'var(--dsw-alias-bg-layer-2)' : 'transparent',
          },
        },
        h('span', null, formatClock(now)),
        chipText &&
          h(
            React.Fragment,
            null,
            h('span', { style: { opacity: 0.4, margin: '0 1px' } }, '\u00b7'),
            h('span', { style: { color: chipColor, fontWeight: 600 } }, chipText),
          ),
      )

      let panel = null
      if (open && pos) {
        const statusView =
          status === 'idle'
            ? null
            : h(
                'div',
                { style: { display: 'flex', alignItems: 'baseline', gap: 8, margin: '2px 0 10px' } },
                h(
                  'span',
                  {
                    style: {
                      fontSize: status === 'finished' ? 18 : 26,
                      fontWeight: 600,
                      lineHeight: 1.1,
                      fontVariantNumeric: 'tabular-nums',
                      color: status === 'finished' ? COLOR.warn : COLOR.text,
                    },
                  },
                  status === 'finished' ? t('finished') : formatRemaining(snap.remainingMs),
                ),
                status === 'paused' &&
                  h('span', { style: { color: COLOR.dim } }, t('paused')),
              )

        const controls = active
          ? h(
              'div',
              { style: { display: 'flex', gap: 6, marginBottom: 10 } },
              h(
                Btn,
                {
                  onClick: () => {
                    if (status === 'running') store.pause()
                    else store.resume()
                  },
                },
                status === 'running' ? t('pause') : t('resume'),
              ),
              h(Btn, { onClick: () => store.reset() }, t('reset')),
            )
          : null

        panel = h(
          'div',
          {
            ref: panelRef,
            role: 'dialog',
            'aria-label': t('title'),
            style: { ...PANEL, left: pos.left, top: pos.top },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              },
            },
            h('span', { style: { fontSize: 13, fontWeight: 600 } }, t('title')),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setOpen(false),
                'aria-label': t('close'),
                style: {
                  width: 22,
                  height: 22,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 'none',
                  borderRadius: 4,
                  background: 'transparent',
                  color: COLOR.dim,
                  fontSize: 16,
                  lineHeight: 1,
                  cursor: 'pointer',
                  padding: 0,
                },
              },
              '\u00d7',
            ),
          ),
          statusView,
          controls,
          h('div', { style: { height: 1, background: COLOR.border, margin: '2px 0 10px' } }),
          h(
            'div',
            { style: { color: COLOR.dim, fontSize: 11, marginBottom: 6 } },
            t('duration'),
          ),
          h(
            'div',
            {
              style: {
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 6,
                marginBottom: 10,
              },
            },
            PRESETS.map((minutes) =>
              h(
                Btn,
                { key: minutes, onClick: () => startMinutes(minutes), style: { padding: '0 4px' } },
                minutes + ' ' + t('minutes'),
              ),
            ),
          ),
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 6 } },
            h('span', { style: { color: COLOR.dim } }, t('custom')),
            h('input', {
              type: 'number',
              min: 1,
              max: MAX_MINUTES,
              step: 1,
              value: custom,
              'aria-label': t('custom'),
              onChange: (event) =>
                setCustom(String(event.target.value).replace(/[^0-9]/g, '').slice(0, 4)),
              onKeyDown: (event) => {
                if (event.key === 'Enter') startCustom()
              },
              style: {
                width: 52,
                height: 28,
                boxSizing: 'border-box',
                padding: '0 6px',
                borderRadius: 6,
                border: '1px solid ' + COLOR.border,
                background: COLOR.surface,
                color: COLOR.text,
                fontSize: 12,
                fontFamily: 'inherit',
                fontVariantNumeric: 'tabular-nums',
              },
            }),
            h('span', { style: { color: COLOR.dim } }, t('minutes')),
            h(
              Btn,
              { onClick: startCustom, disabled: !customValid, style: { marginLeft: 'auto' } },
              t('start'),
            ),
          ),
        )
      }

      return h(React.Fragment, null, trigger, panel)
    }

    const NS = 'header-clock'

    /**
     * Built-in translator used when the host locale service is unavailable.
     * The active locale tag chooses our dictionary, so the panel still reads
     * correctly in Chinese instead of falling back to raw message keys.
     */
    function createFallbackTranslate(locale) {
      let tag = ''
      try {
        const snapshot = locale && typeof locale.getLocale === 'function' ? locale.getLocale() : null
        tag = String(
          (snapshot && snapshot.active) ||
            (typeof document !== 'undefined' ? document.documentElement.lang : '') ||
            '',
        )
      } catch (error) {
        tag = ''
      }
      const dict = /^zh(?:-|_|$)/i.test(tag) ? ZH : EN
      return (key) => (dict && dict[key] !== undefined ? dict[key] : EN[key] !== undefined ? EN[key] : key)
    }

    function apply(ctx) {
      // The bundle declares 'locale' in its inject list, so the service is ready
      // here on hosts that provide it; the fallback keeps older hosts readable.
      const locale = ctx.locale ?? ctx.get('locale')
      let t = createFallbackTranslate(locale)

      if (locale && typeof locale.register === 'function' && typeof locale.bind === 'function') {
        try {
          ctx.effect(() => {
            try {
              return locale.register(NS, { en: EN, zh: ZH })
            } catch (error) {
              // A reloaded client run may meet a dictionary its predecessor left
              // registered; binding still resolves against that dictionary.
              console.error('[header-clock] locale registration failed', error)
              return () => {}
            }
          }, 'header-clock: dictionaries')
        } catch (error) {
          console.error('[header-clock] locale effect failed', error)
        }
        try {
          t = locale.bind(NS)
        } catch (error) {
          console.error('[header-clock] locale binding failed', error)
        }
      }

      let audioContext
      const primeAudio = () => {
        try {
          const AudioCtor = window.AudioContext || window.webkitAudioContext
          if (!AudioCtor) return
          if (!audioContext) audioContext = new AudioCtor()
          if (audioContext.state === 'suspended') {
            const resumed = audioContext.resume()
            if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {})
          }
        } catch (error) {
          audioContext = undefined
        }
      }

      const chime = () => {
        if (!audioContext) return
        try {
          const start = audioContext.currentTime
          const gain = audioContext.createGain()
          gain.gain.setValueAtTime(0.0001, start)
          gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02)
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9)
          gain.connect(audioContext.destination)

          const first = audioContext.createOscillator()
          first.type = 'sine'
          first.frequency.setValueAtTime(880, start)
          first.connect(gain)
          first.start(start)
          first.stop(start + 0.25)

          const second = audioContext.createOscillator()
          second.type = 'sine'
          second.frequency.setValueAtTime(660, start + 0.25)
          second.connect(gain)
          second.start(start + 0.25)
          second.stop(start + 0.9)
        } catch (error) {
          /* audio is best-effort */
        }
      }

      const store = createPomodoro(chime)
      ctx.effect(() => () => store.dispose())

      const Entry = (props) => {
        const translate = props && typeof props.t === 'function' ? props.t : t
        return h(PomodoroClock, { store, t: translate, locale, primeAudio })
      }

      ctx.slots.inject('conversation.session.header.utilities', () => {
        try {
          return ctx.slots.register(
            {
              name: 'conversation.session.header.utilities',
              id: 'header-clock',
              order: 11,
              locale: NS,
            },
            Entry,
          )
        } catch (error) {
          console.error('[header-clock] slot registration failed', error)
          return () => {}
        }
      })
    }

    return {
      name: NS,
      inject: ['slots', 'locale'],
      apply,
    }
  },
})
