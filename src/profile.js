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
