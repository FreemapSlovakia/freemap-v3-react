---
title: Export mapy do obrázka/dokumentu
icon: FaPrint
order: 750
---

Výrez mapy si môžete uložiť ako obrázok alebo PDF – na tlač, do správy či na webstránku – spolu so svojou trasou, kresbou alebo fotografiami. Otvorte :FaBars: **Hlavné menu** → :FaPrint: **Export mapy do obrázka/dokumentu** (<kbd>e</kbd> <kbd>p</kbd>). Mapa sa vykresľuje na serveri, preto treba byť online a export môže trvať aj desiatky sekúnd.

Export vykreslí vrstvy Outdoorovej mapy – na jej vlastnej krajinnej pokrývke alebo na leteckej snímke či tieňovaní. Na súbor, ktorý otvoríte v inej aplikácii, slúži [Export mapových dát](#show=map-features-export), pozrite [Trasy a súbory](#show=manual/tracks).

![Dialóg exportu mapy](./images/map-export-dialog.sk.webp)

## Oblasť

**Exportovať oblasť** – :FaEye: **Viditeľná oblasť** je to, čo vidíte na obrazovke; pri :FaDrawPolygon: **Označená oblasť** sa dialóg odsunie, na mape upravíte obdĺžnik a potvrdíte ho.

## Čo bude na mape

V časti **Mapa**:

- **Pozadie** – čo bude pod všetkým ostatným: **Žiadne** (priehľadné), :FaTree: **Krajinná pokrývka outdoorovej mapy** – lesy, lúky, vody a ďalší povrch – alebo mapa z vašej knižnice: letecká snímka, detailné tieňovanie terénu či ktorékoľvek z vašich tieňovaní s aktuálnymi nastaveniami. Na začiatku je zvolená mapa, ktorú si práve prezeráte, ak je medzi nimi. Pri mape, ktorá pokrýva len niektoré krajiny, sa zobrazí upozornenie, keď oblasť siaha za ne.
- **Vrstvy z Outdoorovej mapy** – :GiTreasureMap: **Cesty, objekty a popisy** a :FaBuilding: **Budovy**, na začiatku zapnuté, ďalej :RxTarget: **Vrstevnice**, :GiHills: **Tieňovaný reliéf**, turistické, cyklistické, lyžiarske a jazdecké trasy, :FaMountain: **Náročnosť chodníkov**, :GiMountainRoad: **Náročnosť MTB trás**, :FaRoad: **Kvalita povrchu ciest** a :FaMapSigns: **Smerovníky**.

Bez pozadia je export, ktorý nie je celou mapou, priehľadný tam, kde sa nič nevykreslí, a preto vyžaduje PNG, WebP alebo SVG; JPEG a PDF sa vtedy zvoliť nedajú.

V časti **Mapové dáta** vyberiete, ktoré vlastné údaje sa nakreslia na mapu – :FaRoute: **vyhľadanú trasu**, :TbMapPins: **objekty (POI)**, :FaCamera: **fotografie**, čiary, polygóny a body z [kreslenia](#show=manual/drawing), :FaBullseye: **sledovanie**, :FaSearch: **nález**. Vybrať sa dá len to, čo je na mape. S voľbou :FaRegSun: **Žiara** sa okolo týchto prvkov nakreslí obrys so zvolenou **Farbou** a **Šírkou**; v časti **Popisy** nastavíte farbu, veľkosť a hrúbku názvov týchto prvkov. **Umiestnenie mapových dát** – pri voľbe **Prirodzené** sa údaje začlenia medzi vrstvy mapy, pri voľbe **Na vrchu** sa nakreslia nad všetkým.

## Veľkosť a podrobnosť

- **Úroveň priblíženia** určuje podrobnosť mapy – ktoré cesty, chodníky a názvy ukáže. Na začiatku zodpovedá priblíženiu mapy. Priblíženia 19 a 20 vyžadujú :FaGem.text-warning: prémiový prístup, ako na mape.
- **Mierka** a **Veľkosť výtlačku** (šírka v cm, výška vyplýva z oblasti) sú jedna hodnota v dvoch jednotkách.
- **Rozlíšenie mapy** (DPI) a **Veľkosť obrázka** (šírka v pixeloch) určujú ostrosť obrázka.

Z mierky, DPI a veľkosti obrázka stačia dve, tretia sa dopočíta. Hodnota, ktorú zadáte, sa zamkne :FaLock: a ostatné sa prispôsobia; tlačidlom :FaLock: ju opäť odomknete a tlačidlom :FaLockOpen: zamknete zobrazenú hodnotu. Nezamknutá mierka sa riadi priblížením. Pri zamknutej mierke iné priblíženie len zväčší alebo zmenší texty a značky vo výtlačku – poznámka pod poľami uvádza veľkosť textov a značiek v percentách.

Pri leteckej snímke alebo tieňovaní v pozadí poznámka pod poľami uvádza, z akého priblíženia sa raster pozadia použije a o koľko sa zväčší či zmenší. Tlačidlo **Namapovať raster pozadia 1:1** upraví DPI alebo mierku, podľa toho, čo nie je zamknuté, aby každý pixel rastra pripadol presne na pixel obrázka – pozadie je tak najostrejšie. Bez prémiového prístupu sa najpodrobnejšie priblíženia pozadia nepoužijú, ako na mape; poznámka a položka mapy v ponuke **Pozadie** vtedy ukážu :FaGem.text-warning:.

Súbor nesie údaj o DPI, takže sa vytlačí v uvedenej veľkosti. Príliš veľkú oblasť pri veľkom priblížení nemožno exportovať; hlásenie uvedie, ktoré priblíženie sa ešte zmestí.

## Dekorácie a formát

:FaRulerHorizontal: **Mierka**, :FaCompass: **Smerová šípka**, :FaCopyright: **Uvedenie zdroja** – zdroje mapy vpísané do rohu mapy – a :TbMapQuestion: **Legenda**, panel vedľa mapy s vysvetlením značiek v oblasti. S legendou bude dokument širší ako zvolený papier.

**Formát** – JPEG, PNG, WebP, PDF alebo SVG. Pri JPEG nastavíte **Kvalitu**; pri WebP zvolíte kompresiu **Bezstratová** alebo **Stratová**, pri stratovej aj **Kvalitu**. Pri mape je bezstratový WebP presný a väčšinou aj najmenší.

## Keď je mapa pripravená

Stlačte :FaDownload: **Exportovať**. Počas exportu funguje len :FaTimes: **Zrušiť**. Potom dialóg ukáže **Mapa je pripravená** s názvom a veľkosťou súboru a zdroje, ktoré treba uviesť pri publikovaní alebo zdieľaní mapy.

![Hotový export so zdrojmi, ktoré treba uviesť](./images/map-export-ready.sk.webp)

:FaDownload: **Uložiť** uloží súbor a zatvorí dialóg; zdroje zostanú v hlásení na obrazovke. Pod šípkou vedľa tlačidla sú :FaExternalLinkAlt: **Otvoriť na novej karte** (nie pre SVG) a :FaCopy: **Kopírovať zdroje**. :FaChevronLeft: **Späť** vráti dialóg k nastaveniam exportu, ako boli, napríklad na ďalší export s inými. Pri zatvorení dialógu alebo návrate späť bez uloženia sa zobrazí otázka, lebo mapa by sa stratila.

Čo vyžadujú licencie máp, sa dočítate v kapitole [O Freemape a OpenStreetMap](#show=manual/about). Interaktívnu mapu na webstránku vložíte podľa kapitoly [Mapy v iných aplikáciách a zariadeniach](#show=manual/devices).
