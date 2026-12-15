---
title: Vyhľadávanie
icon: FaSearch
order: 110
---

Vyhľadávacie pole hore na obrazovke slúži na hľadanie miest na mape, ale aj funkcií aplikácie, máp, druhov miest a kapitol tejto príručky.

## Hľadanie miesta

Do poľa napíšte názov – obce, vrchu, ulice či adresu. Návrhy sa zobrazujú od tretieho znaku, najprv tie najbližšie k časti mapy, na ktorú sa práve pozeráte. Klávesom <kbd>Enter</kbd> alebo :FaSearch: si vyžiadate dlhší zoznam.

Okrem názvov pole rozumie aj:

- **súradniciam** v bežných zápisoch, napr. `48.15, 17.11` alebo `N 48°09'00" E 17°06'36"`,
- **prvku OpenStreetMap** – `n123`, `w456`, `r789`, `node/123` alebo odkazu na stránku prvku na openstreetmap.org,
- **ohraničujúcemu boxu**, **číslam dlaždíc** (`z/x/y`) a vloženému **GeoJSON**.

Výsledky sú zoskupené podľa toho, odkiaľ pochádzajú. Ukázaním na výsledok alebo prechodom naň šípkami ho uvidíte na mape bez posunutia mapy, takže výsledky môžete porovnať skôr, než niektorý vyberiete.

Vložený **odkaz na Freemap**, aj v texte správy, sa hneď otvorí, rovnako ako odkaz zdieľaný do nainštalovaného Freemapu v Androide; **Späť** vráti predchádzajúce zobrazenie. Takto sa do nainštalovaného Freemapu dostane odkaz prijatý v inej aplikácii: odkaz otvorený z e-mailu alebo chatu sa často otvorí vo vlastnom prehliadači tej aplikácie, bez vášho prihlásenia a nastavení, a upozornenie tam ponúkne otvoriť ho v aplikácii (Android) alebo v Safari (iOS), prípadne ho skopírovať a vložiť sem.

Bez pripojenia na internet možno nájsť iba súradnice, ohraničujúci box, čísla dlaždíc a GeoJSON.

## Vybraný výsledok

Výberom výsledku sa mapa presunie naň a výsledok sa vyberie: vykreslí sa farbou výberu a otvorí sa jeho panel – vpravo, na telefóne cez dolnú polovicu obrazovky, kde ho ťahanie za hlavičku zmenší na hlavičku alebo zväčší na celú obrazovku. Panel obsahuje názov, druh, značky OpenStreetMap a ďalšie údaje o mieste, ako ich opisuje kapitola [Objekty](#show=manual/objects), a nad nimi:

- :FaThumbtack: **Ponechať na mape** – výsledok zostane na mape, aj keď vyberiete ďalší, takže ich môžete mať viac vedľa seba. Ponechaný výsledok odstránite tlačidlom :FaTrash: **Zmazať** alebo klávesom <kbd>Del</kbd>.
- :FaEllipsisV: obsahuje :FaPencilAlt: **Skonvertovať na kreslenie**, ktoré z výsledku urobí kresbu na úpravu (pozri [Kreslenie](#show=manual/drawing)), a akcie pre miesto ako v kontextovom menu mapy.
- :FaExternalLinkAlt: **Otvoriť v…** iných mapách a aplikáciách.

Miesto nájdené podľa názvu panel neotvorí, aby mapa zostala na očiach; otvoríte ho kliknutím na miesto v mape.

Výsledok, ktorý ste neponechali, zmizne, keď jeho panel zatvoríte tlačidlom × alebo klávesom <kbd>Esc</kbd>, prípadne keď vyberiete niečo iné. Ponechané prvky OpenStreetMap sú súčasťou odkazu na mapu, takže ich uvidí aj ten, kto ho otvorí.

Kliknutím do prázdneho poľa sa zobrazia :FaMapPin: **Moje miesta**, [miesta uložené vo vašom účte](#show=manual/account); nájdete ich aj napísaním názvu. Vybrané miesto sa na mape označí ako nájdené miesto, s rovnakým panelom.

Pod **Objekty (POI)** nasledujú druhy miest zobrazené na mape, každý zaškrtnutý; zrušením zaškrtnutia ho z mapy skryjete.

Pod nimi sú **Nedávne hľadania**: posledných osem miest, súradníc, ohraničení a dlaždíc vybraných zo zoznamu, najnovšie navrchu. Výberom niektorého sa naň znova presuniete; :FaTimes: alebo <kbd>Delete</kbd> na riadku ho zabudne.

Ako sa výsledky vykresľujú, nastavíte v :FaPaintBrush: **Štýl nálezu** na konci zoznamu poľa, za ktorým nasleduje :FaBook: **Príručka** otvárajúca túto kapitolu; pri prázdnom poli ▾ vedľa neho otvorí tieto dva riadky, pod nedávnymi hľadaniami, ak nejaké sú.

## Funkcie, mapy a ďalšie

Od druhého znaku pole nad miestami ponúka aj:

- **Funkcie** – nástroje a dialógy podľa názvu alebo príbuzného slova, napr. „export“, „trasa“ alebo „počasie“. Výber funkcie urobí to isté ako jej položka v menu. Patrí sem aj pohľad na mapu: **Natočiť na sever**, **Zrušiť naklonenie**, **Zobraziť v 3D** a **Glóbus**, každá ponúknutá, kým niečo zmení.
- **Mapy** – výberom mapy ju zapnete.
- **Príručka** – kapitoly tejto príručky.
- **Objekty (POI)** – druhy miest, napr. „prameň“ alebo „útulňa“, každý so zaškrtávacím políčkom, ktoré zobrazí všetky také miesta na mape (pozri [Objekty](#show=manual/objects)). Zoznam zostane otvorený, takže ich môžete zaškrtnúť viac.
- **Akcie** – od tretieho znaku najviac päť akcií, ktoré ešte neskončili a ktorých názov obsahuje všetky zadané slová, najbližšie k stredu mapy navrchu. Výberom sa zapne vrstva **Akcie** a otvorí sa akcia.

![Funkcie medzi výsledkami vyhľadávania](./images/search-functions.sk.webp)

Písmená možno vynechávať a diakritiku nepísať: „vytr“ nájde **Vyhľadávač trás**.
