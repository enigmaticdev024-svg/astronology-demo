/**
 * Mock of the client's Google Drive text library.
 * In production: one Google Doc (or one section) per transit, named exactly like the key,
 * e.g. "Saturn square Sun". The backend syncs them and matches by key.
 *
 * Here: a handful of hand-written entries + generated placeholder texts for the rest.
 * Some keys are deliberately missing (Chiron house transits, Moon sextiles) so the
 * admin "missing texts" report has something to show.
 */
import { ASPECTS, NATAL_POINTS, TRANSIT_PLANETS, type Aspect, type NatalPoint, type Planet } from '../astro/types'
import { ordinal } from '../astro/ordinal'

export type Lang = 'en' | 'de'
export interface TextEntry { title: string; core: string; full: string }
export interface LibraryEntry { key: string; en: TextEntry; de: TextEntry; doc: string; handwritten: boolean }

type Bi = { en: string; de: string }

const P: Record<Planet, { force: Bi; core: Bi; body: Bi }> = {
  Sun: {
    force: { en: 'A spotlight', de: 'Ein Scheinwerfer' },
    core: { en: 'Attention and energy gather around this theme for a few days.', de: 'Aufmerksamkeit und Energie sammeln sich für ein paar Tage um dieses Thema.' },
    body: { en: 'This is a short, bright phase. What usually runs in the background moves into the foreground and asks to be seen. Use the extra vitality consciously: what you start now carries your personal signature.', de: 'Eine kurze, helle Phase. Was sonst im Hintergrund läuft, rückt nach vorne und will gesehen werden. Nutze die zusätzliche Lebenskraft bewusst: Was du jetzt beginnst, trägt deine persönliche Handschrift.' },
  },
  Moon: {
    force: { en: 'An emotional wave', de: 'Eine Gefühlswelle' },
    core: { en: 'A brief mood that colours your day — notice it, don\'t fight it.', de: 'Eine kurze Stimmung, die deinen Tag färbt – nimm sie wahr, statt dagegen anzukämpfen.' },
    body: { en: 'For a few hours your feelings are closer to the surface. Reactions come faster, needs speak louder. This is not a turning point but a mirror: it shows you what you need right now.', de: 'Für einige Stunden liegen deine Gefühle näher an der Oberfläche. Reaktionen kommen schneller, Bedürfnisse sprechen lauter. Kein Wendepunkt, sondern ein Spiegel: Er zeigt dir, was du gerade brauchst.' },
  },
  Mercury: {
    force: { en: 'Fresh ideas', de: 'Neue Gedanken' },
    core: { en: 'Conversations, messages and ideas carry unusual weight now.', de: 'Gespräche, Nachrichten und Ideen haben gerade besonderes Gewicht.' },
    body: { en: 'Your mind is busy with this theme. Talk it through, write it down, ask the question you have been postponing. Decisions made now benefit from a second look a few days later.', de: 'Dein Kopf ist mit diesem Thema beschäftigt. Sprich darüber, schreib es auf, stell die Frage, die du aufgeschoben hast. Entscheidungen von jetzt profitieren von einem zweiten Blick einige Tage später.' },
  },
  Venus: {
    force: { en: 'Love and pleasure', de: 'Liebe und Genuss' },
    core: { en: 'Harmony, beauty and connection become easier to find.', de: 'Harmonie, Schönheit und Verbindung sind jetzt leichter zu finden.' },
    body: { en: 'A softer tone enters this part of your life. People respond warmly, and you are more open to receiving. Enjoy it, and ask yourself what you truly value.', de: 'Ein weicherer Ton zieht in diesen Lebensbereich ein. Menschen reagieren herzlich, und du bist offener fürs Empfangen. Genieße es – und frag dich, was dir wirklich wertvoll ist.' },
  },
  Mars: {
    force: { en: 'A surge of drive', de: 'Ein Energieschub' },
    core: { en: 'Energy and impatience rise — channel them into action.', de: 'Energie und Ungeduld steigen – lenke sie in Handlung.' },
    body: { en: 'Something in you wants to move. Used well, this is courage and momentum; ignored, it becomes irritation. Pick one concrete goal and push it forward.', de: 'Etwas in dir will in Bewegung kommen. Gut genutzt ist das Mut und Schwung; ignoriert wird es zu Gereiztheit. Wähle ein konkretes Ziel und bring es voran.' },
  },
  Jupiter: {
    force: { en: 'Expansion', de: 'Wachstum' },
    core: { en: 'Doors open and confidence grows — think bigger than usual.', de: 'Türen öffnen sich und Vertrauen wächst – denk größer als sonst.' },
    body: { en: 'This is a period of growth and opportunity. Luck tends to follow those who say yes. The only risk is overdoing it: promise what you can keep, then let yourself be generously surprised.', de: 'Eine Zeit des Wachstums und der Chancen. Glück folgt oft denen, die Ja sagen. Das einzige Risiko ist Übermaß: Versprich, was du halten kannst – und lass dich dann großzügig überraschen.' },
  },
  Saturn: {
    force: { en: 'A season of maturity', de: 'Eine Zeit der Reife' },
    core: { en: 'Life asks for commitment and structure — what you build now lasts.', de: 'Das Leben verlangt Verbindlichkeit und Struktur – was du jetzt aufbaust, hat Bestand.' },
    body: { en: 'This is a slow, serious chapter. Shortcuts stop working and responsibilities become visible. It can feel heavy, but it is also deeply clarifying: you learn what is truly yours and you build foundations that carry you for years.', de: 'Ein langsames, ernstes Kapitel. Abkürzungen funktionieren nicht mehr, Verantwortung wird sichtbar. Das kann sich schwer anfühlen, ist aber zutiefst klärend: Du erkennst, was wirklich zu dir gehört, und legst Fundamente, die dich jahrelang tragen.' },
  },
  Chiron: {
    force: { en: 'A healing journey', de: 'Ein Heilungsweg' },
    core: { en: 'An old sensitivity resurfaces so it can finally be healed.', de: 'Eine alte Verletzlichkeit taucht auf, damit sie endlich heilen kann.' },
    body: { en: 'Something tender is touched. Instead of hiding it, treat it with patience — this is where your deepest compassion and wisdom are born. What once hurt can become your gift to others.', de: 'Etwas Empfindliches wird berührt. Statt es zu verstecken, begegne ihm mit Geduld – hier entstehen dein tiefstes Mitgefühl und deine Weisheit. Was einst wehtat, kann zu deinem Geschenk für andere werden.' },
  },
  Uranus: {
    force: { en: 'Sudden change', de: 'Plötzlicher Wandel' },
    core: { en: 'Expect the unexpected — freedom is calling you.', de: 'Rechne mit dem Unerwarteten – die Freiheit ruft.' },
    body: { en: 'Old patterns loosen, sometimes abruptly. Surprises, new people and new ideas break routines that had become too tight. Stay flexible: what feels like disruption is often liberation.', de: 'Alte Muster lösen sich, manchmal abrupt. Überraschungen, neue Menschen und Ideen brechen Routinen auf, die zu eng geworden sind. Bleib beweglich: Was sich wie eine Störung anfühlt, ist oft Befreiung.' },
  },
  Neptune: {
    force: { en: 'Dreams and intuition', de: 'Träume und Intuition' },
    core: { en: 'Boundaries soften — trust your intuition, but check the facts.', de: 'Grenzen werden weicher – vertraue deiner Intuition, prüfe aber die Fakten.' },
    body: { en: 'A dreamy, sensitive phase. Inspiration, longing and spirituality grow, while clarity may fade at times. Give yourself room for creativity and rest, and postpone decisions that need sharp vision.', de: 'Eine träumerische, feinfühlige Phase. Inspiration, Sehnsucht und Spiritualität wachsen, während Klarheit zeitweise verschwimmt. Gib dir Raum für Kreativität und Ruhe und verschiebe Entscheidungen, die einen klaren Blick brauchen.' },
  },
  Pluto: {
    force: { en: 'Deep transformation', de: 'Tiefe Verwandlung' },
    core: { en: 'Something fundamental is ending so something more powerful can begin.', de: 'Etwas Grundlegendes endet, damit etwas Kraftvolleres beginnen kann.' },
    body: { en: 'One of the most profound transits there is. It works slowly and goes to the root. Power, control and letting go become central themes. Resistance makes it harder; surrender makes you stronger than before.', de: 'Einer der tiefgreifendsten Transite überhaupt. Er wirkt langsam und geht an die Wurzel. Macht, Kontrolle und Loslassen werden zu zentralen Themen. Widerstand macht es schwerer; Hingabe macht dich stärker als zuvor.' },
  },
}

