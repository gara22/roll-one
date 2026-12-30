import type { RemarkableItem } from '../supplies'

/*
 * All the Hungarian of the Verdict is in this file: first the titles, then what each Character says.
 * Everything they say comes twice: sober, and from the second beer on. From the third beer `slur.ts`
 * also makes them slur. The titles are official and stay sober.
 * Which cigarette gets which title is decided in `verdict.ts`.
 */

export const TITLES = {
  // One flaw stands out.
  ripped: 'Az Ementáli',
  noFilter: 'A Köpködős',
  misplacedFilter: 'Az Ádámcsutka',
  crookedFilter: 'A Törött Orr',
  tooLittle: 'A Választási Ígéret',
  tooMuch: 'A Csabai Kolbász',
  lumpy: 'A Kátyús Főút',
  loose: 'A Lógó Zokni',
  tight: 'A Dugulás',
  cone: 'A Terelőbója',
  flung: 'A Konfettiágyú',
  dry: 'A Nyitott Slicc',
  soggy: 'A Nyálas Puszi',
  // Two flaws together.
  tooMuchAndSoggy: 'Az Ázott Hurka',
  tooLittleAndLoose: 'A Kísértet',
  rippedAndDry: 'A Helyszínelők',
  noFilterAndFlung: 'Az Üres Boríték',
  lumpyAndCone: 'A Csernobili Répa',
  // Five or more flaws, only small ones, and none.
  hopeless: 'A Segélykiáltás',
  passable: 'Jogilag Cigaretta',
  perfect: 'Állítólag Nem Bolti',
}

export type Title = keyof typeof TITLES

/** The titles that spoil the mood: the Character looks appalled while one of these is given. */
export const TERRIBLE: ReadonlySet<Title> = new Set(['tooMuchAndSoggy', 'tooLittleAndLoose', 'rippedAndDry', 'noFilterAndFlung', 'lumpyAndCone', 'hopeless'])

/** The same thing said sober and drunk. */
export type Comment = [sober: string, drunk: string]

export interface Comments {
  titles: Record<Title, Comment>
  /** Said now and then instead, about an item from the Character's own Bag. */
  items: Partial<Record<RemarkableItem, Comment>>
}

/** Karezs is proud of anything that burns, and none of it is theirs. Drunk, they love everyone. */
export const KAREZS_COMMENTS: Comments = {
  titles: {
    ripped: [
      'Így legalább kapok mellé levegőt is.',
      'Van benne levegő is. Azt én állom.',
    ],
    noFilter: [
      'Ami a fogam közé megy, az jó lesz holnapra.',
      'Tele van vele a fogam. Nézd. Na, nézd már meg.',
    ],
    misplacedFilter: [
      'Nem veszett el, ott van benne. Ki lehet tapogatni.',
      'Ott van benne valahol. Mint a kulcsom. Valahol.',
    ],
    crookedFilter: [
      'Félrebillentem a fejem, és máris egyenes.',
      'Nekem egyenes. Te állsz ferdén.',
    ],
    tooLittle: [
      'Ennyit én is adtam volna. Jó, nem adtam volna.',
      'Ezt nem lehet megfelezni. Elszívom én, csak hogy ne legyen vita.',
    ],
    tooMuch: [
      'Ez az egész zacskód volt. Majd megadom.',
      'Ez az egész zacskód volt. Felírtam valahova. Hova is?',
    ],
    lumpy: [
      'Hol van benne, hol nincs. Mint nálam a pénz.',
      'Hol van benne, hol nincs. Hol kettő van belőle.',
    ],
    loose: [
      'Laza. Én is az vagyok, mégis szeretnek.',
      'Laza. Én is laza vagyok. Fogj meg.',
    ],
    tight: [
      'Egy szál, és estig elvagyok vele. Ez befektetés.',
      'Ez kitart holnapig. Én nem biztos.',
    ],
    cone: [
      'A vastag felét kérem. A vékonyat megfelezzük.',
      'A vastag felét kérem. Melyik az a vastag? Mind a kettő?',
    ],
    flung: [
      'Ne söpörd fel. Az a holnapi.',
      'Ne söpörd fel. Lefekszem mellé, és megvárom a reggelt.',
    ],
    dry: [
      'Így legalább látom, mit szívok. Nálam ez ritka.',
      'Nyitva van? Akkor bemegyek.',
    ],
    soggy: [
      'Két perc a radiátoron, és olyan, mint az új.',
      'Ez most sír? Ne sírj. Gyere ide.',
    ],
    tooMuchAndSoggy: [
      'Nagy is, vizes is. Étel-ital egyben.',
      'Nagy is, vizes is. Mint a Balaton. Csak ezt el lehet szívni.',
    ],
    tooLittleAndLoose: [
      'Ha alig van, nem is tartozom érte.',
      'Alig van. De ha becsukom a szemem, rengeteg.',
    ],
    rippedAndDry: [
      'Én már így találtam. Elszívhatom?',
      'Én már így találtam. Téged is így találtalak. Szeretlek, haver.',
    ],
    noFilterAndFlung: [
      'Ilyen borítékban szoktam visszaadni a pénzt.',
      'Ebben van a pénzed. Becsszó. Tegnap még benne volt.',
    ],
    lumpyAndCone: [
      'Magától világít. Öngyújtó se kell hozzá.',
      'Magától világít. Mind a kettő. Melyiket szívjam?',
    ],
    hopeless: [
      'Ennyi baja nekem is van, mégis működöm.',
      'Ennyi baja nekem is van. Elmondom sorban. Hol is kezdjem?',
    ],
    passable: [
      'Ég? Ég. Akkor miről beszélünk?',
      'Ég? Még nem? Akkor mitől látok füstöt?',
    ],
    perfect: [
      'Ilyen szépet eddig csak kérni tudtam.',
      'Ilyen szépet nem szabad elszívni. Add ide, vigyázok rá.',
    ],
  },
  items: {
    prescription: [
      'Elolvasni nem lehet. De elszívni el lehet.',
      'Most már el tudom olvasni. Azt írja: még egy sör.',
    ],
  },
}

