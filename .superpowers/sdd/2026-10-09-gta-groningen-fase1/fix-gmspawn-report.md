# fix-gmspawn: spawn `?x=-10&z=69&h=0` (Grote Markt) camera op autodak

**Oorzaak**: geen geparkeerde/verkeersauto of kraam. (-10, 69) ligt *binnen* een statisch botsvlak (gebouwpolygoon
bbox x −34,3…−0,4, z 64,9…91,4). De botsing duwde de auto de eerste frames naar (−11,7; 63,9), en de volgcamera
(camClip) werd door de gevel erachter tot ~2 m ingekort → camera laag boven het eigen autodak.

**Fix**: `src/lib/spawnFree.js` (`findFreeSpawn`, pure logica): als de spawn tegen een botsvlak ligt (met 2 m ruimte rondom)
of binnen 6 m van een geparkeerde/rijdende auto, spiraalzoeken naar de dichtstbijzijnde vrije plek; voorkeur voor een plek
met vrij punt 8 m achter de auto (camera-ruimte), geen eis. Aangeroepen in `src/main.js` na `attachVehicles`
(niet bij Forum/toren-spawn); `spawn`, auto en respawn gebruiken de verschoven plek.
Resultaat: auto op (2, 69), camera (2; 4,2; 79), vrij zicht over de markt.

**Test**: `tests/spawnFree.test.js`; volledige suite groen (368 bestanden, 4087 tests).
**Spawn-URL**: http://localhost:5173/?x=-10&z=69&h=0
**Open**: de gebouwpolygoon lijkt aan de oostkant (x −0,4) iets voor de zichtbare gevel te liggen; niet onderzocht.