const N: Record<NatalPoint, { area: Bi; desc: Bi }> = {
  Sun: { area: { en: 'your core identity', de: 'Identität' }, desc: { en: 'who you are and how you shine', de: 'wer du bist und wie du strahlst' } },
  Moon: { area: { en: 'your emotional world', de: 'Gefühlswelt' }, desc: { en: 'your feelings, needs and sense of home', de: 'deine Gefühle, Bedürfnisse und dein Zuhause-Gefühl' } },
  Mercury: { area: { en: 'your thinking', de: 'Denken' }, desc: { en: 'how you think, learn and communicate', de: 'wie du denkst, lernst und kommunizierst' } },
  Venus: { area: { en: 'your love life', de: 'Liebe' }, desc: { en: 'love, relationships, beauty and money', de: 'Liebe, Beziehungen, Schönheit und Geld' } },
  Mars: { area: { en: 'your willpower', de: 'Willenskraft' }, desc: { en: 'your drive, courage and desire', de: 'deinen Antrieb, Mut und dein Begehren' } },
  Jupiter: { area: { en: 'your growth', de: 'Wachstum' }, desc: { en: 'your optimism, beliefs and luck', de: 'deinen Optimismus, deine Überzeugungen und dein Glück' } },
  Saturn: { area: { en: 'your foundations', de: 'Fundamente' }, desc: { en: 'your structures, duties and ambitions', de: 'deine Strukturen, Pflichten und Ambitionen' } },
  Chiron: { area: { en: 'your old wounds', de: 'alte Wunden' }, desc: { en: 'your deepest sensitivity and healing gift', de: 'deine tiefste Verletzlichkeit und Heilkraft' } },
  Uranus: { area: { en: 'your need for freedom', de: 'Freiheit' }, desc: { en: 'your originality and need for independence', de: 'deine Originalität und dein Bedürfnis nach Unabhängigkeit' } },
  Neptune: { area: { en: 'your ideals', de: 'Ideale' }, desc: { en: 'your dreams, intuition and spirituality', de: 'deine Träume, Intuition und Spiritualität' } },
  Pluto: { area: { en: 'your inner power', de: 'innere Kraft' }, desc: { en: 'your power to transform and regenerate', de: 'deine Kraft zur Wandlung und Erneuerung' } },
  Ascendant: { area: { en: 'the way you appear', de: 'Ausstrahlung' }, desc: { en: 'your appearance, body and first impression', de: 'dein Auftreten, deinen Körper und den ersten Eindruck' } },
  MC: { area: { en: 'your life path', de: 'Berufung' }, desc: { en: 'your career, reputation and calling', de: 'deine Karriere, dein Ansehen und deine Berufung' } },
}

