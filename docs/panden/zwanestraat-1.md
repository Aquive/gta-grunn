# Zwanestraat, plak 1: nr. 45–47, 43a, 41, 39, 37 (noordkant) en 32–38, 30 (zuidkant)

Gebakken volgens `docs/panden.md`: `scripts/bake/zwanestraat-1.mjs` → `public/models/zwanestraat-1.glb` (negen gevelknopen op
zeven BAG-panden). Spawn: zie onder.

## Standpunten

```standpunten
1 foto:panden/zwanestraat-1/ref/c-47-43.jpg campos=-230.35,2.27,145.43 look=-227.76,4.51,136.04 fov=60
2 foto:panden/zwanestraat-1/ref/c-night-43.jpg campos=-230.43,1.00,143.13 look=-221.27,3.15,139.83 fov=42.5
3 foto:panden/zwanestraat-1/ref/c-37-43.jpg campos=-188.74,2.21,147.23 look=-193.12,4.11,138.44 fov=38
4 foto:panden/zwanestraat-1/ref/c-30-43.jpg campos=-191.28,2.05,131.06 look=-199.23,3.50,136.96 fov=55
```

Draai met `--extra "&date=2026-03-04"`, vite `--url http://localhost:5374/`. Camerapose per foto met de solver (punt-correspondenties
op BAG-hoeken); foto's gepad naar 4:3 (`.cache/panden/zwanestraat-1/ref/`, niet in git).

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `z47-voor`, `z47-west` | 0014100010906505 (Zwanestraat 45, 47, 47a; OKJ 1a, 3a) | crème stuc, okergele kozijnen, mansarde; OKJ-gevel | 11,38 / 6,23 m |
| `z43a-voor` | 0014100010934597 | wit geverfde baksteen, erker, Envogue | 5,34 m |
| `z41-voor` | 0014100010958696 | crème stuc, rondbogen, trapgevel, Gents | 6,26 m |
| `z39-voor` | 0014100010955906 | rode baksteen, gestreepte schermen, Stadsoppas | 6,22 m |
| `z37-voor` | 0014100010934598 | crème puntgevel (asymmetrisch), Blanche | 6,26 m |
| `z32-voor`, `z32-west` | 0014100010934624 | wederopbouw 1949, travertijn begane grond | 14,26 / 7,00 m |
| `z30-voor` | 0014100010920521 | okergele klokgevel, Bagels & Beans | 6,89 m |

## Bronnen (alleen vorm-/kleurreferentie, niet in git)

| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Commons 'Zwanestraat 47.jpg' (30714197) | CC BY-SA 3.0 | 2014-01 | 45–47 (standpunt 1) |
| Commons 'Zwanestraat - bij avond.jpg' (48597996) | CC BY-SA 4.0 | 2016-01-18 | 43a, 41, 39, 32–38 (standpunt 2) |
| Commons 'Zwanestraat 37.jpg' (30714117) | CC BY-SA 3.0 | 2014-01 | 37, buur 39 (standpunt 3) |
| Commons 'Groningen Zwanestraat 30.jpg' (11623992) | CC BY-SA 3.0 nl | 2011-09 | 30, 32 (standpunt 4) |
| Commons RCE 20094448 (23555359) | CC BY-SA 4.0 | 1977-02 | 30 / 32–38 alleen gekeken |
| Mapillary 259275229317560, 590127919058839, 544534866923690, 153804070067571 | CC BY-SA 4.0 | 2020 | straatdek, 32–38 westzijde, Bofort |
| OSM (`.cache/osm`) | ODbL | 2026 | namen: Blanche, Bagels & Beans, Stadsoppas, Gents, Envogue, Galerie Muskee, Bofort |

**Opschriften:** Bofort (marineblauw scherm, 2020) en Galerie Muskee (OSM; grijs scherm uit 2014), ENVOGUE (goud op zwart, 2016),
GENTS (OSM; vorm geschat), Stadsoppas, BLANCHE (OSM 2026; foto 2014 toont "ECO POP UP STORE"), Simon Lévelt (groen spandoek,
2011/2016), rond bord Bagels & Beans (2011). Niet-geziene huisstijlen (Gents, Blanche, Stadsoppas, Galerie Muskee) zijn geschat.

## Gezien vs geschat
**Gezien:** 47 voorgevel (assen, kleuren, pui 2014); 37 geheel (2014); 30 grotendeels (2011, schuin); 43a erker en pui (2016);
32–38 begane grond en hoek (2016). **Geschat:** OKJ-gevel van 47 (schuin), 41 en 39 (zeer schuin), bovenbouw 32–38 (assen,
vensterverdeling), westgevel 32–38, alle dakvormen en dieptes. 45 (westdeel OKJ 1a/3a) zit in de OKJ-knoop.

## Rondes
`.cache/panden/zwanestraat-1/ronde1`. 1: eerste bak, vorm en kleuren kloppen; baksteen van 32–38 en 39 te rood. 2: baksteen
donkerder, mansarde hoger, tussenstijl pui 47 dunner. Open: boven de kroonlijst van 47 blijft de BAG-schil als lichte massa
staan (de mansarde komt niet in `modelProfile`), standpunt 4 staat niet op de echte camera.

Kosten: 23,6k driehoeken (neon/letters 9,7k: Simon Lévelt en gevelletters), 346 kB, +0 draw calls. Straatdek: `docs/straatdek.md`
(Zwanestraat → `klinkerWarm`).
