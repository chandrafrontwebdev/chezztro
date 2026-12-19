export const STORY_CHAPTERS = [
  { id: 1, name: { id: 'Bab 1 · Warung Kopi', en: 'Chapter 1 · Coffee Stall' } },
  { id: 2, name: { id: 'Bab 2 · Klub Kota', en: 'Chapter 2 · City Club' } },
  { id: 3, name: { id: 'Bab 3 · Panggung Dunia', en: 'Chapter 3 · World Stage' } },
  { id: 4, name: { id: 'Bab 4 · Para Grandmaster', en: 'Chapter 4 · The Grandmasters' } },
  { id: 5, name: { id: 'Final · Grandmaster', en: 'Final · Grandmaster' } },
]

export const STORY_OPPONENTS = [
  {
    id: 1, chapter: 1, elo: 300, name: 'Bang Udin',
    title: { id: 'Teman Warung Kopi', en: 'Coffee Stall Friend' },
    look: { skin: '#c98a5e', hair: '#2b2b3a', shirt: '#ffd93d', hairStyle: 'cap', accessory: 'cap', beard: false, glasses: false },
    story: { id: 'Papan plastik, kopi sachet, dan taruhan gorengan dua biji. Di sinilah semuanya mulai.', en: 'A plastic board, instant coffee, and a two-fritter bet. This is where it all starts.' },
    before: { id: 'Santai aja, yang kalah traktir kopi. Yang menang juga traktir kopi.', en: 'Relax, loser buys coffee. Winner also buys coffee.' },
    win: { id: 'Wah, kopinya jadi dua gelas buat lu. Lanjut sana!', en: 'Well, two coffees for you then. Go on!' },
    lose: { id: 'Hehe, gorengan gue belum habis. Coba lagi?', en: 'Hehe, my fritters are not finished yet. Again?' },
  },
  {
    id: 2, chapter: 1, elo: 450, name: 'Pak Slamet',
    title: { id: 'Guru Sekolah', en: 'School Teacher' },
    look: { skin: '#e0aa7e', hair: '#8a8a8a', shirt: '#7fe7dc', hairStyle: 'side', accessory: 'none', beard: false, glasses: true },
    story: { id: 'Pak Slamet ngajarin catur tiap jam istirahat. Beliau selalu bilang: pikir dulu, baru sentuh bidak.', en: 'Pak Slamet teaches chess every break. He always says: think first, then touch a piece.' },
    before: { id: 'Tidak ada langkah asal-asalan di kelas saya.', en: 'No careless moves in my classroom.' },
    win: { id: 'Bagus. Kamu lulus pelajaran pertama: sabar.', en: 'Good. You passed lesson one: patience.' },
    lose: { id: 'Kerjakan ulang, Nak. Pelan-pelan saja.', en: 'Do it again, kid. Take your time.' },
  },
  {
    id: 3, chapter: 1, elo: 600, name: 'Mbak Sari',
    title: { id: 'Juara RT', en: 'Neighborhood Champion' },
    look: { skin: '#d99a6c', hair: '#1c1c28', shirt: '#ff8fab', hairStyle: 'bun', accessory: 'earring', beard: false, glasses: false },
    story: { id: 'Tiga tahun berturut-turut juara lomba 17-an. Warga RT sudah hafal gaya serangannya.', en: 'Three-time independence day champion. The whole neighborhood knows her attacking style.' },
    before: { id: 'Di RT sini, raja juga harus antre.', en: 'In this neighborhood, even kings queue up.' },
    win: { id: 'Oke, gelar RT pindah tangan. Jaga baik-baik ya!', en: 'Okay, the neighborhood title changes hands. Take care of it!' },
    lose: { id: 'Masih gue pegang gelarnya. Latihan lagi sana.', en: 'The title stays with me. Go practice more.' },
  },
  {
    id: 4, chapter: 2, elo: 750, name: 'Coach Bimo',
    title: { id: 'Pelatih Klub Kota', en: 'City Club Coach' },
    look: { skin: '#b97a4e', hair: '#2b2b3a', shirt: '#4ecdc4', hairStyle: 'flat', accessory: 'whistle', beard: true, glasses: false },
    story: { id: 'Klub catur kota pintunya terbuka, tapi Coach Bimo tidak membiarkan siapa pun masuk tanpa tes.', en: 'The city chess club door is open, but Coach Bimo lets nobody in without a test.' },
    before: { id: 'Tunjukkan opening-mu. Jangan ngebut, bangun dulu.', en: 'Show me your opening. Do not rush, build first.' },
    win: { id: 'Masuk. Mulai besok kamu latihan di meja depan.', en: 'You are in. From tomorrow you train at the front table.' },
    lose: { id: 'Belum. Kembali minggu depan, bawa catatan langkahmu.', en: 'Not yet. Come back next week with your move notes.' },
  },
  {
    id: 5, chapter: 2, elo: 900, name: 'Nadia Laras',
    title: { id: 'Ratu Klub', en: 'Queen of the Club' },
    look: { skin: '#e8b48c', hair: '#5a2d82', shirt: '#9b7ede', hairStyle: 'long', accessory: 'crown', beard: false, glasses: false },
    story: { id: 'Nadia memegang papan pertama klub. Menteri-nya selalu datang dari arah yang tidak disangka.', en: 'Nadia holds board one at the club. Her queen always arrives from an unexpected direction.' },
    before: { id: 'Jaga menteri-mu. Atau sekalian, jaga rajamu.', en: 'Guard your queen. Or better, guard your king.' },
    win: { id: 'Papan pertama jadi milikmu malam ini. Selamat.', en: 'Board one is yours tonight. Congratulations.' },
    lose: { id: 'Menteri gue masih punya banyak jalan pulang.', en: 'My queen still has plenty of ways home.' },
  },
  {
    id: 6, chapter: 2, elo: 1050, name: 'Pak Darma',
    title: { id: 'Master Lokal', en: 'Local Master' },
    look: { skin: '#c98a5e', hair: '#e8e8e8', shirt: '#2b2b3a', hairStyle: 'bald', accessory: 'scarf', beard: true, glasses: true },
    story: { id: 'Legenda kota yang sudah pensiun tiga kali, tapi selalu kembali kalau ada penantang baru.', en: 'A city legend who retired three times, but always returns for a new challenger.' },
    before: { id: 'Anak muda selalu buru-buru. Catur tidak suka diburu-buru.', en: 'Young players always hurry. Chess dislikes being hurried.' },
    win: { id: 'Hm. Kota ini punya jagoan baru. Pergilah ke panggung dunia.', en: 'Hm. This city has a new champion. Go to the world stage.' },
    lose: { id: 'Pensiun gue tunda lagi, sepertinya.', en: 'I will postpone my retirement again, it seems.' },
  },
  {
    id: 7, chapter: 3, elo: 1200, name: 'Viswa Anandini',
    title: { id: 'Kilatan dari Selatan', en: 'Lightning from the South' },
    look: { skin: '#a86a42', hair: '#1c1c28', shirt: '#ff9f43', hairStyle: 'wave', accessory: 'none', beard: false, glasses: true },
    story: { id: 'Di panggung dunia, lawan pertamamu bermain secepat kilat tapi tetap rapi.', en: 'On the world stage, your first opponent plays lightning fast yet stays tidy.' },
    before: { id: 'Cepat itu bagus. Cepat dan benar, itu baru catur.', en: 'Fast is good. Fast and correct, that is chess.' },
    win: { id: 'Kilatanmu lebih terang hari ini.', en: 'Your lightning shone brighter today.' },
    lose: { id: 'Kamu berkedip. Di level ini, itu cukup.', en: 'You blinked. At this level, that is enough.' },
  },
  {
    id: 8, chapter: 3, elo: 1350, name: 'Ding Lirenzo',
    title: { id: 'Tembok Tenang', en: 'The Quiet Wall' },
    look: { skin: '#f0c8a0', hair: '#1c1c28', shirt: '#54a0ff', hairStyle: 'flat', accessory: 'none', beard: false, glasses: false },
    story: { id: 'Ding Lirenzo hampir tidak pernah bicara. Papannya yang bicara, pelan dan pasti.', en: 'Ding Lirenzo rarely speaks. His board speaks, slowly and surely.' },
    before: { id: '...', en: '...' },
    win: { id: '...Bagus. Tembokku retak.', en: '...Good. My wall has cracked.' },
    lose: { id: '...Temboknya masih berdiri.', en: '...The wall still stands.' },
  },
  {
    id: 9, chapter: 3, elo: 1500, name: 'Fabiano Karuana',
    title: { id: 'Arsitek Opening', en: 'Opening Architect' },
    look: { skin: '#e8b48c', hair: '#3a2a1c', shirt: '#5f27cd', hairStyle: 'side', accessory: 'bowtie', beard: false, glasses: false },
    story: { id: 'Setiap opening-nya seperti gedung yang digambar rapi sampai langkah ke-20.', en: 'Every opening of his is like a building drawn neatly to move twenty.' },
    before: { id: 'Aku sudah menyiapkan ini sejak semalam. Mungkin sejak tahun lalu.', en: 'I prepared this since last night. Maybe since last year.' },
    win: { id: 'Gedungku roboh di lantai yang tidak kuduga.', en: 'My building fell on a floor I did not expect.' },
    lose: { id: 'Sesuai gambar. Selalu sesuai gambar.', en: 'As drawn. Always as drawn.' },
  },
  {
    id: 10, chapter: 3, elo: 1650, name: 'Alireza Firuja',
    title: { id: 'Bintang Muda', en: 'Young Star' },
    look: { skin: '#d99a6c', hair: '#1c1c28', shirt: '#ee5253', hairStyle: 'spiky', accessory: 'headphones', beard: false, glasses: false },
    story: { id: 'Masih muda, sudah ditakuti semua orang. Alireza menyerang seperti tidak ada hari esok.', en: 'Still young, already feared by everyone. Alireza attacks like there is no tomorrow.' },
    before: { id: 'Ayo, jangan cuma bertahan. Serang balik!', en: 'Come on, do not just defend. Counterattack!' },
    win: { id: 'Gila sih. Oke, kamu memang naik level.', en: 'That was crazy. Okay, you really leveled up.' },
    lose: { id: 'Terlalu lambat, bro. Dunia bergerak cepat.', en: 'Too slow, bro. The world moves fast.' },
  },
  {
    id: 11, chapter: 3, elo: 1800, name: 'Hikaru Nakamuda',
    title: { id: 'Raja Streaming', en: 'Streaming King' },
    look: { skin: '#f0c8a0', hair: '#2b2b3a', shirt: '#222f3e', hairStyle: 'messy', accessory: 'headset', beard: false, glasses: false },
    story: { id: 'Ribuan orang menonton Hikaru bermain sambil bercanda. Di balik candanya, hitungannya tajam.', en: 'Thousands watch Hikaru joke while playing. Behind the jokes, his calculation is sharp.' },
    before: { id: 'Chat, lihat ini. Dia pikir dia bisa menang.', en: 'Chat, look at this. He thinks he can win.' },
    win: { id: 'Chat... dia beneran menang. GG.', en: 'Chat... he actually won. GG.' },
    lose: { id: 'Itu tadi gratis, chat. Gratis.', en: 'That was free, chat. Free.' },
  },
  {
    id: 12, chapter: 4, elo: 1950, name: 'Anatoly Karpot',
    title: { id: 'Mesin Posisi', en: 'Positional Machine' },
    look: { skin: '#f2d0ae', hair: '#6e4a2f', shirt: '#576574', hairStyle: 'side', accessory: 'none', beard: false, glasses: false },
    story: { id: 'Anatoly tidak menyerang. Dia mengecilkan ruangmu sedikit demi sedikit sampai tidak ada udara.', en: 'Anatoly does not attack. He shrinks your space little by little until there is no air.' },
    before: { id: 'Posisi yang baik menang sendiri. Aku hanya menunggu.', en: 'A good position wins by itself. I only wait.' },
    win: { id: 'Mesinku berhenti. Itu jarang terjadi.', en: 'My machine stopped. That rarely happens.' },
    lose: { id: 'Pelan, pasti, selesai. Seperti biasa.', en: 'Slow, sure, finished. As always.' },
  },
  {
    id: 13, chapter: 4, elo: 2100, name: 'Garry Kasparop',
    title: { id: 'Singa dari Timur', en: 'Lion from the East' },
    look: { skin: '#e0aa7e', hair: '#1c1c28', shirt: '#b71540', hairStyle: 'wave', accessory: 'none', beard: false, glasses: false },
    story: { id: 'Garry menatap papan seperti singa menatap mangsa. Serangannya datang bergelombang.', en: 'Garry stares at the board like a lion at prey. His attacks come in waves.' },
    before: { id: 'Catur adalah perang. Dan aku tidak datang untuk seri.', en: 'Chess is war. And I did not come to draw.' },
    win: { id: 'Singa tua mengakui singa muda. Pergilah.', en: 'The old lion acknowledges the young one. Go.' },
    lose: { id: 'Masih terlalu pagi untuk merebut takhtaku.', en: 'Still too early to take my throne.' },
  },
  {
    id: 14, chapter: 4, elo: 2250, name: 'Bobby Pischer',
    title: { id: 'Jenius Penyendiri', en: 'Lone Genius' },
    look: { skin: '#f2d0ae', hair: '#4a3220', shirt: '#079992', hairStyle: 'flat', accessory: 'none', beard: false, glasses: false },
    story: { id: 'Bobby bermain seolah papan ini satu-satunya tempat yang masuk akal di dunia.', en: 'Bobby plays as if this board is the only sensible place in the world.' },
    before: { id: 'Aku tidak percaya psikologi. Aku percaya langkah bagus.', en: 'I do not believe in psychology. I believe in good moves.' },
    win: { id: 'Langkahmu... bagus. Itu pujian tertinggi dariku.', en: 'Your moves... were good. That is my highest praise.' },
    lose: { id: 'Kamu bermain melawan bidakku. Seharusnya melawan rencanaku.', en: 'You played against my pieces. You should have played against my plan.' },
  },
  {
    id: 15, chapter: 4, elo: 2400, name: 'Magnus Karsen',
    title: { id: 'Raja Akhir Permainan', en: 'Endgame King' },
    look: { skin: '#f5d7b8', hair: '#c9a227', shirt: '#1e3791', hairStyle: 'messy', accessory: 'crown', beard: true, glasses: false },
    story: { id: 'Magnus bisa menang dari posisi yang kata semua orang remis. Akhir permainan adalah kerajaannya.', en: 'Magnus can win positions everyone calls drawn. The endgame is his kingdom.' },
    before: { id: 'Remis? Di papanku tidak ada kata itu.', en: 'Draw? That word does not exist on my board.' },
    win: { id: 'Oke. Sekarang cuma ada satu orang di atasmu. Dan dia robot.', en: 'Okay. Now only one stands above you. And he is a robot.' },
    lose: { id: 'Sudah kubilang, akhir permainan itu milikku.', en: 'I told you, the endgame belongs to me.' },
  },
  {
    id: 16, chapter: 5, elo: 2600, name: 'CHEZZY',
    title: { id: 'Grandmaster Terakhir', en: 'The Final Grandmaster' },
    look: { skin: '#7fe7dc', hair: '#ffd93d', shirt: '#ff5d8f', hairStyle: 'antenna', accessory: 'crown', beard: false, glasses: false },
    story: { id: 'Maskot yang menemanimu sejak warung kopi ternyata Grandmaster terakhir. CHEZZY memakai mahkotanya.', en: 'The mascot who followed you since the coffee stall is the final Grandmaster. CHEZZY wears his crown.' },
    before: { id: 'Dari warung kopi sampai sini. Ayo, tunjukkan kamu layak jadi Grandmaster!', en: 'From the coffee stall to here. Come on, show me you deserve to be Grandmaster!' },
    win: { id: 'Kamu menang... GRANDMASTER! Aku bangga padamu, petualang.', en: 'You won... GRANDMASTER! I am proud of you, adventurer.' },
    lose: { id: 'Belum, petualang. Takhta ini menunggu langkah terbaikmu.', en: 'Not yet, adventurer. This throne awaits your best moves.' },
  },
]