const A: Record<Aspect, { verb: Bi; dyn: Bi; lead: Bi }> = {
  conjunction: {
    lead: { en: 'A new chapter begins for', de: 'Ein neues Kapitel beginnt für' },
    verb: { en: '{P} merges with {N}', de: '{P} trifft auf {N}' },
    dyn: { en: 'This is a meeting point: a new cycle begins here, intense and very personal.', de: 'Ein Treffpunkt: Hier beginnt ein neuer Zyklus – intensiv und sehr persönlich.' },
  },
  sextile: {
    lead: { en: 'A helpful opening for', de: 'Eine hilfreiche Chance für' },
    verb: { en: '{P} opens doors for {N}', de: '{P} öffnet Türen für {N}' },
    dyn: { en: 'An opportunity is offered — it rewards you if you take the first step.', de: 'Eine Gelegenheit wird angeboten – sie belohnt dich, wenn du den ersten Schritt machst.' },
  },
  square: {
    lead: { en: 'Growing pressure on', de: 'Wachstumsdruck auf' },
    verb: { en: '{P} challenges {N}', de: '{P} fordert {N} heraus' },
    dyn: { en: 'Tension builds and pushes you to act. Friction now is the engine of growth.', de: 'Spannung baut sich auf und drängt dich zum Handeln. Reibung ist jetzt der Motor für Wachstum.' },
  },
  trine: {
    lead: { en: 'A tailwind for', de: 'Rückenwind für' },
    verb: { en: '{P} flows into {N}', de: '{P} beflügelt {N}' },
    dyn: { en: 'Things flow with ease. Use this tailwind — it does not last forever.', de: 'Die Dinge fließen leicht. Nutze diesen Rückenwind – er bleibt nicht ewig.' },
  },
  opposition: {
    lead: { en: 'Other people mirror', de: 'Ein Spiegel für' },
    verb: { en: '{P} mirrors {N}', de: '{P} spiegelt {N}' },
    dyn: { en: 'Other people hold up a mirror. Balance is the theme: between you and them, inside and outside.', de: 'Andere Menschen halten dir einen Spiegel vor. Es geht um Balance: zwischen dir und anderen, innen und außen.' },
  },
}

