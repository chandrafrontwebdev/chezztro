export const COUNTRIES = [
  { code: 'ID', name: { id: 'Indonesia', en: 'Indonesia' } },
  { code: 'MY', name: { id: 'Malaysia', en: 'Malaysia' } },
  { code: 'SG', name: { id: 'Singapura', en: 'Singapore' } },
  { code: 'PH', name: { id: 'Filipina', en: 'Philippines' } },
  { code: 'TH', name: { id: 'Thailand', en: 'Thailand' } },
  { code: 'VN', name: { id: 'Vietnam', en: 'Vietnam' } },
  { code: 'JP', name: { id: 'Jepang', en: 'Japan' } },
  { code: 'KR', name: { id: 'Korea Selatan', en: 'South Korea' } },
  { code: 'CN', name: { id: 'Tiongkok', en: 'China' } },
  { code: 'IN', name: { id: 'India', en: 'India' } },
  { code: 'AU', name: { id: 'Australia', en: 'Australia' } },
  { code: 'NZ', name: { id: 'Selandia Baru', en: 'New Zealand' } },
  { code: 'GB', name: { id: 'Inggris', en: 'United Kingdom' } },
  { code: 'DE', name: { id: 'Jerman', en: 'Germany' } },
  { code: 'FR', name: { id: 'Prancis', en: 'France' } },
  { code: 'ES', name: { id: 'Spanyol', en: 'Spain' } },
  { code: 'IT', name: { id: 'Italia', en: 'Italy' } },
  { code: 'NL', name: { id: 'Belanda', en: 'Netherlands' } },
  { code: 'US', name: { id: 'Amerika Serikat', en: 'United States' } },
  { code: 'CA', name: { id: 'Kanada', en: 'Canada' } },
  { code: 'BR', name: { id: 'Brasil', en: 'Brazil' } },
  { code: 'MX', name: { id: 'Meksiko', en: 'Mexico' } },
  { code: 'AR', name: { id: 'Argentina', en: 'Argentina' } },
  { code: 'ZA', name: { id: 'Afrika Selatan', en: 'South Africa' } },
  { code: 'EG', name: { id: 'Mesir', en: 'Egypt' } },
  { code: 'SA', name: { id: 'Arab Saudi', en: 'Saudi Arabia' } },
  { code: 'AE', name: { id: 'Uni Emirat Arab', en: 'United Arab Emirates' } },
  { code: 'TR', name: { id: 'Turki', en: 'Türkiye' } },
  { code: 'RU', name: { id: 'Rusia', en: 'Russia' } },
  { code: 'UA', name: { id: 'Ukraina', en: 'Ukraine' } },
  { code: 'PL', name: { id: 'Polandia', en: 'Poland' } },
  { code: 'SE', name: { id: 'Swedia', en: 'Sweden' } },
]

export function flagEmoji(code) {
  if (!code || code.length !== 2) return ''
  return String.fromCodePoint(...[...code.toUpperCase()].map((letter) => 127397 + letter.charCodeAt(0)))
}

export function validUsername(username) {
  return /^[A-Za-z0-9_]{3,16}$/.test(username || '')
}

export const AVATAR_TEMPLATES = [
  { id: 'kopi-pagi', gender: 'm', name: { id: 'Si Kopi Pagi', en: 'Morning Coffee Guy' }, skin: '#b97a4e', hair: '#241a14', hairStyle: 'short', shirt: '#2ec4b6', bg: '#ffe3a3', accessory: 'headband' },
  { id: 'kacamata-bulat', gender: 'm', name: { id: 'Si Kacamata Bulat', en: 'Round Glasses Guy' }, skin: '#f2c79b', hair: '#17171f', hairStyle: 'straight', shirt: '#7fe7dc', bg: '#c3d9ff', accessory: 'glasses' },
  { id: 'anting-emas', gender: 'm', name: { id: 'Si Anting Emas', en: 'Gold Earring Guy' }, skin: '#6e3f22', hair: '#120d0a', hairStyle: 'curly', shirt: '#ffd93d', bg: '#ffb3c7', accessory: 'earring', beard: true },
  { id: 'rambut-jagung', gender: 'm', name: { id: 'Si Rambut Jagung', en: 'Corn Hair Guy' }, skin: '#ffd9b3', hair: '#f2c14e', hairStyle: 'spiky', shirt: '#ff8fab', bg: '#b8f1e8', accessory: 'freckles' },
  { id: 'topi-balik', gender: 'm', name: { id: 'Si Topi Balik', en: 'Backwards Cap Guy' }, skin: '#c98a5a', hair: '#3a2415', hairStyle: 'wavy', shirt: '#ff7b54', bg: '#e3c8ff', accessory: 'cap', mustache: true },
  { id: 'kerudung-pink', gender: 'f', name: { id: 'Si Kerudung Pink', en: 'Pink Scarf Girl' }, skin: '#c98a5a', hair: '#ff8fab', hairStyle: 'hijab', shirt: '#2ec4b6', bg: '#ffe3ee', accessory: 'pin' },
  { id: 'rambut-panjang', gender: 'f', name: { id: 'Si Rambut Panjang', en: 'Long Hair Girl' }, skin: '#a86638', hair: '#1c1210', hairStyle: 'long', shirt: '#ffd93d', bg: '#c3d9ff', accessory: 'earring' },
  { id: 'kepang-dua', gender: 'f', name: { id: 'Si Kepang Dua', en: 'Twin Braids Girl' }, skin: '#5d341e', hair: '#140d0a', hairStyle: 'braids', shirt: '#7fe7dc', bg: '#ffe3a3', accessory: 'beads' },
  { id: 'jepit-bintang', gender: 'f', name: { id: 'Si Jepit Bintang', en: 'Star Clip Girl' }, skin: '#f7cf9f', hair: '#2b1a12', hairStyle: 'bob', shirt: '#ffb3c7', bg: '#b8f1e8', accessory: 'starclip' },
  { id: 'bunga-kamboja', gender: 'f', name: { id: 'Si Bunga Kamboja', en: 'Frangipani Girl' }, skin: '#b97a4e', hair: '#241a14', hairStyle: 'flower', shirt: '#ff7b54', bg: '#e3c8ff', accessory: 'flower' },
]

export function avatarTemplate(id) {
  return AVATAR_TEMPLATES.find((template) => template.id === id) || AVATAR_TEMPLATES[0]
}

export function validAvatarId(id) {
  return AVATAR_TEMPLATES.some((template) => template.id === id)
}
