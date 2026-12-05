'use client'
import { Choice } from './fields'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  Repeat,
  PictureInPicture2,
  Captions,
} from 'lucide-react'
export const stamp = (seconds: number) =>
  Math.floor(seconds / 60) +
  ':' +
  String(Math.floor(seconds % 60)).padStart(2, '0')
export function Player({ media }: { media: any }) {
  const video = useRef<HTMLVideoElement>(null),
    frame = useRef<HTMLDivElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [duration, setDuration] = useState(0),
    [buffer, setBuffer] = useState(0),
    [volume, setVolume] = useState(1),
    [muted, setMuted] = useState(false),
    [loop, setLoop] = useState(false),
    [speed, setSpeed] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false),
    [hidden, setHidden] = useState(false),
    [hover, setHover] = useState<number | null>(null),
    [pip, setPip] = useState(false),
    [full, setFull] = useState(false),
    [caption, setCaption] = useState(false),
    [notice, setNotice] = useState('')
  function wake() {
    setHidden(false)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (video.current && !video.current.paused) setHidden(true)
    }, 2800)
  }
  useEffect(() => {
    setPip(!!document.pictureInPictureEnabled)
    const f = () => setFull(document.fullscreenElement === frame.current)
    document.addEventListener('fullscreenchange', f)
    return () => {
      document.removeEventListener('fullscreenchange', f)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])
  function toggle() {
    const v = video.current
    if (!v) return
    if (v.paused) v.play().catch(() => setError(true))
    else v.pause()
    wake()
  }
  function seek(n: number) {
    if (video.current && duration > 0)
      video.current.currentTime = Math.max(0, Math.min(duration, n))
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (frame.current?.requestFullscreen)
        await frame.current.requestFullscreen()
      else
        (
          video.current as HTMLVideoElement & {
            webkitEnterFullscreen?: () => void
          }
        )?.webkitEnterFullscreen?.()
    } catch {
      setNotice('ملء الشاشة غير متاح في هذا المتصفح')
    }
  }
  const control = (
    name: string,
    icon: React.ReactNode,
    fn: () => void,
    pressed?: boolean,
  ) => (
    <button
      type="button"
      aria-label={name}
      title={name}
      aria-pressed={pressed}
      onClick={fn}
    >
      {icon}
    </button>
  )
  return (
    <div
      className="cinema"
      ref={frame}
      tabIndex={0}
      aria-label="مشغل بَلس"
      onMouseMove={wake}
      onTouchStart={wake}
      onFocus={wake}
      onKeyDown={(e) => {
        if (e.target !== frame.current) return
        if ([' ', 'k', 'ArrowLeft', 'ArrowRight', 'm', 'f'].includes(e.key)) {
          e.preventDefault()
          wake()
          if (e.key.startsWith('Arrow'))
            seek(time + (e.key === 'ArrowRight' ? 5 : -5))
          else if (e.key === 'm') video.current!.muted = !muted
          else if (e.key === 'f') void fullscreen()
          else toggle()
        }
      }}
    >
      <div className="screen">
        <video
          ref={video}
          src={media.url}
          poster={media.poster}
          preload="metadata"
          playsInline
          loop={loop}
          onClick={toggle}
          onPlay={() => {
            setPlaying(true)
            document.querySelectorAll('video').forEach((v) => {
              if (v !== video.current) v.pause()
            })
            wake()
          }}
          onPause={() => {
            setPlaying(false)
            setHidden(false)
          }}
          onPlaying={() => setBusy(false)}
          onWaiting={() => setBusy(true)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onError={() => {
            setError(true)
            setBusy(false)
          }}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onProgress={(e) => {
            const b = e.currentTarget.buffered
            if (b.length) setBuffer(b.end(b.length - 1))
          }}
          onVolumeChange={(e) => {
            setVolume(e.currentTarget.volume)
            setMuted(e.currentTarget.muted)
          }}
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
        {!playing && !error && (
          <button
            className="centerPlay"
            aria-label="بدء عرض الفيديو"
            onClick={toggle}
          >
            <Play fill="currentColor" />
          </button>
        )}
        {busy && !error && playing && (
          <span className="playerStatus">جارٍ تحميل الفيديو…</span>
        )}
        {error && (
          <button
            className="playerStatus"
            onClick={() => {
              setError(false)
              video.current?.load()
            }}
          >
            تعذّر تشغيل الفيديو · إعادة المحاولة
          </button>
        )}
      </div>
      <div
        className={'controlDeck ' + (hidden && playing ? 'deckHidden' : '')}
        dir="ltr"
        onPointerEnter={wake}
        onFocusCapture={wake}
      >
        <div
          className="seekTrack"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setHover(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)))
          }}
          onPointerLeave={() => setHover(null)}
        >
          <input
            type="range"
            aria-label="موضع التشغيل"
            min="0"
            max={duration || 0}
            step=".1"
            value={time}
            style={
              {
                '--played': (duration ? (time / duration) * 100 : 0) + '%',
                '--buffer': (duration ? (buffer / duration) * 100 : 0) + '%',
              } as CSSProperties
            }
            onChange={(e) => seek(+e.target.value)}
          />
          {hover !== null && (
            <output
              style={{ left: Math.max(5, Math.min(95, hover * 100)) + '%' }}
            >
              {stamp(hover * duration)}
            </output>
          )}
        </div>
        <div className="controlRow">
          {control('تشغيل أو إيقاف', playing ? <Pause /> : <Play />, toggle)}
          {control('العودة للبداية', <RotateCcw />, () => seek(0))}
          <span className="clockRead">
            {stamp(time)} / {stamp(duration)}
          </span>
          <div className="volumeGroup">
            {control(
              'كتم الصوت',
              muted || volume === 0 ? <VolumeX /> : <Volume2 />,
              () => (video.current!.muted = !muted),
              muted,
            )}
            <input
              type="range"
              aria-label="مستوى الصوت"
              title="مستوى الصوت"
              min="0"
              max="1"
              step=".05"
              value={volume}
              onChange={(e) => {
                video.current!.volume = +e.target.value
                video.current!.muted = false
              }}
            />
          </div>
          <span className="controlSpacer" />
          <Choice
            title="سرعة التشغيل"
            aria-label="سرعة التشغيل"
            value={speed}
            onValueChange={(next) => {
              setSpeed(+next)
              video.current!.playbackRate = +next
            }}
          >
            {[0.5, 0.75, 1, 1.25, 1.5].map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </Choice>
          {control('تكرار', <Repeat />, () => setLoop(!loop), loop)}
          {media.captions &&
            control(
              'الترجمة',
              <Captions />,
              () => {
                const t = video.current!.textTracks[0]
                if (t) {
                  t.mode = caption ? 'hidden' : 'showing'
                  setCaption(!caption)
                }
              },
              caption,
            )}
          {pip &&
            control('صورة داخل صورة', <PictureInPicture2 />, async () => {
              try {
                if (document.pictureInPictureElement)
                  await document.exitPictureInPicture()
                else await video.current!.requestPictureInPicture()
              } catch {
                setNotice('صورة داخل صورة غير متاحة لهذا الفيديو')
              }
            })}
          {control(
            'ملء الشاشة',
            full ? <Minimize /> : <Maximize />,
            fullscreen,
          )}
        </div>
      </div>
      {notice && <small role="status">{notice}</small>}
      {media.source?.includes('dvidshub.net') && (
        <small className="credit" dir="ltr">
          The appearance of U.S. Department of War (DoW) visual information does
          not imply or constitute DoW endorsement.
        </small>
      )}
    </div>
  )
}