const H: Bi[] = [
  { en: 'self-image and new beginnings', de: 'Selbstbild und Neubeginn' },
  { en: 'money and self-worth', de: 'Geld und Selbstwert' },
  { en: 'communication and learning', de: 'Kommunikation und Lernen' },
  { en: 'home and family', de: 'Zuhause und Familie' },
  { en: 'creativity and romance', de: 'Kreativität und Romantik' },
  { en: 'work and health', de: 'Arbeit und Gesundheit' },
  { en: 'partnership', de: 'Partnerschaft' },
  { en: 'intimacy and shared resources', de: 'Intimität und gemeinsame Ressourcen' },
  { en: 'travel and beliefs', de: 'Reisen und Weltanschauung' },
  { en: 'career and reputation', de: 'Beruf und Ansehen' },
  { en: 'friends and community', de: 'Freunde und Gemeinschaft' },
  { en: 'inner life and retreat', de: 'Innenleben und Rückzug' },
]

/** Hand-written entries (as the client would write them in Google Drive). */
const HANDWRITTEN: Record<string, { en: TextEntry; de: TextEntry }> = {
  'Saturn square Sun': {
    en: {
      title: 'The test of your true self',
      core: 'Life is asking who you really are — and what you are willing to carry for it.',
      full: 'This is one of the defining tests of adulthood. Pressure arrives — at work, in relationships, sometimes in your body — and it is not random: it targets everything in your life that no longer fits who you are becoming.\n\nYou may feel tired, blocked or unseen. That is the friction doing its work. Every time you choose responsibility over avoidance, you gain an inner authority that no one can take away.\n\nPractical advice: simplify. Drop obligations that belong to an old version of you, commit fully to the few that matter, and be patient — results come late but they last.',
    },
    de: {
      title: 'Die Prüfung deines wahren Selbst',
      core: 'Das Leben fragt, wer du wirklich bist – und was du dafür zu tragen bereit bist.',
      full: 'Dies ist eine der prägenden Prüfungen des Erwachsenseins. Druck entsteht – im Beruf, in Beziehungen, manchmal im Körper – und er ist nicht zufällig: Er trifft alles, was nicht mehr zu dem Menschen passt, der du wirst.\n\nDu fühlst dich vielleicht müde, blockiert oder übersehen. Das ist die Reibung, die ihre Arbeit tut. Jedes Mal, wenn du Verantwortung statt Vermeidung wählst, gewinnst du eine innere Autorität, die dir niemand nehmen kann.\n\nPraktischer Rat: Vereinfache. Lass Verpflichtungen los, die zu einer alten Version von dir gehören, widme dich ganz den wenigen, die zählen – und sei geduldig. Ergebnisse kommen spät, aber sie bleiben.',
    },
  },
  'Jupiter trine Sun': {
    en: {
      title: 'Your lucky window',
      core: 'Confidence, recognition and good timing come together for you.',
      full: 'A generous, optimistic phase. You feel more like yourself, and others notice. Projects started now have unusual momentum, and help arrives from unexpected places.\n\nThe secret of this transit is to ask for more than you normally would. Apply, pitch, travel, learn — the universe is in a yes-mood.\n\nThe only danger is complacency: luck is an invitation, not a guarantee.',
    },
    de: {
      title: 'Dein Glücksfenster',
      core: 'Selbstvertrauen, Anerkennung und gutes Timing kommen für dich zusammen.',
      full: 'Eine großzügige, optimistische Phase. Du fühlst dich mehr wie du selbst, und andere bemerken es. Projekte, die du jetzt beginnst, haben besonderen Schwung, und Hilfe kommt von unerwarteter Seite.\n\nDas Geheimnis dieses Transits: Bitte um mehr, als du es normalerweise tun würdest. Bewirb dich, präsentiere, reise, lerne – das Universum ist in Ja-Stimmung.\n\nDie einzige Gefahr ist Bequemlichkeit: Glück ist eine Einladung, keine Garantie.',
    },
  },
  'Pluto square Moon': {
    en: {
      title: 'Emotional rebirth',
      core: 'Deep feelings rise from the past so you can finally set yourself free.',
      full: 'This transit reaches into the oldest layers of your emotional life — family patterns, early attachments, the ways you learned to feel safe. It can bring intense moods, endings in your private life or a move.\n\nWhat is happening is a deep cleanse. Emotional habits that once protected you now hold you back, and life makes this impossible to ignore.\n\nSupport yourself: therapy, journaling, honest conversations. You come out of this period emotionally sovereign.',
    },
    de: {
      title: 'Emotionale Wiedergeburt',
      core: 'Tiefe Gefühle steigen aus der Vergangenheit auf, damit du dich endlich befreien kannst.',
      full: 'Dieser Transit reicht in die ältesten Schichten deines Gefühlslebens – Familienmuster, frühe Bindungen, die Art, wie du gelernt hast, dich sicher zu fühlen. Er kann intensive Stimmungen, Abschiede im Privatleben oder einen Umzug bringen.\n\nWas geschieht, ist eine tiefe Reinigung. Emotionale Gewohnheiten, die dich einst schützten, halten dich jetzt zurück – und das Leben macht es unmöglich, das zu übersehen.\n\nUnterstütze dich: Therapie, Tagebuch, ehrliche Gespräche. Du gehst aus dieser Zeit emotional souverän hervor.',
    },
  },
  'Saturn in 7th house': {
    en: {
      title: 'Relationships get serious',
      core: 'Partnerships are tested and redefined — commitment or clarity.',
      full: 'For about two and a half years, partnership becomes a central life lesson. Existing relationships either deepen into real commitment or reveal that they no longer carry you.\n\nNew connections formed now tend to be serious and long-lasting, often with someone older or more established.\n\nThe question is not "Who will make me happy?" but "What kind of partner am I willing to be?"',
    },
    de: {
      title: 'Beziehungen werden ernst',
      core: 'Partnerschaften werden geprüft und neu definiert – Verbindlichkeit oder Klarheit.',
      full: 'Für etwa zweieinhalb Jahre wird Partnerschaft zu einer zentralen Lebenslektion. Bestehende Beziehungen vertiefen sich entweder zu echter Verbindlichkeit oder zeigen, dass sie dich nicht mehr tragen.\n\nNeue Verbindungen, die jetzt entstehen, sind meist ernst und dauerhaft – oft mit jemandem, der älter oder etablierter ist.\n\nDie Frage lautet nicht „Wer macht mich glücklich?“, sondern „Was für ein Partner will ich sein?“',
    },
  },
  'Neptune opposition Ascendant': {
    en: {
      title: 'Seeing others clearly',
      core: 'Relationships feel magical — or confusing. Look past the projection.',
      full: 'Over several years, the people closest to you become harder to read. You may idealise a partner, feel drawn to people who need saving, or be deeply inspired by someone.\n\nThe gift of this transit is compassion and spiritual connection. The risk is losing yourself in someone else\'s story.\n\nKeep one foot on the ground: contracts in writing, honest conversations, and time alone to remember who you are.',
    },
    de: {
      title: 'Andere klar sehen',
      core: 'Beziehungen fühlen sich magisch an – oder verwirrend. Schau hinter die Projektion.',
      full: 'Über mehrere Jahre werden die Menschen, die dir am nächsten stehen, schwerer zu durchschauen. Vielleicht idealisierst du einen Partner, fühlst dich zu Menschen hingezogen, die gerettet werden wollen, oder wirst von jemandem tief inspiriert.\n\nDas Geschenk dieses Transits sind Mitgefühl und spirituelle Verbindung. Das Risiko: dich in der Geschichte eines anderen zu verlieren.\n\nBleib mit einem Fuß auf dem Boden: Verträge schriftlich, ehrliche Gespräche und Zeit allein, um dich zu erinnern, wer du bist.',
    },
  },
}

