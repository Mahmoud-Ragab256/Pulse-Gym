'use client'
import { useRef, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize,
} from 'lucide-react'
export function Player({ media }: { media: any }) {
  const ref = useRef<HTMLVideoElement>(null),
    box = useRef<HTMLDivElement>(null),
    [playing, P] = useState(false),
    [time, T] = useState(0),
    [duration, D] = useState(0),
    [muted, M] = useState(false),
    [error, E] = useState(false),
    [busy, B] = useState(false)
  function toggle() {
    const v = ref.current!
    if (v.paused) v.play().catch(() => E(true))
    else v.pause()
  }
  const stamp = (n: number) =>
    Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
  return (
    <div
      className="panel"
      ref={box}
      tabIndex={0}
      aria-label="مشغل بَلس"
      onKeyDown={(e) => {
        if (e.target !== box.current) return
        const v = ref.current!
        if ([' ', 'k', 'ArrowRight', 'ArrowLeft'].includes(e.key)) {
          e.preventDefault()
          if (e.key.startsWith('Arrow'))
            v.currentTime = Math.max(
              0,
              Math.min(duration, time + (e.key === 'ArrowRight' ? 5 : -5)),
            )
          else toggle()
        }
      }}
    >
      <video
        playsInline
        ref={ref}
        src={media.url}
        poster={media.poster}
        preload="metadata"
        onClick={toggle}
        onPlay={() => {
          P(true)
          document.querySelectorAll('video').forEach((v) => {
            if (v !== ref.current) v.pause()
          })
        }}
        onPause={() => P(false)}
        onTimeUpdate={(e) => T(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => D(e.currentTarget.duration)}
        onError={() => E(true)}
        onWaiting={() => B(true)}
        onPlaying={() => B(false)}
      >
        {media.captions && (
          <track
            src={media.captions}
            kind="captions"
            srcLang="ar"
            label="العربية"
          />
        )}
      </video>
      {media.captions && (
        <button
          onClick={() => {
            const t = ref.current?.textTracks[0]
            if (t) t.mode = t.mode === 'showing' ? 'hidden' : 'showing'
          }}
        >
          الترجمة
        </button>
      )}
      {busy && !error && <p>جارٍ تحميل الفيديو…</p>}
      {error && (
        <button
          onClick={() => {
            E(false)
            ref.current?.load()
          }}
        >
          تعذّر تشغيل الفيديو · إعادة المحاولة
        </button>
      )}
      <div className="controls" dir="ltr">
        <button aria-label="تشغيل أو إيقاف" onClick={toggle}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          aria-label="العودة للبداية"
          onClick={() => (ref.current!.currentTime = 0)}
        >
          <RotateCcw />
        </button>
        <input
          aria-label="موضع التشغيل"
          type="range"
          min="0"
          max={duration}
          value={time}
          step=".1"
          onChange={(e) => (ref.current!.currentTime = +e.target.value)}
        />
        <small>
          {stamp(time)} / {stamp(duration)}
        </small>
        <button
          aria-label="كتم الصوت"
          onClick={() => {
            ref.current!.muted = !muted
            M(!muted)
          }}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <input
          aria-label="مستوى الصوت"
          type="range"
          max="1"
          step=".05"
          defaultValue="1"
          onChange={(e) => (ref.current!.volume = +e.target.value)}
        />
        <select
          aria-label="سرعة التشغيل"
          defaultValue="1"
          onChange={(e) => (ref.current!.playbackRate = +e.target.value)}
        >
          {[0.5, 0.75, 1, 1.25, 1.5].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
        <button
          aria-label="ملء الشاشة"
          onClick={() => box.current?.requestFullscreen?.().catch(() => {})}
        >
          <Maximize />
        </button>
        <label>
          <input
            type="checkbox"
            onChange={(e) => (ref.current!.loop = e.target.checked)}
          />{' '}
          تكرار
        </label>
      </div>
      {media.source?.includes('dvidshub.net') && (
        <small dir="ltr" style={{ display: 'block' }}>
          The appearance of U.S. Department of War (DoW) visual information does
          not imply or constitute DoW endorsement.
        </small>
      )}
    </div>
  )
}
