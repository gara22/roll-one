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

/** The titles that spoil the mood: a Character with a Portrait looks appalled while one of these is given. */
export const TERRIBLE: ReadonlySet<Title> = new Set(['tooMuchAndSoggy', 'tooLittleAndLoose', 'rippedAndDry', 'noFilterAndFlung', 'lumpyAndCone', 'hopeless'])

/** The same thing said sober and drunk. */
export type Comment = [sober: string, drunk: string]

export interface Comments {
  titles: Record<Title, Comment>
  /** Said now and then instead, about an item from the Character's own Bag. */
  items: Partial<Record<RemarkableItem, Comment>>
}

/** A Veterán is disgusted. Drunk, they get sentimental and lose the thread. */
export const VETERAN_COMMENTS: Comments = {
  titles: {
    ripped: [
      'Ezen több a lyuk, mint a papír.',
      'Ezen több a… izé. A lyuk. Mint a másik.',
    ],
    noFilter: [
      'Én is filter nélkül kezdtem. De nem ilyennel.',
      'Én is így kezdtem. Aztán megnősültem. Azt is filter nélkül.',
    ],
    misplacedFilter: [
      'A bal végére mondtam. Hány balod van neked?',
      'A bal végére mondtam. Vagy a másik balra. Mindegy, ott sincs.',
    ],
    crookedFilter: [
      'Láttam már ilyen orrot. Az illető megérdemelte.',
      'Ilyen orra volt a Lacinak. Miattam. Hiányzik a Laci.',
    ],
    tooLittle: [
      'Sok papír, semmi tartalom. Ilyet négyévente dobnak be a postaládámba.',
      'Sok papír, semmi tartalom. Én erre szavaztam. Kétszer.',
    ],
    tooMuch: [
      'Ettem már kisebbet.',
      'Ettem már kisebbet. Meg nagyobbat is. Mindet megettem.',
    ],
    lumpy: [
      'Ezen legfeljebb tengelyt lehet törni.',
      'Ezen ment tönkre a Ladám. Pont ezen. Itt, ni.',
    ],
    loose: [
      'Ezt nem megsodortad. Ezt betakartad.',
      'Ezt nem megsodortad. Ezt betakartad. Engem senki se takar be.',
    ],
    tight: [
      'Ehhez nem tüdő kell, hanem vízvezeték-szerelő.',
      'Ide vízvezeték-szerelő kell. Az is voltam. Két hétig.',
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
      'Húzd fel. Vagy ne. Az enyém is így van egész este.',
    ],
    soggy: [
      'Azt mondtam, nyald végig. Nem azt, hogy fürdesd meg.',
      'Ezt te nyaltad vagy én? Nem akarom tudni.',
    ],
    tooMuchAndSoggy: [
      'Disznóvágáson ezt a kutya kapná. És otthagyná.',
      'Ezt a Bodri is otthagyta volna. Pedig a Bodri megette a kanapét.',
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
      'Egyszer adtam ilyet az orvosnak. Azóta nem köszön.',
    ],
    lumpyAndCone: [
      'Nyolcvanhatban ilyen volt a sóska. Azt se kellett volna megenni.',
      'Nyolcvanhatban is azt mondták, nincs semmi baj. Tessék, itt vagyok.',
    ],
    hopeless: [
      'Láttam már rosszabbat. Egyszer.',
      'Láttam már rosszabbat. Az is te voltál. Vagy én.',
    ],
    passable: [
      'A hatóság elfogadná. Én nem.',
      'A hatóság elfogadná. Ismerem a hatóságot. Az is részeg.',
    ],
    perfect: [
      'Fordítsd ki a zsebed. Hol a doboz?',
      'Ez gyönyörű. Nem sírok, csak belement a szemembe a nyolcvanhét.',
    ],
  },
  items: {
    liquoricePaper: [
      'Ezt a papírt 1994 óta őriztem. Nem erre.',
      'Ez a papír két válást kibírt. Téged nem.',
    ],
    cardboardTip: [
      'A kartont én hajtogattam. A többihez semmi közöm.',
      'A kartonon rajta a száma. Add a telefont, felhívom. Most.',
    ],
    leatherPouch: [
      'Ennek a dohánynak bőrtasak jár. Nem ez.',
      'Ez a dohány bőrtasakban lakott. Nekem sose volt ilyen jó.',
    ],
  },
}

/** A Lejmoló is proud of anything that burns, and none of it is theirs. Drunk, they love everyone. */
export const BORROWER_COMMENTS: Comments = {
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
      'Nagy is, vizes is. Ilyen voltam a Gabi medencéjében.',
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
      'Ennyi baja nekem is van. Elmondom sorban. Az első a Gabi.',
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
    crumpledPaper: [
      'Ezt a papírt a Veterán ejtette el. A zsebében.',
      'Ezt a Veterántól kértem kölcsön. Csak ő még nem tudja.',
    ],
    receipt: [
      'Két zsemle, egy sör. Most már nem tudom visszavinni.',
      'A blokkon egy sör van. Egy. Ki itta meg a többit?',
    ],
    busTicket: [
      'BKV-jegy. Ha jön az ellenőr, gyorsan elszívom.',
      'Ezzel a jeggyel akartam hazamenni. Akkor ma nálad alszom.',
    ],
    fluffyFilter: [
      'Szöszös a filter. Így duplán szűr.',
      'Megsimogattam a filtert. Olyan puha. Hogy hívják?',
    ],
    camelDregs: [
      'Ez Camel. Csak az alja, de az is Camel.',
      'Ez Camel. Látom a tevét. Integet.',
    ],
    oldButts: [
      'Öt csikkből van. Olyan, mint egy válogatáslemez.',
      'Öt csikkből van. Mindegyiknek volt gazdája. Erre igyunk.',
    ],
  },
}

/** Karezs is as easily pleased as A Lejmoló for now. */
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
    crumpledPaper: [
      'Ezt a papírt valaki elejtette. A saját zsebébe.',
      'Ezt kölcsönkértem. Csak a gazdája még nem tudja.',
    ],
    receipt: [
      'Két zsemle, egy sör. Most már nem tudom visszavinni.',
      'A blokkon egy sör van. Egy. Ki itta meg a többit?',
    ],
    busTicket: [
      'BKV-jegy. Ha jön az ellenőr, gyorsan elszívom.',
      'Ezzel a jeggyel akartam hazamenni. Akkor ma nálad alszom.',
    ],
    fluffyFilter: [
      'Szöszös a filter. Így duplán szűr.',
      'Megsimogattam a filtert. Olyan puha. Hogy hívják?',
    ],
    camelDregs: [
      'Ez Camel. Csak az alja, de az is Camel.',
      'Ez Camel. Látom a tevét. Integet.',
    ],
    oldButts: [
      'Öt csikkből van. Olyan, mint egy válogatáslemez.',
      'Öt csikkből van. Mindegyiknek volt gazdája. Erre igyunk.',
    ],
  },
}

/** Kisrácz is as disgusted as A Veterán for now, but has no past to talk about. */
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
    liquoricePaper: [
      'Ez a papír 1994 óta vár valakire. Nem rád.',
      'Ez a papír harminc évet kibírt. Téged nem.',
    ],
    cardboardTip: [
      'A kartont én hajtogattam. A többihez semmi közöm.',
      'A kartonon rajta a száma. Add a telefont, felhívom. Most.',
    ],
    leatherPouch: [
      'Ennek a dohánynak bőrtasak jár. Nem ez.',
      'Ez a dohány bőrtasakban lakott. Most meg itt van. Veled.',
    ],
  },
}