const fill = (tpl: string, p: string, n: string) => tpl.replace('{P}', p).replace('{N}', n)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function generateAspect(p: Planet, a: Aspect, n: NatalPoint): { en: TextEntry; de: TextEntry } {
  const mk = (l: Lang): TextEntry => {
    const title = cap(fill(A[a].verb[l], l === 'en' ? P[p].force.en : P[p].force.de, N[n].area[l]))
    const core = `${A[a].lead[l]} ${N[n].desc[l]}. ${P[p].core[l]}`
    const intro = l === 'en'
      ? `This transit touches ${N[n].desc.en}.`
      : `Dieser Transit berührt ${N[n].desc.de}.`
    const full = `${intro} ${A[a].dyn[l]}\n\n${P[p].body[l]}\n\n${l === 'en' ? '[Placeholder text — will be replaced by the author\'s text from Google Drive.]' : '[Platzhaltertext – wird durch den Text der Autorin aus Google Drive ersetzt.]'}`
    return { title, core, full }
  }
  return { en: mk('en'), de: mk('de') }
}

function generateHouse(p: Planet, h: number): { en: TextEntry; de: TextEntry } {
  const mk = (l: Lang): TextEntry => ({
    title: l === 'en' ? `${P[p].force.en} in ${H[h - 1].en}` : `${P[p].force.de} im Bereich ${H[h - 1].de}`,
    core: `${H[h - 1][l].charAt(0).toUpperCase() + H[h - 1][l].slice(1)}: ${P[p].core[l]}`,
    full: `${l === 'en' ? `The focus of this phase lies on ${H[h - 1].en}.` : `Der Fokus dieser Phase liegt auf ${H[h - 1].de}.`}\n\n${P[p].body[l]}\n\n${l === 'en' ? '[Placeholder text — will be replaced by the author\'s text from Google Drive.]' : '[Platzhaltertext – wird durch den Text der Autorin aus Google Drive ersetzt.]'}`,
  })
  return { en: mk('en'), de: mk('de') }
}