/** Kisrácz is disgusted. Drunk, they get sentimental and lose the thread. */
export const KISRACZ_COMMENTS: Comments = {
  titles: {
    ripped: [
      'Ezen több a lyuk, mint a papír.',
      'Ezen több a… izé. A lyuk. Mint a másik.',
    ],
    noFilter: [
      'Filter nélkül is lehet. De nem így.',
      'Filter nélkül is lehet. Köpködni is lehet. Mindent lehet.',
    ],
    misplacedFilter: [
      'A bal végére mondtam. Hány balod van neked?',
      'A bal végére mondtam. Vagy a másik balra. Mindegy, ott sincs.',
    ],
    crookedFilter: [
      'Láttam már ilyen orrot. Az illető megérdemelte.',
      'Láttam már ilyen orrot. Most is látok. Kettőt.',
    ],
    tooLittle: [
      'Sok papír, semmi tartalom. Ilyet négyévente dobnak be a postaládámba.',
      'Sok papír, semmi tartalom. Mégis meghatódtam.',
    ],
    tooMuch: [
      'Ettem már kisebbet.',
      'Ettem már kisebbet. Meg nagyobbat is. Mindet megettem.',
    ],
    lumpy: [
      'Ezen legfeljebb tengelyt lehet törni.',
      'Ezen tengelyt lehet törni. Lassíts. Én is lassítok.',
    ],
    loose: [
      'Ezt nem megsodortad. Ezt betakartad.',
      'Ezt nem megsodortad. Ezt betakartad. Engem is takarj be.',
    ],
    tight: [
      'Ehhez nem tüdő kell, hanem vízvezeték-szerelő.',
      'Ide vízvezeték-szerelő kell. Ilyenkor már nem veszi fel.',
    ],
    cone: [
      'Rakd ki az útra. Ott legalább kikerülik.',
      'Rakd ki az útra. Engem is rakj ki. Hazatalálok.',
    ],
    flung: [
      'A fele a padlón. A másik fele a sörömben.',
      'A fele a padlón. Szólj neki, hogy mindjárt megyek én is.',
    ],
    dry: [
      'Húzd fel, mielőtt valaki meglátja.',
      'Húzd fel. Vagy ne. Már úgyis mindenki látta.',
    ],
    soggy: [
      'Azt mondtam, nyald végig. Nem azt, hogy fürdesd meg.',
      'Ezt te nyaltad vagy én? Nem akarom tudni.',
    ],
    tooMuchAndSoggy: [
      'Disznóvágáson ezt a kutya kapná. És otthagyná.',
      'Ezt a kutya is otthagyná. Pedig a kanapét megette.',
    ],
    tooLittleAndLoose: [
      'Nincs benne semmi. Mégis félek tőle.',
      'Nincs benne semmi. Mégis integet.',
    ],
    rippedAndDry: [
      'Ne nyúlj hozzá. Én itt se voltam.',
      'Ne nyúlj hozzá. Én itt se voltam. Hol vagyok most?',
    ],
    noFilterAndFlung: [
      'Adj ilyet az orvosnak, aztán imádkozz.',
      'Adj ilyet az orvosnak. Utána már csak a pap jön.',
    ],
    lumpyAndCone: [
      'Ne edd meg. Ne is szagold. Lassan hátrálj.',
      'Erre is azt mondják majd, hogy nincs semmi baj. Jó. Akkor nincs.',
    ],
    hopeless: [
      'Láttam már rosszabbat. Egyszer.',
      'Láttam már rosszabbat. Az is te voltál. Vagy én.',
    ],
    passable: [
      'A hatóság elfogadná. Én nem.',
      'A hatóság elfogadná. Ilyenkor már én is.',
    ],
    perfect: [
      'Fordítsd ki a zsebed. Hol a doboz?',
      'Ez gyönyörű. Nem sírok. Füst ment a szemembe.',
    ],
  },
  items: {
    bicycleLight: [
      'Elöl ég, hátul villog. A többi szabálytalan.',
      'Villog. Vagy én pislogok. Egyikünk hagyja abba.',
    ],
  },
}

