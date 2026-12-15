# PDOK Luchtfoto-spike

**Vraag:** zijn de actuele RGB-orthofoto's bruikbaar voor spelmaterialen?  
**Run:** `npm run spike:pdok-luchtfoto` (na `npm run fetch:aerial`).

De huidige cache bevat 16 geldige JPEG-tegels en 16.777.216 pixels. Dat is voldoende voor reproduceerbare kleurmetingen per footprint.

**Besluit: gebruiken voor dak-, straat- en terreinkleurclassificatie.** Niet letterlijk als texture gebruiken: schaduwen, auto's en seizoensdetails zouden worden vastgebakken. Productiepad: `fetch:aerial` → `roof-colors`. Bron: [PDOK Luchtfoto RGB](https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0), CC BY 4.0.