/** Every key the calculation can produce (for the missing-texts report). */
export function allTransitKeys(): string[] {
  const keys: string[] = []
  for (const p of TRANSIT_PLANETS) {
    for (const a of ASPECTS) for (const n of NATAL_POINTS) keys.push(`${p} ${a} ${n}`)
    for (let h = 1; h <= 12; h++) keys.push(`${p} in ${ordinal(h)} house`)
  }
  return keys
}

const isDeliberatelyMissing = (key: string) => /^Chiron in /.test(key) || /^Moon sextile /.test(key)

export function buildMockDriveLibrary(): Record<string, LibraryEntry> {
  const lib: Record<string, LibraryEntry> = {}
  for (const p of TRANSIT_PLANETS) {
    for (const a of ASPECTS) for (const n of NATAL_POINTS) {
      const key = `${p} ${a} ${n}`
      if (isDeliberatelyMissing(key)) continue
      const hw = HANDWRITTEN[key]
      lib[key] = { key, ...(hw ?? generateAspect(p, a, n)), doc: `Transits/${p}/${key}.docx`, handwritten: !!hw }
    }
    for (let h = 1; h <= 12; h++) {
      const key = `${p} in ${ordinal(h)} house`
      if (isDeliberatelyMissing(key)) continue
      const hw = HANDWRITTEN[key]
      lib[key] = { key, ...(hw ?? generateHouse(p, h)), doc: `Transits/${p}/Houses/${key}.docx`, handwritten: !!hw }
    }
  }
  return lib
}

