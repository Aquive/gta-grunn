# fix-kleinui (wt/kleinui)
Commits: Kerstsfeer-label + FP-hint; missiepijl te voet; snackcorner uiterlijk; verkeer remt voor dief. Backlog bijgewerkt. Volledige suite groen (3952), rooktest zonder consolefouten.
Test (vite hoofdtree na merge):
- Pijl te voet: start missie/waypoint, loop > 30 m ervandaan: kleine pijl boven hoofd; binnen 30 m weg. In auto ongewijzigd.
- Snackcorner: ?snackcorner=1 (Grote Markt 34a); elke ronde ander uiterlijk (`__snackcorner.restart(0)`); auto's remmen voor de vluchtende dief (alleen bij `clip==='flee'`, cirkel r 0,5 m).
- Kerstsfeer-menulabel via strings (menu.kerst, kerst.*); Fiets FP (?fietscam=fp): hint "Q derde persoon".
Open: glazen ingang overdag weinig interieur (blijft op backlog). Dief-remmen niet visueel getest.
