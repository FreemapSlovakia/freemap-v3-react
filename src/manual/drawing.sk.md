---
title: Kreslenie a meranie
icon: MdPolyline
order: 300
---

Na mapu môžete kresliť body, čiary a plochy – označiť si miesto, načrtnúť výlet alebo odmerať vzdialenosť či plochu. Všetko nakreslené je súčasťou odkazu, takže ho môžete niekomu poslať.

## Ako začať kresliť

Kreslí sa v nástroji :MdShapeLine: **Kreslenie a dáta** (v hlavnom menu alebo <kbd>g</kbd> <kbd>g</kbd>). V ponuke **Kresliaci nástroj** na lište nástroja vyberiete, čo urobí kliknutie do mapy:

- :FaMousePointer: **Výber** – kliknutím vyberiete, čo je nakreslené,
- :FaMapMarkerAlt: **Bod** (<kbd>g</kbd> <kbd>p</kbd>) – každé kliknutie pridá bod,
- :MdPolyline: **Čiara** (<kbd>g</kbd> <kbd>l</kbd>) – každé kliknutie pridá vrchol čiary,
- :FaDrawPolygon: **Polygón** (<kbd>g</kbd> <kbd>n</kbd>) – každé kliknutie pridá roh plochy.

![Kresliaci nástroj](./images/drawing-toolbar.sk.webp)

Začať môžete aj z kontextového menu mapy: :FaMapMarkerAlt: **Pridať sem bod** alebo :MdTimeline: **Začať tu kresliť čiaru, merať dĺžku**.

Čiaru či polygón dokončíte tlačidlom :FaRegStopCircle: **Ukončiť kreslenie** alebo klávesom <kbd>Esc</kbd>. Ďalšie kliknutie potom začne nový prvok. Kým je zapnuté kreslenie, kliknutie do mapy kreslí, a nie vyberá.

## Meranie

- **Vzdialenosť** – počas kreslenia čiary sa pri kurzore zobrazuje dĺžka a azimut ďalšieho úseku a doterajší súčet. Pri hotovej čiare zobrazí :FaInfoCircle: **Viac info** na lište výberu **Vzdialenosť** spolu so stúpaním a klesaním.
- **Plocha** – :FaInfoCircle: **Viac info** na lište výberu polygónu zobrazí jeho **Plochu** a **Obvod**, aj počas kreslenia.
- **Súradnice a výška** – :FaInfoCircle: **Viac info** na lište výberu bodu zobrazí jeho nadmorskú výšku a súradnice. Pre ľubovoľné miesto, bez kreslenia, použite :FaRuler: **Zistiť súradnice a výšku bodu** v kontextovom menu mapy. :TbDecimal: prepína formát súradníc a :FaCopy: ich skopíruje.

## Úpravy

Nakreslený bod, čiaru alebo polygón vyberiete kliknutím (keď je kresliaci nástroj nastavený na **Výber** alebo keď nie je otvorený žiadny kresliaci nástroj). Dostane vlastnú lištu a čiara či polygón zobrazí úchyt na každom vrchole:

- ťahaním úchytu vrchol posuniete,
- ťahaním malého úchytu medzi dvoma vrcholmi vložíte nový,
- kliknutím na úchyt vrchol vyberiete – potom ho :FaTrash: **Zmazať** (<kbd>Del</kbd>) odstráni a na konci čiary od tohto vrcholu tlačidlom :FaRegPlayCircle: **Pokračovať** kreslíte ďalej.

Vybraný bod môžete presunúť ťahaním. Ukázaním na vrchol sa zobrazí vzdialenosť a azimut od predchádzajúceho vrcholu.

Celú čiaru alebo polygón presuniete, otočíte, zrkadlíte alebo zmeníte veľkosť voľbou :FaArrowsAlt: **Transformovať** v ponuke :FaEllipsisV: jeho lišty. Na jeho lište zvoľte :FaArrowsAlt: **Presunúť**, :TbRotateClockwise: **Otočiť** alebo :TbArrowsDiagonal: **Zmeniť veľkosť** a potiahnite tvar: presunie sa, otočí okolo svojho stredu (s <kbd>Shift</kbd> po 15°) alebo sa zväčší či zmenší. :TbFlipVertical: **Zrkadliť** ho hneď prevráti zľava doprava. Pre presné hodnoty otvorí tlačidlo :TbNumber123: dialóg zvolenej úpravy. :FaCheck: **Hotovo** (<kbd>Esc</kbd>) úpravu ukončí. :FaClone: **Duplikovať** v tej istej ponuke vytvorí kópiu vedľa originálu, pripravenú na presunutie.

![Vybraná čiara](./images/drawing-line.sk.webp)

## Popisy a štýl

:FaTag: **Vlastnosti** na lište výberu otvorí dialóg, kde nastavíte **Popis** zobrazený na mape, **Farbu** a pri čiare či polygóne aj **Šírku**, **Štýl prerušovania** a **Farbu výplne**; bod má **Tvar** a v značke ikonu alebo krátky **Text**. Popis môže ukazovať aj namerané hodnoty: do popisu čiary napíšte `{length}`, do popisu polygónu `{area}`.

Štýl nových kresieb nastavíte cez :FaPaintBrush: **Nastaviť predvolený štýl** v menu :FaEllipsisV: nástroja (<kbd>e</kbd> <kbd>d</kbd>). Voľbou **Zobraziť popis** tam tiež určíte, či sa popisy zobrazujú vždy, alebo len pri prejdení myšou či keď je prvok vybraný, a voľbou **Zobraziť popis vždy od priblíženia** od akého priblíženia sa zobrazia všetky.

## Mazanie

- :FaTrash: **Zmazať** na lište výberu (<kbd>Del</kbd>) odstráni vybraný prvok.
- :FaEraser: **Vyčistiť mapu** v hlavnom menu (<kbd>g</kbd> <kbd>c</kbd>) odstráni všetko naraz.

Tlačidlom **Späť** v prehliadači vrátite poslednú zmenu.

## Uloženie kresby

Kresba sa zapisuje do odkazu v adresnom riadku prehliadača – skopírujte ho a ostatní uvidia to isté. Veľmi veľká kresba sa do odkazu nezmestí a zostane len v tomto prehliadači; položka **Kopírovať URL stránky** v hlavnom menu potom nesie varovanie :FaExclamationTriangle.text-warning: a zatvorenie stránky si vyžiada potvrdenie. Ak si ju chcete ponechať, zvoľte :FaSave: **Uložiť do mojich máp** v menu :FaEllipsisV: (vyžaduje prihlásenie); uložené mapy nájdete v dialógu :FaRegMap: [Moje mapy](#show=my-maps).

Import súborov GPX a iných, výškový profil, vyfarbenie trasy a export opisuje kapitola [Trasy a súbory](#show=manual/tracks).