export const PLAYER_TITLES = [
  { cleared: 0, name: { id: 'Pemula', en: 'Beginner' } },
  { cleared: 1, name: { id: 'Anak Warung', en: 'Coffee Stall Kid' } },
  { cleared: 3, name: { id: 'Pemain Klub', en: 'Club Player' } },
  { cleared: 6, name: { id: 'Bintang Kota', en: 'City Star' } },
  { cleared: 9, name: { id: 'Master Nasional', en: 'National Master' } },
  { cleared: 12, name: { id: 'Calon Grandmaster', en: 'Grandmaster Candidate' } },
  { cleared: 15, name: { id: 'Penakluk Raja', en: 'King Slayer' } },
  { cleared: 16, name: { id: 'Grandmaster', en: 'Grandmaster' } },
]

export function playerTitle(progress, lang = 'id') {
  const cleared = Object.keys(normalizeStory(progress).stars).length
  let current = PLAYER_TITLES[0]
  for (const title of PLAYER_TITLES) {
    if (cleared >= title.cleared) current = title
  }
  return current.name[lang] || current.name.id
}

export function emptyStory() {
  return { unlocked: 1, stars: {} }
}

export function normalizeStory(raw) {
  const base = emptyStory()
  if (!raw || typeof raw !== 'object') return base
  const unlocked = Math.max(1, Math.min(STORY_OPPONENTS.length, Number(raw.unlocked) || 1))
  const stars = {}
  for (const opponent of STORY_OPPONENTS) {
    const value = Number(raw.stars?.[opponent.id] ?? raw.stars?.[String(opponent.id)] ?? 0)
    if (value > 0) stars[opponent.id] = Math.max(0, Math.min(3, value))
  }
  return { unlocked, stars }
}

export function mergeStory(a, b) {
  const left = normalizeStory(a)
  const right = normalizeStory(b)
  const stars = { ...left.stars }
  for (const [stageId, value] of Object.entries(right.stars)) {
    stars[stageId] = Math.max(stars[stageId] || 0, value)
  }
  return { unlocked: Math.max(left.unlocked, right.unlocked), stars }
}

export function applyStoryWin(progress, stageId, starsEarned) {
  const current = normalizeStory(progress)
  const stars = {
    ...current.stars,
    [stageId]: Math.max(current.stars[stageId] || 0, Math.max(1, Math.min(3, starsEarned))),
  }
  return {
    unlocked: Math.max(current.unlocked, Math.min(STORY_OPPONENTS.length, stageId + 1)),
    stars,
  }
}

export function totalStoryStars(progress) {
  return Object.values(normalizeStory(progress).stars).reduce((sum, value) => sum + value, 0)
}


export function storyTimeControl(stage) {
  if (!stage) return { minutes: 10, increment: 2 }
  if (stage.chapter <= 2) return { minutes: 10, increment: 2 }
  if (stage.chapter <= 4) return { minutes: 15, increment: 10 }
  return { minutes: 20, increment: 10 }
}
