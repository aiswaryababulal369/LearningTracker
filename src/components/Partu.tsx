import { useEffect, useId, useState, type ReactNode } from 'react';
import type { Mood } from '../lib/mood';

type Face = Mood | 'tickled';

const INK = '#0b1a26';
const line = (width: number) => ({ fill: 'none', stroke: INK, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round' }) as const;

const roundEyes = (
  <g className="partu-eyes">
    <circle cx="117" cy="134" r="10.5" fill={INK} />
    <circle cx="203" cy="134" r="10.5" fill={INK} />
    <circle cx="120.500" cy="130" r="3.400" fill="#fff" />
    <circle cx="206.500" cy="130" r="3.400" fill="#fff" />
  </g>
);
const openMouth = (
  <>
    <path d="M143 156q17 7 34 0q-1 24-17 24t-17-24Z" fill={INK} />
    <path d="M151 173q9-8 18 0q-3 6-9 6t-9-6Z" fill="#ff8fa3" />
  </>
);

const EYES: Record<Face, ReactNode> = {
  calm: roundEyes,
  anxious: (
    <>
      <g className="partu-look">
        <circle cx="117" cy="136" r="13.5" fill={INK} />
        <circle cx="203" cy="136" r="13.5" fill={INK} />
        <circle cx="121" cy="130" r="5" fill="#fff" /><circle cx="112" cy="141" r="2.800" fill="#fff" />
        <circle cx="207" cy="130" r="5" fill="#fff" /><circle cx="198" cy="141" r="2.800" fill="#fff" />
      </g>
      <path d="M98 116q12-3 23-12M222 116q-12-3-23-12" {...line(5)} />
    </>
  ),
  cheering: (
    <g className="partu-eyes">
      {[117, 203].map((x) => (
        <g key={x}>
          <circle cx={x} cy="133" r="13" fill={INK} />
          <path d={`M${x + 2} 122l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z`} fill="#fff" />
          <circle cx={x - 5} cy="139" r="2.600" fill="#fff" />
        </g>
      ))}
    </g>
  ),
  celebrating: <path d="M103 139q14-18 28 0M189 139q14-18 28 0" {...line(6.5)} />,
  tickled: <path d="M106 125l21 9-21 9M214 125l-21 9 21 9" {...line(6.5)} />,
};

const MOUTH: Record<Face, ReactNode> = {
  calm: <path d="M160 153q-1 11-12 10M160 153q1 11 12 10" {...line(4.5)} />,
  anxious: <path d="M143 168q6-8 11.500 0t11.500 0 11 0" {...line(4.5)} />,
  cheering: openMouth,
  celebrating: openMouth,
  tickled: openMouth,
};

/** Partu's drawing. `face` picks the expression and pose; see PartuScene for the one you can tickle. */
export function Partu({ face = 'calm', className = '' }: { face?: Face; className?: string }) {
  const id = useId();
  const fill = (name: string) => `url(#${id}${name})`;
  const armsUp = face === 'cheering' || face === 'celebrating';
  const droop = face === 'anxious' ? 17 : 0;

  return (
    <svg viewBox="0 0 320 340" className={`overflow-visible ${className}`} role="img" aria-label={`Partu the cat, ${face}`}>
      <defs>
        <radialGradient id={`${id}disc`} cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor="#d9f3ff" /><stop offset="0.55" stopColor="#5cc8fb" /><stop offset="1" stopColor="#0c9be6" />
        </radialGradient>
        <radialGradient id={`${id}head`} cx="42%" cy="28%" r="80%">
          <stop offset="0" stopColor="#fff" /><stop offset="0.5" stopColor="#cdeeff" /><stop offset="1" stopColor="#6ec6f2" />
        </radialGradient>
        <linearGradient id={`${id}body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9e0fc" /><stop offset="0.5" stopColor="#3fb4f0" /><stop offset="1" stopColor="#0b7fc4" />
        </linearGradient>
        <radialGradient id={`${id}paw`} cx="45%" cy="30%" r="75%">
          <stop offset="0" stopColor="#bfe9ff" /><stop offset="1" stopColor="#2a9fe0" />
        </radialGradient>
        <linearGradient id={`${id}limb`} gradientUnits="userSpaceOnUse" x1="0" y1="180" x2="0" y2="310">
          <stop offset="0" stopColor="#d9f3ff" /><stop offset="0.6" stopColor="#3fb4f0" /><stop offset="1" stopColor="#0b7fc4" />
        </linearGradient>
      </defs>

      <circle cx="160" cy="150" r="142" fill={fill('disc')} />
      <ellipse cx="160" cy="324" rx="104" ry="10" fill="#000" opacity="0.45" />

      <g className={`partu-${face}`}>
        <path
          className="partu-tail"
          d={armsUp ? 'M222 298c36 6 66-4 70-38' : 'M222 296c44 4 62-30 50-62-6-17-2-30 8-38'}
          fill="none" stroke={fill('limb')} strokeWidth="27" strokeLinecap="round"
        />
        {armsUp && [1, -1].map((side) => (
          <g key={side} transform={side === 1 ? undefined : 'translate(320 0) scale(-1 1)'}>
            <g className="partu-arm">
              <path d="M104 240C76 236 56 216 46 186" fill="none" stroke={fill('limb')} strokeWidth="29" strokeLinecap="round" />
              <circle cx="45" cy="183" r="18" fill={fill('paw')} />
              <path d="M39 170v9M50 170v9" {...line(4)} />
            </g>
          </g>
        ))}
        <path d="M160 168c-52 0-78 48-78 100 0 38 26 54 78 54s78-16 78-54c0-52-26-100-78-100Z" fill={fill('body')} />
        <ellipse cx="160" cy="258" rx="38" ry="46" fill="#e6f7ff" opacity="0.5" />
        {[122, 198].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="305" rx="31" ry="20" fill={fill('paw')} />
            <path d={`M${x - 8} 308v9M${x + 8} 308v9`} {...line(4.5)} />
          </g>
        ))}

        <g transform={`rotate(${face === 'anxious' ? 3 : -5} 160 130)`}>
          <g transform={`rotate(${-droop} 112 96)`}>
            <path d="M78 104C70 66 74 36 88 32c14-3 38 18 54 40Z" fill={fill('head')} />
            <path d="M90 84c-4-20-3-34 3-36 6-1 17 9 26 20Z" fill="#4dbcf3" opacity="0.75" />
          </g>
          <g transform={`rotate(${droop} 208 96)`}>
            <path d="M242 104c8-38 4-68-10-72-14-3-38 18-54 40Z" fill={fill('head')} />
            <path d="M230 84c4-20 3-34-3-36-6-1-17 9-26 20Z" fill="#4dbcf3" opacity="0.75" />
          </g>
          <ellipse cx="160" cy="130" rx="98" ry="74" fill={fill('head')} />
          {face === 'celebrating' ? (
            <g>
              <path d="M132 66L166 4l26 64q-30 12-60-2Z" fill="#ffd166" />
              <path d="M146 41l33-2 6 13-45 4Z" fill="#ff8fa3" />
              <circle cx="166" cy="5" r="9" fill="#fff" />
            </g>
          ) : (
            <path d="M148 64v16M160 61v21M172 64v16" stroke="#2f9fdc" strokeWidth="6" strokeLinecap="round" />
          )}
          {EYES[face]}
          <g fill={face === 'tickled' || armsUp ? '#ff9fb2' : '#38bdf8'} opacity={face === 'tickled' || armsUp ? 0.6 : 0.45}>
            <ellipse cx="96" cy="157" rx="13" ry="8" /><ellipse cx="224" cy="157" rx="13" ry="8" />
          </g>
          <path d="M153 146h14l-7 7Z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {MOUTH[face]}
          <path d="M82 134l-25-5M82 147l-25 4M238 134l25-5M238 147l25 4" {...line(4.5)} />
          {face === 'anxious' && <path className="partu-sweat" d="M246 72q15 20 0 26-15-6 0-26Z" fill="#e6f7ff" stroke="#38bdf8" strokeWidth="2.500" />}
        </g>

        <path d="M106 196q54 27 108 0" {...line(9)} />
        <circle cx="160" cy="216" r="11" fill="#ffd166" />
        <path d="M160 217v8M152 213h16" stroke="#8a5a00" strokeWidth="2.500" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const CONFETTI = ['#38bdf8', '#ffd166', '#ff8fa3', '#b5e6ff', '#b3b5ff', '#7ee2b8'];

/** Partu on the landing screen: shows the mood of the day, says something, and can be tickled. */
export function PartuScene({ mood, says }: { mood: Mood; says: string | null }) {
  const [tickles, setTickles] = useState(0);
  const [tickled, setTickled] = useState(false);

  useEffect(() => {
    if (tickles === 0) return;
    setTickled(true);
    const timer = setTimeout(() => setTickled(false), 1800);
    return () => clearTimeout(timer);
  }, [tickles]);

  const speech = tickled ? 'Hehe, that tickles!' : says;
  return (
    <div className="relative mx-auto w-52 pt-12 sm:w-full sm:max-w-80">
      <button type="button" aria-label="Tickle Partu" onClick={() => setTickles(tickles + 1)} className="block w-full touch-manipulation rounded-full">
        <Partu face={tickled ? 'tickled' : mood} className="w-full" />
      </button>
      {speech && (
        <p key={speech} role="status" className="speech absolute top-0 left-1/2 w-max max-w-[80vw] rounded-2xl bg-ink px-4 py-2 text-sm font-medium text-brand-ink">
          {speech}
        </p>
      )}
      {mood === 'celebrating' && (
        <div aria-hidden className="pointer-events-none absolute -inset-x-16 inset-y-0">
          {Array.from({ length: 30 }, (_, i) => (
            <span
              key={i}
              className="confetti"
              style={{
                left: `${(i * 37) % 100}%`,
                background: CONFETTI[i % CONFETTI.length],
                animationDelay: `${((i * 13) % 30) / 10}s`,
                animationDuration: `${3 + ((i * 7) % 20) / 10}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Just the face, for the logo. */
export function PartuFace({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden>
      <path d="M6 20C4 10 5 3 8 2c3 0 8 4 11 8h10c3-4 8-8 11-8 3 1 4 8 2 18 0 11-8 18-18 18S6 31 6 20Z" fill="#fff" />
      <circle cx="16" cy="21" r="2.400" fill="#0b0c0e" />
      <circle cx="32" cy="21" r="2.400" fill="#0b0c0e" />
      <path d="M24 24q-.5 3-3.500 2.500M24 24q.5 3 3.500 2.500M11 24l-8-1M11 27l-7 2M37 24l8-1M37 27l7 2" fill="none" stroke="#38bdf8" strokeWidth="1.800" strokeLinecap="round" />
    </svg>
  );
}
