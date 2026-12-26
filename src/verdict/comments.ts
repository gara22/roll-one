import type { RemarkableItem } from '../supplies'

/*
 * All the Hungarian of the Verdict is in this file: first the titles, then what each Character says.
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

export interface Comments {
  titles: Record<Title, string>
  /** Said now and then instead, about an item from the Character's own Bag. */
  items: Partial<Record<RemarkableItem, string>>
}

/** A Veterán is disgusted. */
export const VETERAN_COMMENTS: Comments = {
  titles: {
    ripped: 'Ezen több a lyuk, mint a papír.',
    noFilter: 'Én is filter nélkül kezdtem. De nem ilyennel.',
    misplacedFilter: 'A bal végére mondtam. Hány balod van neked?',
    crookedFilter: 'Láttam már ilyen orrot. Az illető megérdemelte.',
    tooLittle: 'Sok papír, semmi tartalom. Ilyet négyévente dobnak be a postaládámba.',
    tooMuch: 'Ettem már kisebbet.',
    lumpy: 'Ezen legfeljebb tengelyt lehet törni.',
    loose: 'Ezt nem megsodortad. Ezt betakartad.',
    tight: 'Ehhez nem tüdő kell, hanem vízvezeték-szerelő.',
    cone: 'Rakd ki az útra. Ott legalább kikerülik.',
    flung: 'A fele a padlón. A másik fele a sörömben.',
    dry: 'Húzd fel, mielőtt valaki meglátja.',
    soggy: 'Azt mondtam, nyald végig. Nem azt, hogy fürdesd meg.',
    tooMuchAndSoggy: 'Disznóvágáson ezt a kutya kapná. És otthagyná.',
    tooLittleAndLoose: 'Nincs benne semmi. Mégis félek tőle.',
    rippedAndDry: 'Ne nyúlj hozzá. Én itt se voltam.',
    noFilterAndFlung: 'Adj ilyet az orvosnak, aztán imádkozz.',
    lumpyAndCone: 'Nyolcvanhatban ilyen volt a sóska. Azt se kellett volna megenni.',
    hopeless: 'Láttam már rosszabbat. Egyszer.',
    passable: 'A hatóság elfogadná. Én nem.',
    perfect: 'Fordítsd ki a zsebed. Hol a doboz?',
  },
  items: {
    liquoricePaper: 'Ezt a papírt 1994 óta őriztem. Nem erre.',
    cardboardTip: 'A kartont én hajtogattam. A többihez semmi közöm.',
    leatherPouch: 'Ennek a dohánynak bőrtasak jár. Nem ez.',
  },
}

/** A Lejmoló is proud of anything that burns, and none of it is theirs. */
export const BORROWER_COMMENTS: Comments = {
  titles: {
    ripped: 'Így legalább kapok mellé levegőt is.',
    noFilter: 'Ami a fogam közé megy, az jó lesz holnapra.',
    misplacedFilter: 'Nem veszett el, ott van benne. Ki lehet tapogatni.',
    crookedFilter: 'Félrebillentem a fejem, és máris egyenes.',
    tooLittle: 'Ennyit én is adtam volna. Jó, nem adtam volna.',
    tooMuch: 'Ez az egész zacskód volt. Majd megadom.',
    lumpy: 'Hol van benne, hol nincs. Mint nálam a pénz.',
    loose: 'Laza. Én is az vagyok, mégis szeretnek.',
    tight: 'Egy szál, és estig elvagyok vele. Ez befektetés.',
    cone: 'A vastag felét kérem. A vékonyat megfelezzük.',
    flung: 'Ne söpörd fel. Az a holnapi.',
    dry: 'Így legalább látom, mit szívok. Nálam ez ritka.',
    soggy: 'Két perc a radiátoron, és olyan, mint az új.',
    tooMuchAndSoggy: 'Nagy is, vizes is. Étel-ital egyben.',
    tooLittleAndLoose: 'Ha alig van, nem is tartozom érte.',
    rippedAndDry: 'Én már így találtam. Elszívhatom?',
    noFilterAndFlung: 'Ilyen borítékban szoktam visszaadni a pénzt.',
    lumpyAndCone: 'Magától világít. Öngyújtó se kell hozzá.',
    hopeless: 'Ennyi baja nekem is van, mégis működöm.',
    passable: 'Ég? Ég. Akkor miről beszélünk?',
    perfect: 'Ilyen szépet eddig csak kérni tudtam.',
  },
  items: {
    crumpledPaper: 'Ezt a papírt a Veterán ejtette el. A zsebében.',
    receipt: 'Két zsemle, egy sör. Most már nem tudom visszavinni.',
    busTicket: 'BKV-jegy. Ha jön az ellenőr, gyorsan elszívom.',
    fluffyFilter: 'Szöszös a filter. Így duplán szűr.',
    camelDregs: 'Ez Camel. Csak az alja, de az is Camel.',
    oldButts: 'Öt csikkből van. Olyan, mint egy válogatáslemez.',
  },
}