/** Péter Úr says what is wrong and no more. All of it is a placeholder until he gets a voice of his own. */
export const PETER_UR_COMMENTS: Comments = {
  titles: {
    ripped: [
      'Elszakadt a papír.',
      'Elszakadt. Nem baj.',
    ],
    noFilter: [
      'Nincs benne filter.',
      'Nincs benne filter. Vagy van?',
    ],
    misplacedFilter: [
      'Elcsúszott a filter.',
      'A filter elcsúszott valahova.',
    ],
    crookedFilter: [
      'Ferde lett a filter.',
      'Ferde a filter. Vagy én.',
    ],
    tooLittle: [
      'Kevés benne a dohány.',
      'Kevés a dohány. Sör van?',
    ],
    tooMuch: [
      'Sok lett benne a dohány.',
      'Sok a dohány. Az jó.',
    ],
    lumpy: [
      'Egyenetlen lett.',
      'Egyenetlen. Mint a padló.',
    ],
    loose: [
      'Laza lett.',
      'Laza lett. Jól van az.',
    ],
    tight: [
      'Túl szoros lett.',
      'Túl szoros. Nehéz lesz szívni.',
    ],
    cone: [
      'Az egyik vége vastagabb.',
      'Az egyik vége vastagabb. Melyik is?',
    ],
    flung: [
      'Sok dohány mellé ment.',
      'Mellé ment a dohány. Majd összeszedjük.',
    ],
    dry: [
      'Nem ragadt le a széle.',
      'Kinyílt. Pedig szóltam.',
    ],
    soggy: [
      'Túl nyálas lett.',
      'Nagyon vizes. Majd megszárad.',
    ],
    tooMuchAndSoggy: [
      'Túl vastag, és el is ázott.',
      'Vastag is, vizes is. Hát, ez van.',
    ],
    tooLittleAndLoose: [
      'Alig van benne valami, és laza is.',
      'Alig van benne valami. Alig látom.',
    ],
    rippedAndDry: [
      'Elszakadt, és nem is ragadt le.',
      'Elszakadt, kinyílt. Kezdjük elölről.',
    ],
    noFilterAndFlung: [
      'Se filter, se dohány.',
      'Se filter, se dohány. Csak papír.',
    ],
    lumpyAndCone: [
      'Egyenetlen, és tölcsér alakú.',
      'Ennek nincs is alakja. Vagy kettő van.',
    ],
    hopeless: [
      'Ez most nem sikerült.',
      'Ez nem sikerült. Igyunk rá.',
    ],
    passable: [
      'Rendben van, el lehet szívni.',
      'Rendben van. Minden rendben van.',
    ],
    perfect: [
      'Ez nagyon szép lett.',
      'Ez gyönyörű lett. Tényleg.',
    ],
  },
  items: {
    karezsSticker: [
      'Karezs is rajta van.',
      'Karezs is rajta van. Szia, Karezs.',
    ],
  },
}
