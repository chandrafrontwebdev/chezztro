import { avatarTemplate } from './profile.js'

export default function PlayerAvatar({ avatarId, className = '', label = '' }) {
  const look = avatarTemplate(avatarId)
  const longHair = ['long', 'flower', 'braids'].includes(look.hairStyle)
  return (
    <svg className={className} viewBox="0 0 96 96" role="img" aria-label={label || look.name.id}>
      <rect width="96" height="96" fill={look.bg} />
      <circle cx="14" cy="14" r="5" fill="#fffdf5" opacity="0.7" />
      <circle cx="84" cy="20" r="4" fill="#fffdf5" opacity="0.7" />
      {longHair && (
        <path d="M24 40 Q22 12 48 12 Q74 12 72 40 L76 82 L62 82 L64 42 Q48 30 32 42 L34 82 L20 82 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="3" strokeLinejoin="round" />
      )}
      {look.hairStyle === 'hijab' && (
        <path d="M48 8 Q76 8 78 42 Q79 70 68 84 L28 84 Q17 70 18 42 Q20 8 48 8 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="3" />
      )}
      <path d="M16 96 Q22 74 48 74 Q74 74 80 96 Z" fill={look.shirt} stroke="#1c1c28" strokeWidth="3" />
      <circle cx="48" cy="43" r="23" fill={look.skin} stroke="#1c1c28" strokeWidth="3" />
      {look.hairStyle === 'short' && (
        <path d="M25 40 Q27 16 48 16 Q69 16 71 40 Q58 28 48 29 Q38 28 25 40 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {look.hairStyle === 'straight' && (
        <path d="M24 42 Q24 14 48 14 Q72 14 72 42 L64 34 Q48 26 32 34 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {look.hairStyle === 'curly' && (
        <g fill={look.hair} stroke="#1c1c28" strokeWidth="2.5">
          <circle cx="31" cy="29" r="9" />
          <circle cx="43" cy="21" r="10" />
          <circle cx="56" cy="21" r="10" />
          <circle cx="66" cy="30" r="9" />
        </g>
      )}
      {look.hairStyle === 'spiky' && (
        <path d="M25 38 L31 15 L40 28 L48 11 L56 28 L65 15 L71 38 Q48 25 25 38 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {look.hairStyle === 'wavy' && (
        <path d="M24 40 Q26 14 48 15 Q72 14 72 40 Q64 27 54 31 Q44 24 34 31 Q28 34 24 40 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {look.hairStyle === 'bob' && (
        <path d="M23 58 Q20 14 48 13 Q76 14 73 58 L62 58 Q66 34 48 30 Q30 34 34 58 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" strokeLinejoin="round" />
      )}
      {look.hairStyle === 'braids' && (
        <g stroke="#1c1c28" strokeWidth="2.5">
          <path d="M25 40 Q28 15 48 15 Q68 15 71 40 Q58 27 48 28 Q38 27 25 40 Z" fill={look.hair} />
          <path d="M24 42 L19 76" stroke={look.hair} strokeWidth="9" strokeLinecap="round" />
          <path d="M72 42 L77 76" stroke={look.hair} strokeWidth="9" strokeLinecap="round" />
        </g>
      )}
      {look.accessory === 'headband' && (
        <path d="M25 34 Q48 22 71 34 L71 27 Q48 15 25 27 Z" fill="#ff5d8f" stroke="#1c1c28" strokeWidth="2.5" />
      )}
      {look.accessory === 'cap' && (
        <g>
          <path d="M26 32 Q30 13 48 13 Q66 13 70 32 Z" fill="#2ec4b6" stroke="#1c1c28" strokeWidth="3" />
          <rect x="58" y="29" width="26" height="7" rx="3" fill="#1c1c28" />
        </g>
      )}
      <circle cx="39" cy="44" r="3" fill="#1c1c28" />
      <circle cx="57" cy="44" r="3" fill="#1c1c28" />
      <circle cx="32" cy="52" r="4" fill="#ff8fab" opacity="0.55" />
      <circle cx="64" cy="52" r="4" fill="#ff8fab" opacity="0.55" />
      {look.accessory === 'freckles' && (
        <g fill="#c98a5a">
          <circle cx="34" cy="50" r="1.4" /><circle cx="39" cy="52" r="1.4" />
          <circle cx="57" cy="52" r="1.4" /><circle cx="62" cy="50" r="1.4" />
        </g>
      )}
      {look.accessory === 'glasses' && (
        <g fill="none" stroke="#1c1c28" strokeWidth="2.5">
          <circle cx="39" cy="44" r="8" />
          <circle cx="57" cy="44" r="8" />
          <line x1="47" y1="44" x2="49" y2="44" />
        </g>
      )}
      {look.beard ? (
        <path d="M31 50 Q34 72 48 73 Q62 72 65 50 Q56 60 48 60 Q40 60 31 50 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" />
      ) : look.mustache ? (
        <path d="M38 55 Q48 50 58 55 Q52 61 48 58 Q44 61 38 55 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2" />
      ) : (
        <path d="M41 56 Q48 62 55 56" fill="none" stroke="#1c1c28" strokeWidth="3" strokeLinecap="round" />
      )}
      {look.accessory === 'earring' && <circle cx="71" cy="53" r="3.5" fill="#ffd93d" stroke="#1c1c28" strokeWidth="1.5" />}
      {look.accessory === 'pin' && <circle cx="68" cy="30" r="4" fill="#ffd93d" stroke="#1c1c28" strokeWidth="2" />}
      {look.accessory === 'beads' && (
        <g fill="#ffd93d" stroke="#1c1c28" strokeWidth="1.5">
          <circle cx="19" cy="78" r="4" /><circle cx="77" cy="78" r="4" />
        </g>
      )}
      {look.accessory === 'starclip' && (
        <path d="M66 24 L68.5 30 L75 30 L70 34 L72 40 L66 36 L60 40 L62 34 L57 30 L63.5 30 Z" fill="#ffd93d" stroke="#1c1c28" strokeWidth="2" strokeLinejoin="round" />
      )}
      {look.accessory === 'flower' && (
        <g fill="#fffdf5" stroke="#1c1c28" strokeWidth="1.8">
          <circle cx="68" cy="24" r="5" /><circle cx="75" cy="29" r="5" />
          <circle cx="72" cy="37" r="5" /><circle cx="64" cy="35" r="5" />
          <circle cx="69" cy="30" r="3.5" fill="#ffd93d" />
        </g>
      )}
      <path d="M40 82 L48 89 L56 82" fill="none" stroke="#1c1c28" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
