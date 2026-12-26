#!/usr/bin/env python3
"""Erzeugt us/data/missions.json. Jede Zeile: Name | Kräfte | Was ist passiert. Level und Vergütung folgen aus den Fahrzeugen."""
import json, re, subprocess, os
R=os.path.dirname(os.path.abspath(__file__))
D=json.loads(subprocess.check_output(['node','-e','const fs=require("fs");eval(fs.readFileSync(process.argv[1],"utf8")+";console.log(JSON.stringify({V:VEHICLES,R:ROLES,D:DIAG.map(d=>d[0])}))")',R+'/js/data.js']))
V={v[0]:v for v in D['V']}; ROLE=D['R']
LVL={k:min(V[t][7] for t in r[1]) for k,r in ROLE.items()}; PAY={k:round(220+min(V[t][6] for t in r[1])**.62*.72) for k,r in ROLE.items()}
BOATS={'FBOAT','HARB','SBOAT','RBS','MLB','CUT','WBOAT'}
OUT=[]; NAMES=set()
def P(s):
    o={}
    for x in s.split():
        m=re.match(r'^([A-Z]+?\d?[A-Z]*?)(?:\*(\d+))?$',x); k,n=m.group(1),int(m.group(2) or 1)
        assert k in ROLE,(k,s); o[k]=n
    return o
def A(org,kw,line,pat=(0,0),pris=(0,0),dur=12,diag='',opt='',pr=2,ev=None,big=0,st=None,wt=None,lvl=1):
    name,need,desc=[x.strip() for x in line.split('|')]
    assert name not in NAMES,name; NAMES.add(name); need=P(need); opt=P(opt) if opt else {}
    assert len(desc)>20,name
    reward=sum(PAY[k]*n for k,n in need.items())+pat[1]*300+pris[1]*350+dur*18
    m=dict(id=len(OUT)+1,name=name,kw=kw,org=org,orgs=[org],need=need,pat=list(pat),pris=list(pris),dur=dur,reward=int(round(reward/50)*50),lvl=max([lvl]+[LVL[k] for k in need]),pr=pr,d=desc,diag=diag)
    if opt: m['opt']=opt
    if ev: m['ev']=ev
    if big: m['big']=1
    if st: m['st']=st
    if wt: m['wt']=wt
    if any(k in BOATS for k in need): m['w']=1
    if diag and diag not in ('fire','trauma','water','tox','gsw','stab','chem','minor'): assert diag in D['D'],diag
    OUT.append(m)
def L(org,kw,block,**k):
    for l in block.strip().split('\n'):
        if l.strip(): A(org,kw,l,**k)

# ================= FIRE DEPARTMENT =================
L('fw','OUTSIDE FIRE','''
Dumpster Fire hinter einem Restaurant|ENG|Ein voller Müllcontainer hinter einem Restaurant brennt, die Flammen schlagen an der Hauswand hoch.
Trash Fire in einer Gasse|ENG|In einer Gasse brennt ein Haufen Müll und alte Matratzen, starker Rauch zieht in die Wohnungen.
Mailbox Fire|ENG|Jugendliche haben einen Briefkasten angezündet, die Flammen greifen auf eine Hecke über.
Porch Fire|ENG*2|Auf der Holzveranda eines Hauses brennt ein Sofa, vermutlich durch eine Zigarette.
Fence Fire zwischen zwei Häusern|ENG|Ein Holzzaun brennt auf ganzer Länge zwischen zwei Einfamilienhäusern.
Shed Fire im Backyard|ENG*2|Ein Geräteschuppen mit Rasenmäher und Benzinkanistern steht in Vollbrand.
Mulch Fire vor einem Supermarkt|ENG|Die Mulchbeete vor dem Eingang schwelen und qualmen stark.
Grill Fire auf der Terrasse|ENG|Ein Gasgrill brennt an der Propanflasche, die Bewohner stehen in Sicherheit.
Brennender Food Truck|ENG*2|In einem Food Truck ist die Fritteuse in Brand geraten, zwei Propanflaschen sind an Bord.
Portable Toilet Fire auf einer Baustelle|ENG|Eine mobile Toilette auf einer Baustelle brennt, daneben lagert Bauholz.
Brennender Golf Cart|ENG|Der Akku eines Golf Carts hat sich entzündet und raucht stark.
Tire Fire auf einem Schrottplatz|ENG*3 TEND BC|Auf einem Junkyard brennen mehrere Hundert Altreifen, dichter schwarzer Rauch zieht über die Stadt.
''',dur=12,diag='fire',pr=2)
L('fw','BRUSH FIRE','''
Grass Fire am Straßenrand|BRUSH|Trockenes Gras am Highway-Rand brennt, vermutlich durch eine weggeworfene Zigarette.
Brush Fire hinter einer Wohnsiedlung|BRUSH ENG|Gebüsch hinter einer Subdivision brennt, der Wind treibt das Feuer zu den Gartenzäunen.
Vegetation Fire an der Bahnstrecke|BRUSH ENG|Funkenflug eines Güterzugs hat trockenes Gras neben den Gleisen entzündet.
Feldbrand nach Mähdrescher-Defekt|BRUSH*2 TEND|Ein überhitztes Lager am Mähdrescher hat ein Stoppelfeld in Brand gesetzt.
Außer Kontrolle geratener Controlled Burn auf einer Farm|BRUSH*2 TEND|Ein Farmer hat Gestrüpp verbrannt, das Feuer ist auf das Nachbarfeld übergesprungen.
Brush Fire im Median des Highways|BRUSH ENG|Der Grünstreifen zwischen den Fahrbahnen brennt, die Sicht ist durch Rauch stark eingeschränkt.
''',dur=18,diag='fire',opt='LAW',pr=2)
L('fw','STRUCTURE FIRE','''
Kitchen Fire in einem Einfamilienhaus|ENG*2 LAD BC|Fett in einer Pfanne hat sich entzündet, das Feuer hat die Oberschränke erreicht. Alle Bewohner sind draußen.
House Fire, Flammen aus dem Fenster|ENG*3 LAD BC AMB|Aus einem Schlafzimmer im Obergeschoss schlagen Flammen, die Familie hat sich auf die Straße gerettet.
Garage Fire mit zwei Autos|ENG*3 LAD BC|In einer angebauten Garage brennen zwei Fahrzeuge, das Feuer droht auf das Wohnhaus überzugreifen.
Basement Fire|ENG*3 LAD BC AMB|Im Keller brennt es, dichter Rauch dringt aus den Lüftungsschächten. Zugang nur über eine enge Treppe.
Attic Fire nach Kurzschluss|ENG*3 LAD BC|Im Dachboden schwelt die Dämmung nach einem Kurzschluss, Rauch dringt aus den Dachüberständen.
Chimney Fire|ENG LAD|Der Kamin eines Wohnhauses brennt aus, Funken fliegen auf die Holzschindeln.
Mobile Home Fire|ENG*2 BC AMB|Ein Mobile Home steht in Vollbrand, die Nachbarwohnwagen stehen nur wenige Meter entfernt.
Duplex Fire|ENG*3 LAD BC AMB|In einer Doppelhaushälfte brennt das Wohnzimmer, der Rauch zieht in die zweite Haushälfte.
Townhouse Fire|ENG*4 LAD*2 BC AMB|Ein Reihenhaus brennt, das Feuer läuft durch den gemeinsamen Dachraum in die Nachbareinheiten.
Vacant House Fire|ENG*3 LAD BC|Ein leerstehendes Haus brennt, Obdachlose haben dort zuletzt übernachtet.
Barn Fire|ENG*2 TEND*2 BC|Eine Scheune mit Heu steht in Vollbrand, Pferde wurden bereits auf die Weide gebracht. Kein Hydrant in der Nähe.
Church Fire|ENG*4 LAD*2 BC|Im Dachstuhl einer Holzkirche brennt es, der Turm ist gefährdet.
Restaurant Fire, Grease Duct|ENG*3 LAD BC|Fett im Abluftkanal der Küche brennt, das Feuer zieht sich bis zum Dach.
Strip Mall Fire|ENG*4 LAD*2 BC SAFE|In einem Nagelstudio in einer Strip Mall brennt es, das Feuer breitet sich über den gemeinsamen Dachraum aus.
Auto Repair Shop Fire|ENG*3 LAD BC|In einer Autowerkstatt brennt es, Acetylenflaschen und Altöl lagern im Gebäude.
Laundromat Fire|ENG*2 LAD BC|Ein Trockner im Waschsalon hat Feuer gefangen, die Flusen im Abluftkanal brennen.
Dorm Room Fire auf dem Campus|ENG*2 LAD BC AMB|In einem Wohnheimzimmer hat eine Lichterkette Vorhänge entzündet, das Gebäude wird geräumt.
School Fire im Chemieraum|ENG*3 LAD BC AMB|Bei einem Versuch im Chemieraum einer High School ist ein Feuer ausgebrochen, 900 Schüler werden evakuiert.
Motel Room Fire|ENG*2 LAD BC AMB|Ein Zimmer im Motel brennt, die Gäste stehen auf dem Parkplatz.
Storage Unit Fire|ENG*3 LAD BC|In einer Self-Storage-Anlage brennen mehrere Einheiten, der Inhalt ist unbekannt.
House under Construction Fire|ENG*4 LAD BC|Ein Rohbau aus Holz steht in Vollbrand, die Strahlungswärme verformt die Fassade des Nachbarhauses.
Electrical Room Fire in einem Bürogebäude|ENG*2 LAD BC|Im Elektroraum eines Bürogebäudes brennt es, die Lobby ist verraucht.
Grain Silo Fire|ENG*3 LAD BC RES|In einem Getreidesilo schwelt es, es besteht Gefahr einer Staubexplosion.
''',pat=(0,2),dur=28,diag='fire',opt='LAW POWER GAS',pr=4)
L('fw','WORKING FIRE','''
Structure Fire, Person im Gebäude|ENG*4 LAD*2 RES BC AMB*2 ALS|Eine Mutter meldet, dass ihr Kind noch im Obergeschoss des brennenden Hauses ist.
Apartment Fire, Bewohner am Fenster|ENG*4 LAD*2 BC AMB*3 ALS|Der Flur im dritten Stock ist verraucht, mehrere Bewohner rufen aus den Fenstern.
Rowhouse Fire, Trapped Occupants|ENG*4 LAD*2 RES BC AMB*2 ALS|Das Erdgeschoss eines Rowhouse brennt, zwei Personen sind oben eingeschlossen.
Nursing Home Fire|ENG*4 LAD*2 BC AMB*4 ALS EMSUP|In einem Zimmer eines Pflegeheims brennt ein Bett, bettlägerige Bewohner müssen evakuiert werden.
Group Home Fire|ENG*3 LAD*2 BC AMB*3 ALS|In einer Wohngruppe für Menschen mit Behinderung brennt es, das Personal bringt die Bewohner hinaus.
Fire mit Oxygen Tank im Schlafzimmer|ENG*3 LAD BC AMB ALS|Ein Raucher mit Sauerstofftherapie hat sein Bett in Brand gesetzt, die Sauerstoffflasche ist im Raum.
''',pat=(1,4),dur=38,diag='fire',opt='LAW MARSH POWER GAS',pr=5)
L('fw','2nd ALARM','''
2nd Alarm: Apartment Building|ENG*6 LAD*3 RES BC*2 SAFE AMB*3 ALS|Der Dachstuhl eines dreigeschossigen Wohnhauses brennt auf ganzer Länge, über 40 Bewohner sind betroffen.
2nd Alarm: Furniture Warehouse|ENG*6 LAD*3 BC*2 SAFE AIRL AMB|Ein Möbellager brennt, das Stahldach droht einzustürzen.
2nd Alarm: Supermarkt|ENG*6 LAD*2 BC*2 SAFE AMB|Im Lager eines Supermarkts brennt Verpackungsmaterial, der Verkaufsraum ist voller Rauch.
2nd Alarm: Lumber Yard|ENG*6 LAD*2 TEND BC*2 REHAB|Auf einem Holzlagerplatz brennen mehrere Stapel Bauholz, Funken fliegen in ein Wohngebiet.
2nd Alarm: Bowling Center|ENG*5 LAD*3 BC*2 SAFE AMB|Hinter den Bahnen eines Bowling Centers brennt es, das Lamellendach ist einsturzgefährdet.
''',pat=(0,5),dur=55,diag='fire',opt='LAW MARSH POWER GAS SHEL',pr=5)
L('fw','HIGH-RISE FIRE','''
High-Rise Fire, Apartment im 14. Stock|ENG*6 LAD*3 RES BC*2 SAFE AIRL AMB*3 ALS|In einer Wohnung im 14. Stock brennt es, die Treppenhäuser füllen sich mit Rauch.
High-Rise Fire im Technikgeschoss|ENG*5 LAD*3 BC*2 AIRL AMB|Im Technikgeschoss eines Büroturms brennt eine Lüftungsanlage, 1.200 Menschen werden evakuiert.
''',pat=(1,6),dur=60,diag='fire',opt='LAW MARSH',pr=5)
L('fw','VEHICLE FIRE','''
Car Fire auf einem Parkplatz|ENG|Aus dem Motorraum eines geparkten SUV schlagen Flammen.
Car Fire in einem Parking Garage|ENG*2 LAD BC|Im zweiten Untergeschoss eines Parkhauses brennt ein Auto, der Rauch zieht nach oben.
EV Fire in der Einfahrt|ENG*2 TEND|Der Akku eines Elektroautos brennt, das Feuer flammt immer wieder auf und braucht viel Wasser.
School Bus Fire ohne Verletzte|ENG*2|Ein Schulbus brennt im Heckbereich, der Fahrer hat alle Kinder rechtzeitig herausgebracht.
RV Fire auf dem Campground|ENG*2|Ein Wohnmobil brennt, zwei Propantanks sind eingebaut.
Motorcycle Fire an der Zapfsäule|ENG|Beim Tanken hat sich ein Motorrad entzündet, der Notaus der Tankstelle wurde gedrückt.
Garbage Truck Fire|ENG*2|Die Ladung eines Müllwagens brennt, der Fahrer hat sie auf der Straße abgekippt.
''',dur=16,diag='fire',opt='LAW TOW',pr=3)
L('fw','ALARM SOUNDING','''
Automatic Fire Alarm in einem Bürogebäude|ENG LAD|Die Brandmeldeanlage hat ausgelöst, der Sicherheitsdienst sieht keinen Rauch.
Automatic Fire Alarm in einer High School|ENG LAD|Der Feueralarm einer High School läuft, die Schüler stehen auf dem Sportplatz.
Automatic Fire Alarm in einem Hotel|ENG LAD|Rauchmelder im 5. Stock haben ausgelöst, die Gäste verlassen das Hotel.
Automatic Fire Alarm in einem Hospital|ENG*2 LAD BC|Im Hospital hat ein Melder in der Wäscherei ausgelöst, eine Evakuierung wird vorbereitet.
Smoke Detector Activation in einer Wohnung|ENG|Ein Rauchmelder piept seit einer Stunde, die Bewohner öffnen nicht.
Pull Station von Kindern ausgelöst|ENG|In einer Mall wurde ein Handmelder gezogen, Zeugen sprechen von spielenden Kindern.
Sprinkler Activation im Lagerhaus|ENG LAD|Ein Sprinklerkopf ist abgebrochen, Wasser läuft in ein Warehouse.
''',dur=9,pr=1)
L('fw','CO ALARM','''
Carbon Monoxide Alarm ohne Symptome|ENG|Der CO-Melder eines Hauses schlägt an, der Familie geht es gut.
Carbon Monoxide, Familie mit Kopfschmerzen|ENG*2 AMB*2 ALS|Nach einem Stromausfall lief ein Generator in der Garage, vier Personen klagen über Übelkeit.
''',pat=(0,3),dur=15,diag='Kohlenmonoxidvergiftung',opt='GAS',pr=3)
L('fw','GAS LEAK','''
Natural Gas Odor in einem Wohnhaus|ENG GAS|Bewohner riechen Gas im Keller und haben das Haus verlassen.
Gas Line Strike durch einen Bagger|ENG*2 BC GAS|Bei Bauarbeiten hat ein Bagger eine Gasleitung getroffen, Gas strömt laut zischend aus.
Gas Leak in einer Schule|ENG*2 LAD BC GAS|In der Mensa einer Schule riecht es stark nach Gas, das Gebäude wird evakuiert.
Propane Tank Leak|ENG*2 BC|Das Ventil eines 500-Gallonen-Propantanks hinter einem Haus ist undicht.
''',dur=22,opt='LAW',pr=3)
L('fw','HAZMAT','''
Chlorgas im Community Pool|ENG*2 HAZ BC AMB*2 ALS|Im Technikraum eines Schwimmbads wurden Chemikalien vermischt, Chlorgas tritt aus.
Ammoniak-Leck in einem Kühlhaus|ENG*3 HAZ DECON BC*2 AMB*2 ALS|In einem Kühlhaus tritt Ammoniak aus der Kälteanlage aus, Arbeiter haben das Gebäude fluchtartig verlassen.
Suspicious White Powder im Briefzentrum|ENG*2 HAZ BC|Beim Sortieren ist weißes Pulver aus einem Umschlag gerieselt, fünf Mitarbeiter wurden isoliert.
Chemical Spill im College-Labor|ENG*2 HAZ BC AMB|In einem Labor ist Salpetersäure ausgelaufen, ein Student hatte Hautkontakt.
Diesel Spill, 100 Gallonen|ENG HAZ|Der Tank eines Lieferwagens ist aufgerissen, Diesel läuft in einen Gully.
Leaking Tanker auf einem Rastplatz|ENG*2 HAZ FOAM BC|Ein Tankauflieger mit Benzin tropft stark am Bodenventil, der Rastplatz wird gesperrt.
Batterielager raucht in einem Warehouse|ENG*4 LAD HAZ BC SAFE|Lithium-Ionen-Akkus in einem Lagerhaus gehen nacheinander durch, giftiger Rauch tritt aus.
Mercury Spill in einer Schule|ENG HAZ|Ein altes Messgerät mit Quecksilber ist im Physikraum zerbrochen.
''',pat=(0,3),dur=45,diag='chem',opt='LAW EM',pr=4)
L('fw','MVA','''
MVA mit Verletzten an einer Kreuzung|ENG AMB LAW|Zwei Autos sind an einer Kreuzung zusammengestoßen, die Airbags haben ausgelöst.
MVA gegen einen Strommast|ENG AMB LAW POWER|Ein Pickup ist gegen einen Strommast gefahren, eine Leitung hängt über dem Fahrzeug.
MVA, Auto im Wohnzimmer|ENG*2 RES AMB LAW|Ein Auto ist durch die Hauswand ins Wohnzimmer gefahren, die Statik ist unklar.
MVA mit School Bus|ENG*2 AMB*3 ALS LAW*2 EMSUP|Ein Müllwagen hat einen Schulbus seitlich gerammt, mehrere Kinder klagen über Schmerzen.
Fahrrad gegen Auto|ENG AMB LAW|Eine Radfahrerin wurde beim Rechtsabbiegen erfasst und liegt auf der Fahrbahn.
Pedestrian Struck|ENG AMB ALS LAW|Ein Fußgänger wurde auf dem Zebrastreifen von einem SUV angefahren.
Motorrad-Unfall|ENG AMB ALS LAW|Ein Motorradfahrer ist in einer Kurve gestürzt und unter die Leitplanke gerutscht.
''',pat=(1,3),dur=20,diag='trauma',opt='TOW ROAD',pr=4)
L('fw','MVA EXTRICATION','''
MVA mit Extrication, Fahrer eingeklemmt|ENG RES AMB ALS LAW|Nach einem Seitenaufprall ist der Fahrer im Fußraum eingeklemmt und bei Bewusstsein.
Rollover Crash, Person eingeklemmt|ENG RES BC AMB ALS LAW|Ein SUV hat sich mehrfach überschlagen und liegt auf dem Dach, eine Person ist eingeklemmt.
Car vs. Tree, zwei Personen eingeklemmt|ENG*2 RES BC AMB*2 ALS LAW|Ein Auto ist frontal gegen einen Baum gefahren, Fahrer und Beifahrer sind eingeklemmt.
Unterfahr-Unfall mit Tractor-Trailer|ENG*2 HRES BC AMB ALS LAW*2|Ein PKW ist unter den Auflieger eines Sattelzugs gerutscht, das Dach ist abgeschert.
Pin-In Crash mit brennendem Motor|ENG*2 RES BC AMB*2 ALS LAW|Zwei Autos sind frontal kollidiert, ein Fahrer ist eingeklemmt und der Motorraum raucht.
''',pat=(1,3),dur=30,diag='trauma',opt='TOW MEDEVAC RECON',pr=5)
L('fw','TECHNICAL RESCUE','''
Elevator Rescue|ENG LAD|Fünf Personen stecken in einem Aufzug zwischen zwei Stockwerken fest.
Elevator Rescue mit Schwangerer|ENG LAD AMB|Eine hochschwangere Frau steckt in einem Aufzug fest und klagt über Wehen.
Kind im Auto eingeschlossen|ENG LAW|Ein Kleinkind sitzt bei laufender Zündung allein im verschlossenen Auto.
Hand in Industriemaschine eingeklemmt|ENG RES AMB ALS|Ein Arbeiter hängt mit der Hand in einer Presse fest.
Trench Collapse|ENG*2 HRES USAR BC SAFE AMB ALS|Ein Graben ist eingestürzt, ein Bauarbeiter ist bis zur Brust verschüttet.
Confined Space Rescue in einem Tank|ENG*2 HRES HAZ BC AMB ALS|Ein Arbeiter ist in einem Tank bewusstlos geworden, der Helfer musste umkehren.
High-Angle Rescue, Fensterputzer hängt fest|ENG LAD HRES BC AMB|Die Gondel zweier Fensterputzer hängt schief am 12. Stock.
Arbeiter auf Funkturm kollabiert|ENG LAD HRES AMB ALS|Ein Techniker hängt bewusstlos im Gurt auf 120 Fuß Höhe.
Building Collapse nach Umbau|ENG*4 LAD*2 HRES USAR BC*2 SAFE AMB*3 ALS|Bei Umbauarbeiten ist eine tragende Wand eingestürzt, mehrere Arbeiter werden vermisst.
Person in Grain Bin versunken|ENG*2 HRES BC AMB ALS|Ein Landarbeiter ist in einem Getreidesilo bis zum Hals im Mais versunken.
Kind mit Kopf im Geländer|ENG|Ein Fünfjähriger steckt mit dem Kopf zwischen den Stäben eines Geländers.
Person unter Subway-Zug|ENG*2 LAD HRES BC AMB ALS LAW|Eine Person ist auf die Gleise gefallen und liegt unter dem ersten Wagen.
''',pat=(0,1),dur=30,diag='trauma',pr=4)
L('fw','WATER RESCUE','''
Auto im Retention Pond|ENG DIVE AMB ALS LAW|Ein Auto ist in ein Regenrückhaltebecken gefahren und sinkt, der Fahrer ist noch im Wagen.
Person von Brücke ins Wasser gefallen|ENG DIVE AMB ALS LAW|Zeugen haben gesehen, wie jemand von einer Brücke ins Wasser gefallen ist.
Boat Fire in der Marina|ENG*2 FBOAT BC AMB|Eine Yacht brennt am Steg, das Feuer droht auf Nachbarboote überzugreifen.
Pier Fire|ENG*3 LAD FBOAT BC|Unter einem Holzpier brennt es, von Land aus ist der Brandherd nicht erreichbar.
''',pat=(0,2),dur=32,diag='water',opt='HARB RBS',pr=4)
L('fw','SERVICE CALL','''
Lift Assist|ENG|Eine ältere Frau ist gestürzt und kommt allein nicht mehr hoch, sie ist unverletzt.
Lockout, Essen auf dem Herd|ENG|Ein Bewohner hat sich ausgesperrt, auf dem Herd steht ein Topf.
Flooded Basement|ENG WATER|Ein Wasserrohr ist gebrochen, im Keller steht das Wasser drei Fuß hoch.
Katze auf dem Baum|LAD|Eine Katze sitzt seit zwei Tagen in 30 Fuß Höhe auf einem Baum.
Hydrant abgefahren|ENG WATER|Ein Lieferwagen hat einen Hydranten umgefahren, eine Wasserfontäne überflutet die Straße.
Smoke Odor Investigation|ENG LAD|In einem Haus riecht es verbrannt, die Quelle ist nicht zu sehen.
Burning Smell in einer Daycare|ENG LAD|In einer Kindertagesstätte riecht es nach Elektrik, die Kinder sind draußen.
Wasserschaden im Hochhaus|ENG LAD WATER|Im 8. Stock ist eine Leitung geplatzt, das Wasser läuft durch mehrere Etagen.
''',dur=12,pr=1)
L('fw','FIRE INVESTIGATION','''
Arson Investigation nach Vacant House Fire|MARSH LAW|Nach einem gelöschten Brand wurden Brandbeschleuniger gerochen, die Ursache muss geklärt werden.
Serie von Dumpster Fires, Arson Investigation|MARSH LAW|In einer Nacht brannten vier Müllcontainer in derselben Straße.
''',dur=26,pr=2)
L('fw','AIRCRAFT ALERT','''
Alert 2: Flugzeug mit Hydraulikproblem|ARFF*2 ARFFR ENG BC AMB*2|Eine Boeing 737 mit 140 Passagieren meldet Hydraulikdruckverlust und landet in acht Minuten.
Alert 2: Rauch in der Kabine|ARFF*2 ARFFR ENG BC AMB*2 ALS|Der Pilot eines Regionaljets meldet Rauch in der Kabine.
Triebwerksbrand auf der Landebahn|ARFF*2 ARFFR ENG*2 BC*2 AMB*3 ALS|Beim Startlauf hat ein Triebwerk Feuer gefangen, die Passagiere werden über die Rutschen evakuiert.
Fuel Spill am Terminal|ARFF ARFFR HAZ|Beim Betanken sind 200 Gallonen Jet A ausgelaufen.
Kleinflugzeug auf Landebahn umgekippt|ARFF ARFFR AMB ALS|Eine Cessna ist bei der Landung umgekippt, der Pilot ist eingeklemmt.
''',pat=(0,3),dur=30,diag='trauma',opt='LAW',pr=5)
L('fw','3rd ALARM','''
Refinery Fire|ENG*8 LAD*3 FOAM*2 HAZ BC*2 DC SAFE CMD AIRL REHAB AMB*4 ALS*2 EMSUP|In einer Raffinerie ist eine Pumpe explodiert, ein Tank mit Rohöl brennt.
Chemical Plant Explosion|ENG*8 LAD*3 HAZ*2 DECON FOAM BC*2 DC SAFE CMD AMB*6 ALS*2 EMSUP MCI|Nach einer Explosion in einer Chemiefabrik brennt eine Halle, eine giftige Wolke zieht ab. Anwohner müssen drinnen bleiben.
Warehouse District Fire|ENG*10 LAD*4 BC*3 DC SAFE CMD AIRL REHAB AMB*3 ALS|Ein ganzer Block alter Lagerhäuser brennt, der Funkenflug bedroht die Nachbarschaft.
Apartment Complex Fire, 5 Gebäude|ENG*10 LAD*4 RES BC*3 DC SAFE CMD REHAB AMB*6 ALS*2 EMSUP MCI|Das Feuer springt bei starkem Wind von Gebäude zu Gebäude, über 200 Menschen verlieren ihre Wohnung.
Gas Explosion in einem Wohnblock|ENG*8 LAD*3 USAR HRES*2 BC*2 DC SAFE CMD AMB*8 ALS*3 EMSUP MCI GAS|Nach einer Gasexplosion sind drei Häuser eingestürzt, Menschen liegen unter den Trümmern.
''',pat=(2,12),dur=90,diag='fire',opt='LAW MARSH EM SHEL POWER',pr=5,big=1)
A('fw','AIRCRAFT CRASH','Flugzeugabsturz: Passagierflugzeug hinter der Landebahn|ARFF*3 ARFFR ENG*8 LAD*2 USAR BC*3 DC SAFE CMD AMB*12 ALS*4 EMSUP MCI AMBUS|Ein Passagierflugzeug ist über die Landebahn hinausgeschossen und auseinandergebrochen, 96 Menschen waren an Bord.',pat=(10,20),dur=120,diag='trauma',opt='LAW MEDEVAC EM ME DMORT FBI',pr=5,big=1)
A('fw','TRAIN DERAILMENT','Güterzug entgleist, Kesselwagen undicht|ENG*8 HAZ*2 DECON FOAM BC*2 DC SAFE CMD AMB*3 ALS EMSUP|Ein Güterzug mit Chemikalien ist entgleist, aus einem Kesselwagen entweicht Vinylchlorid. Evakuierung im Umkreis von einer Meile.',pat=(0,6),dur=110,diag='chem',opt='LAW EM SHEL CST',pr=5,big=1)

# ================= WILDLAND FIRE =================
L('wf','WILDLAND FIRE','''
Grass Fire, 2 Acres|WENG|Zwei Acres trockenes Gras brennen auf einem Hang, keine Gebäude bedroht.
Brush Fire am Trailhead|WENG*2|In der Nähe eines Wanderparkplatzes brennt dichtes Gebüsch.
Wildfire nach Blitzeinschlag|WENG*2 WDIV|Ein Blitz hat einen Baum auf einem Bergkamm entzündet, das Feuer läuft bergauf.
Wildfire, 20 Acres|WENG*3 WTEND WDIV|Ein Waldbrand hat 20 Acres erreicht, der Wind dreht auf Nordwest.
Wildfire bedroht Häuser|WENG*4 WTEND*2 WDIV SHOT|Das Feuer ist noch eine halbe Meile von einer Wohnsiedlung entfernt, Strukturschutz wird vorbereitet.
Roadside Fire am Highway|WENG|Ein heißer Katalysator hat trockenes Gras am Highway entzündet.
Slash Pile außer Kontrolle|WENG*2|Ein Reisighaufen nach Forstarbeiten hat die Umgebung in Brand gesetzt.
Prescribed Burn außer Kontrolle|WENG*3 WDIV WTEND|Ein geplantes kontrolliertes Feuer ist über die Schneise gesprungen.
Wildfire im Canyon|WENG*3 SHOT HTAC WDIV|In einem unzugänglichen Canyon brennt dichter Bewuchs, Fahrzeuge kommen nur bis zum Rand.
Peat Fire im Naturschutzgebiet|WENG*2 WTEND DOZ|Torf brennt unterirdisch weiter, der Rauch zieht in die Stadt.
Wildfire an einer Stromtrasse|WENG*2 WTEND|Funken einer Leitung haben trockenes Gras entzündet, die Trasse ist noch unter Spannung.
Timber Fire|WENG*3 WT3*2 DOZ WDIV|In einem Kiefernbestand brennt es am Boden und in den Kronen.
Haystack Fire neben Wald|WENG*2 WTEND|Ein Stapel mit 200 Heuballen brennt am Waldrand.
''',dur=40,diag='fire',opt='BRUSH LAW POWER',pr=3)
L('wf','WILDLAND PATROL','''
Smoke Check, Rauchsäule im Wald|WPAT|Ein Fire Lookout meldet eine dünne Rauchsäule über dem Wald.
Illegal Campfire bei Burn Ban|WPAT|Camper haben trotz Feuerverbot ein großes Lagerfeuer angezündet.
Red Flag Patrol, Feuerwerk im Wald|WPAT|Jugendliche zünden bei Red Flag Warning Feuerwerk am Waldrand.
Mop-Up, Glutnester nach Waldbrand|WENG|In einem alten Brandgebiet steigt wieder Rauch auf.
Unbeaufsichtigtes Lagerfeuer auf dem Campground|WPAT|Ein verlassenes Lagerfeuer glimmt, der Wind frischt auf.
Defensible Space Beschwerde|WPAT|Anwohner melden einen Hof voller trockener Büsche direkt am Haus.
''',dur=14,opt='RANG',pr=1)
L('wf','MAJOR WILDFIRE','''
Major Wildfire, 1.500 Acres|WENG*8 WT3*4 SHOT*2 DOZ*2 HTAC*2 WTEND*3 WDIV*2 CAMP|Das Feuer hat 1.500 Acres erfasst und bewegt sich mit starkem Wind auf eine Kleinstadt zu. Evakuierungen laufen.
Wildfire springt über den Highway|WENG*6 WT3*3 SHOT*2 DOZ HTAC WTEND*2 WDIV*2|Das Feuer ist über einen sechsspurigen Highway gesprungen, Autos stehen im Rauch.
''',pat=(0,4),dur=120,diag='fire',opt='ENG LAW EM SHEL GTR GHELI',pr=5,big=1)

# ================= EMS =================
def ems(kw,pr,block,als,**k):
    for l in block.strip().split('\n'):
        n,di,de=[x.strip() for x in l.split('|')]; A('rd',kw,f'{n}|AMB{" ALS" if als else ""}|{de}',pat=(1,1),diag=di,pr=pr,**k)
ems('EMS ALPHA',1,'''
Nasenbluten, das nicht aufhört|Platzwunde|Ein Mann blutet seit einer Stunde aus der Nase und nimmt Blutverdünner.
Knöchel verknackst auf dem Basketballplatz|Prellungen|Ein Spieler ist umgeknickt und kann nicht auftreten.
Sturz vom Fahrrad|Unterarmfraktur|Eine Jugendliche ist mit dem Fahrrad gestürzt, der Unterarm ist deutlich verformt.
Schnittwunde beim Kochen|Platzwunde|Beim Avocadoschneiden ist das Messer tief in die Hand gegangen.
Rückenschmerzen nach dem Umzug|Prellungen|Ein Mann liegt auf dem Boden und kann sich vor Schmerzen nicht bewegen.
Magen-Darm-Infekt mit Schwäche|Dehydrierung|Eine Seniorin übergibt sich seit zwei Tagen und ist sehr schwach.
Hundebiss im Park|Tierbiss|Ein freilaufender Hund hat einen Jogger in die Wade gebissen.
Alkoholvergiftung vor einem Club|Alkoholvergiftung|Eine junge Frau ist kaum ansprechbar, Freunde sind bei ihr.
''',False,dur=12)
ems('EMS BRAVO',2,'''
Sturz von der Leiter|Wirbelsäulenverletzung|Beim Reinigen der Regenrinne ist ein Mann aus zehn Fuß Höhe gestürzt.
Sturz im Supermarkt|Oberschenkelfraktur|Eine ältere Kundin ist auf nassem Boden ausgerutscht, das Bein ist verkürzt.
Football-Verletzung beim Training|Schädel-Hirn-Trauma|Nach einem Tackle war ein High-School-Spieler kurz bewusstlos.
Arbeitsunfall auf einer Baustelle|Oberschenkelfraktur|Ein Stahlträger ist auf das Bein eines Arbeiters gefallen.
Sportunfall im Skatepark|Unterarmfraktur|Ein Skater ist auf den Beton gestürzt.
Sturz im Nursing Home|Platzwunde|Ein Bewohner ist neben dem Bett gestürzt und blutet am Kopf.
Verbrennung in der Restaurantküche|Verbrennungen 2. Grades|Heißes Öl ist einem Koch über den Arm gelaufen.
Turnunfall in der Schule|Wirbelsäulenverletzung|Eine Schülerin ist vom Reck gefallen und klagt über Nackenschmerzen.
Unknown Medical, Welfare Check|Bewusstlosigkeit|Eine Smartwatch hat einen Sturz gemeldet, die Person antwortet nicht.
''',False,dur=14)
ems('EMS CHARLIE',3,'''
Brustschmerzen in einem Diner|Brustschmerzen|Ein 58-Jähriger klagt über Druck auf der Brust und schwitzt stark.
Atemnot bei COPD|Atemnot|Ein Patient mit COPD bekommt trotz Sauerstoff kaum Luft.
Asthmaanfall in der Schule|Asthmaanfall|Das Notfallspray eines Schülers wirkt nicht.
Diabetic Emergency|Unterzuckerung|Eine Diabetikerin ist verwirrt und zittert.
Krampfanfall in der Mall|Krampfanfall|Ein Mann krampft vor einem Schuhgeschäft, Passanten schützen seinen Kopf.
Starke Bauchschmerzen|Akutes Abdomen|Eine Frau krümmt sich seit Stunden vor Schmerzen.
Geburt steht bevor|Geburt|Die Wehen kommen im Abstand von zwei Minuten, das Hospital ist 25 Minuten entfernt.
Fieberkrampf bei Kleinkind|Fieberkrampf (Kind)|Ein zweijähriges Kind krampft bei 104 °F Fieber.
Schlangenbiss durch Rattlesnake|Schlangenbiss|Eine Klapperschlange hat einen Mann beim Gärtnern in die Hand gebissen.
Dialysepatient mit Schwäche|Herzrhythmusstörung|Ein Patient hat zwei Dialysetermine verpasst und fühlt sein Herz stolpern.
Synkope in der Kirche|Bewusstlosigkeit|Während des Gottesdienstes ist eine Frau zusammengebrochen.
Hitzschlag auf der Baustelle|Hitzschlag|Ein Dachdecker redet wirr und schwitzt nicht mehr.
''',True,dur=16)
ems('EMS DELTA',4,'''
STEMI, Verdacht auf Herzinfarkt|Herzinfarkt (STEMI)|Ein Mann hat seit 20 Minuten starke Schmerzen, die in den linken Arm ziehen.
Schlaganfall, Stroke Alert|Schlaganfall|Das Gesicht einer Frau hängt einseitig, sie kann den Arm nicht heben.
Anaphylaxie nach Erdnüssen|Anaphylaxie|Der Hals eines Jungen schwillt zu, ein EpiPen wurde bereits gesetzt.
Opioid Overdose in einem Restroom|Opioid-Überdosis|Eine Person liegt mit blauen Lippen in der Toilette eines Fast-Food-Restaurants.
Fentanyl Overdose in einer Wohnung|Opioid-Überdosis|Ein Mitbewohner atmet kaum noch, Naloxon wurde einmal gegeben.
Sepsis im Nursing Home|Sepsis|Ein Bewohner hat Fieber, niedrigen Blutdruck und ist nicht mehr ansprechbar.
Kind erstickt an Hot Dog|Fremdkörper in den Atemwegen (Kind)|Ein Kind bekommt beim Baseball-Spiel keine Luft mehr.
Stromunfall auf einem Dach|Stromunfall|Ein Handwerker hat eine Leitung berührt und liegt auf dem Dach.
Starke Magenblutung|Magenblutung|Ein Mann erbricht Blut und ist sehr blass.
Schwangere mit starker Blutung|Schwangerschaftskomplikation|Eine Frau in der 32. Woche blutet stark.
Pool-Unfall, Kleinkind unter Wasser|Beinahe-Ertrinken|Ein dreijähriges Kind wurde aus dem Backyard Pool gezogen und hustet.
''',True,dur=18,opt='ENG')
L('rd','EMS ECHO','''
Cardiac Arrest in einem Fitnessstudio|AMB ALS|Ein Mann ist auf dem Laufband zusammengebrochen, Trainer drücken und haben den AED geholt.
Cardiac Arrest zu Hause|AMB ALS|Eine Frau reanimiert ihren Mann nach Anweisung des 911 Centers.
Cardiac Arrest auf dem Golfplatz|AMB ALS|Ein Spieler liegt am 9. Loch, Mitspieler haben mit CPR begonnen.
Cardiac Arrest im Casino|AMB ALS|Ein Gast ist am Spielautomaten zusammengebrochen, der Sicherheitsdienst hat einen AED angelegt.
''',pat=(1,1),dur=24,diag='Herzstillstand (Cardiac Arrest)',opt='ENG EMSUP DOC',pr=5)
L('rd','TRANSFER','''
Interfacility Transfer zur Reha|TRANS|Ein Patient mit neuer Hüfte wird in eine Rehaklinik gebracht.
Interfacility Transfer zur Dialyse|TRANS|Eine Patientin braucht einen liegenden Transport zu ihrer Dialyse.
Entlassung nach Hause, Verlegung liegend|TRANS|Ein Patient kann nach Hause, aber nur liegend transportiert werden.
Verlegung ins Nursing Home|TRANS|Eine Patientin zieht nach dem Hospital in ein Pflegeheim um.
''',pat=(1,1),dur=10,diag='Prellungen',pr=1)
A('rd','CRITICAL CARE','Critical Care Interfacility Transfer|CCT|Ein beatmeter Patient muss in ein Level I Trauma Center verlegt werden.',pat=(1,1),diag='Beatmungspflicht',dur=18,pr=3)
A('rd','CRITICAL CARE','STEMI Verlegung ins Cardiac Center|CCT|Ein Community Hospital hat kein Katheterlabor, der Patient muss sofort weiter.',pat=(1,1),diag='Herzinfarkt (STEMI)',dur=16,pr=4)
A('rd','NICU TRANSPORT','Neonatal Interfacility Transfer|NICU|Ein Frühgeborenes in der 29. Woche muss im Inkubator in die Kinderklinik.',pat=(1,1),diag='Frühgeborenes',dur=20,pr=4)
A('rd','NICU TRANSPORT','Verlegung eines Kleinkinds in das Children’s Hospital|NICU|Ein Kleinkind mit schwerer Atemwegsinfektion braucht eine pädiatrische ICU.',pat=(1,1),diag='Fremdkörper in den Atemwegen (Kind)',dur=18,pr=4)
A('rd','BARIATRIC','Bariatric Patient, 600 lbs|BARI ENG|Ein Patient mit Atemnot passt nicht durch die Tür, eine Spezialtrage wird gebraucht.',pat=(1,1),diag='Atemnot',dur=28,pr=3)
A('rd','BARIATRIC','Bariatric Interfacility Transfer|BARI|Ein stark übergewichtiger Patient wird zu einer Untersuchung verlegt.',pat=(1,1),diag='Akutes Abdomen',dur=20,pr=2)
L('rd','BEHAVIORAL HEALTH','''
Mental Health Crisis in einem Park|CRISIS|Ein Mann ist sehr aufgewühlt und spricht mit sich selbst, er bedroht niemanden.
Panikattacke im Bus|CRISIS|Eine Frau hyperventiliert und hat Todesangst, ihre Schwester ist bei ihr.
Welfare Check nach Sorge der Familie|CRISIS|Eine Mutter macht sich Sorgen um ihren erwachsenen Sohn, der kaum noch isst.
Verwirrter Senior an der Bushaltestelle|CRISIS|Ein Mann mit Demenz weiß nicht, wo er wohnt.
Aufgelöste Person im Wartezimmer|CRISIS|Eine Frau weint und findet nach schlechten Nachrichten nicht mehr allein nach Hause.
''',pat=(0,0),dur=22,opt='LAW',pr=2)
L('rd','TRAUMA ALERT','''
Trauma Alert, Sturz vom Dach|AMB ALS|Ein Arbeiter ist aus 25 Fuß Höhe gestürzt und reagiert kaum.
Farm Accident, Arm in der Ballenpresse|AMB ALS ENG|Ein Farmer ist mit dem Arm in die Maschine geraten.
ATV Accident abseits der Straße|AMB ALS|Ein Quad hat sich überschlagen und den Fahrer unter sich begraben.
Chainsaw Accident|AMB ALS|Beim Baumfällen ist die Kettensäge ins Bein geraten.
Pferdetritt gegen die Brust|AMB ALS|Eine Reiterin wurde auf einer Ranch getreten und bekommt schlecht Luft.
''',pat=(1,1),dur=22,diag='Polytrauma',opt='MEDEVAC',pr=5)
L('rd','MEDEVAC','''
Medevac von einem Highway|MEDEVAC AMB ALS LAW|Nach einem Frontalzusammenstoß ist das nächste Trauma Center zu weit für die Straße.
Medevac aus einem Nationalpark|MEDEVAC AMB ALS|Ein Wanderer hat einen Herzinfarkt, die Straße ins Tal dauert über eine Stunde.
Medevac nach Farmunfall|MEDEVAC AMB ALS|Ein Traktor ist umgekippt, der Fahrer hat schwere innere Verletzungen.
''',pat=(1,2),dur=26,diag='Polytrauma',pr=5)
L('rd','MCI','''
MCI: Reisebus umgekippt|AMB*8 ALS*3 EMSUP*2 MCI AMBUS ENG*3 HRES BC LAW*3|Ein Charterbus mit 44 Fahrgästen ist von der Straße abgekommen und umgekippt.
MCI: Tribüne eingestürzt|AMB*8 ALS*3 EMSUP*2 MCI DOC ENG*3 LAD BC LAW*3|Bei einem High-School-Spiel ist eine Tribüne zusammengebrochen.
MCI: Food Poisoning auf einer Convention|AMB*8 ALS*2 EMSUP*2 MCI AMBUS|Über 30 Teilnehmer einer Tagung übergeben sich nach dem Buffet.
MCI: Kohlenmonoxid in einem Hotel|AMB*8 ALS*3 EMSUP*2 MCI ENG*3 LAD HAZ BC|Ein defekter Poolheizer hat ein Hotel mit CO gefüllt, viele Gäste sind benommen.
''',pat=(8,16),dur=70,diag='trauma',opt='MEDEVAC EM',pr=5,big=1)

# ================= CITY POLICE =================
L('pol','PRIORITY 3','''
Noise Complaint, laute Party|PD|Nachbarn beschweren sich über laute Musik und Autos auf dem Gehweg.
Parking Dispute vor der Einfahrt|PD|Zwei Nachbarn streiten lautstark, weil eine Einfahrt zugeparkt ist.
Trespassing auf einem Baugelände|PD|Jugendliche klettern auf einem Rohbau herum.
Vandalism, Graffiti an der Schule|PD|Zwei Personen besprühen die Wand einer Middle School.
Shoplifting im Supermarkt|PD|Der Sicherheitsdienst hält einen Ladendieb fest, der Steaks unter der Jacke hatte.
Porch Pirate gefilmt|PD|Eine Kamera zeigt, wie jemand Pakete von mehreren Veranden stiehlt.
Found Property, Rucksack mit Waffe|PD|Im Park wurde ein Rucksack mit einer Pistole gefunden.
Disorderly Conduct im Drive-Thru|PD|Ein Kunde schreit Mitarbeiter an und blockiert den Drive-Thru.
Suspicious Person am Spielplatz|PD|Ein Mann beobachtet seit einer Stunde parkende Autos und schaut in die Fenster.
Verlorenes Kind in der Mall|PD|Ein fünfjähriges Mädchen sucht seine Eltern.
Panhandling Complaint an der Kreuzung|PD|Eine Person läuft zwischen den Autos umher und bringt sich in Gefahr.
Landlord-Tenant Dispute|PD|Ein Vermieter hat die Schlösser ausgetauscht, der Mieter steht vor der Tür.
Juveniles mit BB Guns|PD*2|Jugendliche zielen mit täuschend echten Waffen auf Autos.
Abandoned Vehicle blockiert Feuerwehrzufahrt|PD|Ein Auto ohne Kennzeichen steht seit Tagen in einer Fire Lane.
''',pris=(0,1),dur=12,opt='TOW',pr=1)
L('pol','PRIORITY 2','''
Domestic Disturbance|PD*2|Nachbarn hören lautes Schreien und zerbrechendes Glas aus einer Wohnung.
Bar Fight|PD*3 AMB|In einer Sports Bar prügeln sich mehrere Gäste, Stühle fliegen.
Burglary Alarm in einem Geschäft|PD*2|Die Alarmanlage eines Elektronikladens hat ausgelöst, die Hintertür steht offen.
Residential Burglary in Progress|PD*3|Eine Bewohnerin sieht über ihre Kamera, wie jemand durch das Fenster einsteigt.
Vehicle Burglary Serie|PD*2|Auf einem Parkplatz wurden acht Autos aufgebrochen, zwei Verdächtige laufen weg.
Stolen Vehicle, Fahrzeug gesichtet|PD*2|Ein License Plate Reader hat ein gestohlenes Auto erkannt.
Catalytic Converter Theft in Progress|PD*2|Zwei Personen liegen nachts unter einem Pickup und sägen.
Drug Deal im Park|PD*2|Anwohner melden offenen Handel an einer Parkbank.
Assault vor einem Nightclub|PD*2 AMB|Ein Gast wurde vor der Tür niedergeschlagen.
Shoplifting durch organisierte Gruppe|PD*3|Sechs Personen räumen die Regale einer Drogerie in Müllsäcke.
Hit and Run auf einem Parkplatz|PD|Ein Auto hat drei geparkte Fahrzeuge gerammt und ist geflüchtet.
Threats am Arbeitsplatz|PD*2|Ein entlassener Mitarbeiter bedroht seine früheren Kollegen in der Lobby.
Indecent Exposure an der Bushaltestelle|PD|Ein Mann entblößt sich vor wartenden Fahrgästen.
Fraud, Gift Card Scam|PD|Ein Senior hat für 4.000 Dollar Geschenkkarten gekauft, der Betrüger ist noch in der Leitung.
Party auf dem Campus eskaliert|PD*4|Eine Fraternity Party mit 400 Gästen läuft aus dem Ruder, Flaschen fliegen.
Unwanted Person in einem Motel|PD*2|Ein Gast weigert sich, sein Zimmer zu verlassen, und ist aggressiv.
Street Takeover, Autos driften auf Kreuzung|PD*5 TRAF|Hunderte Zuschauer blockieren eine Kreuzung, Autos drehen Donuts.
Street Racing|PD*3 TRAF|Mehrere Autos liefern sich ein Rennen auf dem Boulevard.
Restraining Order Violation|PD*2|Ein Mann steht trotz Kontaktverbot vor dem Haus seiner Ex-Frau.
''',pris=(0,2),pat=(0,1),dur=18,diag='minor',opt='K9',pr=2)
L('pol','PRIORITY 1','''
Armed Robbery in einem Convenience Store|PD*4 DET|Ein Mann hat den Kassierer mit einer Pistole bedroht und ist zu Fuß geflüchtet.
Bankraub|PD*5 DET CSU|Ein Täter hat der Kassiererin einen Zettel gegeben und ist mit Bargeld verschwunden. Das FBI wird informiert.
Shots Fired, keine Verletzten|PD*4|Mehrere Anwohner und ShotSpotter melden Schüsse, Patronenhülsen liegen auf der Straße.
Carjacking|PD*4 DET|Zwei Täter haben eine Frau aus ihrem Auto gezogen und sind geflüchtet.
Home Invasion|PD*4 DET AMB|Maskierte Täter sind in ein Haus eingedrungen, die Familie ist im Badezimmer eingeschlossen.
Person mit Messer auf dem Gehweg|PD*4 AMB|Ein Mann läuft mit einem Küchenmesser herum und schreit Passanten an.
Officer Needs Assistance|PD*6|Ein Officer ringt mit einem Verdächtigen und ruft Verstärkung.
Kidnapping, AMBER Alert|PD*5 DET*2 K9|Ein siebenjähriges Kind wurde vor der Schule in ein Auto gezogen.
Juwelierraub, Smash and Grab|PD*4 DET CSU|Vier Maskierte haben mit Hämmern die Vitrinen eines Juweliers zerschlagen.
Gang Fight im Park|PD*6 GANG AMB|Zwei Gruppen mit je zehn Personen gehen mit Baseballschlägern aufeinander los.
Brandishing in einem Parking Lot|PD*3|Nach einem Streit um einen Parkplatz hat ein Fahrer eine Waffe gezeigt.
Robbery am Geldautomaten|PD*3 DET|Ein Student wurde beim Abheben überfallen und geschlagen.
''',pris=(0,3),pat=(0,1),dur=26,diag='minor',opt='K9 AIR DRONE CSU',pr=4)
L('pol','SHOOTING','''
Shooting, eine Person verletzt|PD*5 DET CSU AMB ALS|Ein Mann wurde auf einem Parkplatz angeschossen, der Täter ist in einem schwarzen Sedan geflüchtet.
Drive-By Shooting|PD*6 DET*2 CSU GANG AMB*2 ALS|Aus einem fahrenden Auto wurde auf ein Haus geschossen, zwei Personen sind getroffen.
Shooting in einem Nightclub|PD*8 PSGT DET*2 CSU AMB*3 ALS EMSUP|Nach einem Streit fielen im Club Schüsse, Gäste rennen in Panik auf die Straße.
''',pat=(1,3),pris=(0,2),dur=40,diag='gsw',opt='AIR K9 PCMD',pr=5)
A('pol','STABBING','Stabbing in einer Wohnung|PD*3 DET CSU AMB ALS|Nach einem Streit wurde ein Mann mit einem Messer verletzt, die Verdächtige wartet in der Küche.',pat=(1,1),pris=(1,1),dur=32,diag='stab',pr=5)
A('pol','STABBING','Stabbing an einer Bushaltestelle|PD*4 DET CSU AMB ALS|Ein Fahrgast wurde nach einem Streit in den Bauch gestochen, der Täter läuft Richtung Park.',pat=(1,1),pris=(0,1),dur=32,diag='stab',opt='K9 AIR',pr=5)
L('pol','DEATH INVESTIGATION','''
Homicide in einem Apartment|PD*3 DET*2 CSU ME MEV|In einer Wohnung wurde eine getötete Person gefunden, die Tür war aufgebrochen.
Unattended Death|PD ME MEV|Ein allein lebender Mann wurde nach einer Woche tot in seiner Wohnung gefunden.
Leichenfund am Flussufer|PD*2 DET CSU ME MEV|Ein Angler hat eine leblose Person am Ufer entdeckt.
''',dur=45,pr=3)
L('pol','TRAFFIC','''
Fender Bender ohne Verletzte|PD|Zwei Autos sind an einer Ampel leicht zusammengestoßen, die Fahrer tauschen Daten aus.
DUI, Fahrer schläft am Steuer|PD TRAF|Ein Auto steht an einer grünen Ampel, der Fahrer schläft und riecht nach Alkohol.
DUI Checkpoint|PD*2 TRAF*2|An einer Ausfallstraße wird ein Kontrollpunkt für Alkohol am Steuer aufgebaut.
Ampelausfall an großer Kreuzung|TRAF|Die Ampeln sind ausgefallen, niemand hält sich an die Four-Way-Stop-Regel.
Reckless Driver in einer School Zone|MOTOR|Ein Pickup rast jeden Morgen durch die School Zone.
Fatal Crash, Unfallaufnahme|PD*2 TRAF ME MEV|Bei einem Unfall an einer Kreuzung ist ein Mensch gestorben, die Unfallstelle wird vermessen.
Funeral Escort|MOTOR*2|Ein Trauerzug mit 60 Fahrzeugen muss durch die Innenstadt begleitet werden.
Oversize Load Escort|MOTOR|Ein halbes Fertighaus auf einem Tieflader muss durch die Stadt.
Radar Enforcement im Wohngebiet|TRAF|Anwohner beschweren sich über Raser, es wird gemessen und angehalten.
''',pris=(0,0),dur=18,opt='TOW',pr=2)
L('pol','INVESTIGATION','''
Search Warrant, Drogenwohnung|PD*2 DET*2 GANG|Ermittler durchsuchen eine Wohnung, in der mit Meth gehandelt wird.
Chop Shop entdeckt|PD*3 DET*2 CSU|In einer Halle werden gestohlene Autos zerlegt.
Undercover Buy-Bust|GANG*2 PD*2|Ein verdeckter Kauf ist abgeschlossen, der Dealer soll festgenommen werden.
Cold Case, neue Spur an einem Haus|DET CSU|Unter einer Terrasse sollen Beweismittel aus einem alten Fall liegen.
Human Trafficking Tip in einem Motel|DET*2 PD*2 CRISIS|Eine Rezeptionistin meldet mehrere eingeschüchterte junge Frauen auf einem Zimmer.
''',pris=(0,3),dur=35,opt='K9 PVAN',pr=3)
L('pol','PRISONER TRANSPORT','''
Gefangenentransport zum Gericht|PVAN|Sechs Häftlinge aus den Holding Cells müssen zum Courthouse gebracht werden.
Sammeltransport nach Razzia|PVAN PD|Nach einer Razzia warten mehrere Festgenommene auf den Transport.
''',dur=16,pr=1)
L('pol','CROWD CONTROL','''
Demonstration vor der City Hall|PD*4 MFF|Etwa 800 Menschen demonstrieren friedlich, der Verkehr muss umgeleitet werden.
Protest blockiert Straße|PD*6 MFF*2 PSGT|Demonstrierende sitzen auf einer Hauptstraße, Autos stauen sich.
Konzert, Einlass außer Kontrolle|PD*5 MOUNT|Vor einer Arena drängen Tausende ohne Ticket gegen die Absperrungen.
Parade Security|PD*4 MOUNT MOTOR*2|Eine Parade zieht durch Downtown, die Strecke muss freigehalten werden.
''',pris=(0,3),dur=50,opt='AIR DRONE PVAN',pr=2)
L('pol','SWAT','''
Barricaded Subject|SWAT NEG PD*4 PCMD AMB TEMS|Ein bewaffneter Mann hat sich in seinem Haus verschanzt und reagiert nicht auf Ansprache.
Hostage Situation in einer Bank|SWAT*2 SWATA NEG PD*6 PCMD AMB*2 TEMS|Ein gescheiterter Bankräuber hält vier Kunden fest und fordert ein Fluchtauto.
High-Risk Warrant|SWAT PD*2 DET|Ein Durchsuchungsbeschluss bei einem Verdächtigen mit mehreren Gewehren soll vollstreckt werden.
Active Shooter in einem Bürogebäude|SWAT*2 SWATA PD*10 PSGT*2 PCMD AMB*4 ALS*2 TEMS EMSUP ENG|Aus einem Bürogebäude werden Schüsse gemeldet, Mitarbeiter haben sich eingeschlossen.
Swatting Call geprüft|PD*4 SWAT|Eine angebliche Geiselnahme wurde anonym gemeldet, vieles spricht für einen Fake Call.
''',pat=(0,2),pris=(1,2),dur=60,diag='gsw',opt='AIR DRONE K9',pr=5)
L('pol','BOMB SQUAD','''
Suspicious Package am Bahnhof|BOMB PD*4 K9|Ein herrenloser Koffer steht seit zwei Stunden vor den Ticketschaltern.
Bomb Threat gegen eine High School|BOMB PD*5 K9|Per E-Mail wurde eine Bombe angekündigt, die Schule ist evakuiert.
Pipe Bomb in einem Mülleimer|BOMB TCV PD*5 ENG AMB|Ein Straßenreiniger hat ein Rohr mit Drähten gefunden.
Alte Dynamitstangen in einer Scheune|BOMB PD*2 ENG|Beim Ausräumen einer Scheune sind schwitzende Dynamitstangen aufgetaucht.
WWII Grenade im Nachlass|BOMB PD|Angehörige haben auf dem Dachboden eine Handgranate gefunden.
''',dur=50,opt='ATF',pr=4)
L('pol','AIR SUPPORT','''
Flüchtiger Täter, Luftunterstützung|PD*4 K9 AIR|Ein Einbrecher ist durch mehrere Backyards geflüchtet, ein Bereich wird umstellt.
Vehicle Pursuit in der Stadt|PD*6 AIR|Ein gestohlener SUV flüchtet mit hoher Geschwindigkeit durch die Innenstadt.
Laser gegen Flugzeuge|AIR PD*2|Ein Pilot meldet, dass er beim Landeanflug mit einem Laser geblendet wurde.
''',pris=(0,2),dur=28,pr=4)
L('pol','DRONE','''
Drone Unit sucht Verdächtigen auf Dach|DRONE PD*3|Ein Einbrecher ist auf ein Flachdach geklettert, von unten ist nichts zu sehen.
Illegale Drohne über dem Stadion|DRONE PD|Eine private Drohne kreist über dem Spielfeld.
''',pris=(0,1),dur=20,pr=2)
L('pol','MARINE','''
Boot ohne Licht im Hafen|HARB|Ein Motorboot fährt nachts ohne Beleuchtung durch das Hafenbecken.
Betrunkener Bootsführer|HARB|Zeugen melden ein Boot, das Schlangenlinien zwischen Seglern fährt.
Gestohlenes Boot gesichtet|HARB PD|Ein gestohlenes Boot liegt an einer fremden Marina.
Evidence Dive, Waffe im Fluss|DIVE HARB|Eine Tatwaffe soll von einer Brücke geworfen worden sein.
''',pris=(0,1),dur=24,pr=2)
A('pol','MASS SHOOTING','Active Shooter in einer Mall|SWAT*2 SWATA PD*14 PSGT*2 DET*2 CSU PCMD NEG AMB*8 ALS*3 TEMS EMSUP MCI ENG*3 BC|In einer Shopping Mall fallen Schüsse, Hunderte flüchten auf den Parkplatz.',pat=(5,12),pris=(1,1),dur=110,diag='gsw',opt='AIR FBI ATF SO HP MEDEVAC CRISIS EM BOMB',pr=5,big=1)
A('pol','CIVIL UNREST','Riot in Downtown|MFF*4 PD*12 PSGT*2 PCMD PVAN*2 AMB*3 ENG*3 BC|Nach einem Urteil sind Proteste eskaliert, Geschäfte werden geplündert und Autos brennen.',pat=(1,6),pris=(4,12),dur=120,diag='minor',opt='AIR SO HP GMP MOUNT',pr=5,big=1)

# ================= SHERIFF =================
L('so','PRIORITY 3','''
Livestock on the Road|SO|Mehrere Rinder stehen nachts auf einer County Road.
Property Line Dispute auf dem Land|SO|Zwei Grundstücksbesitzer streiten mit Gewehren in der Hand über einen Zaun.
Alarm in einer Lagerhalle im Umland|SO|Die Alarmanlage einer abgelegenen Halle hat ausgelöst.
Trespassers auf einer Ranch|SO|Fremde Fahrzeuge stehen auf einer privaten Weide.
Civil Standby beim Auszug|SO|Eine Frau holt nach einer Trennung ihre Sachen und bittet um Begleitung.
Gunfire Complaint auf dem Land|SO|Nachbarn schießen nach Einbruch der Dunkelheit auf Zielscheiben.
Illegal Dumping an der County Road|SO|Ein Lieferwagen kippt Bauschutt in den Graben.
Welfare Check auf einer abgelegenen Farm|SO|Die Post stapelt sich seit Tagen, niemand antwortet.
Mailbox Baseball|SO|Jugendliche schlagen aus einem fahrenden Pickup Briefkästen ab.
Vagrant in einer Scheune|SO|Ein Farmer hat eine schlafende Person in seiner Scheune entdeckt.
''',pris=(0,1),dur=14,opt='AC',pr=1)
L('so','PRIORITY 2','''
Domestic Disturbance im Trailer Park|SO*2|Laute Schreie aus einem Mobile Home, ein Kind steht weinend davor.
Farm Equipment Theft|SO*2|Ein Traktor mit GPS-Anlage wurde gestohlen, das Signal bewegt sich noch.
Cattle Rustling|SO*2 SDET|Einem Rancher fehlen 30 Rinder, Reifenspuren führen zur Straße.
Roadhouse Brawl|SO*3 AMB|In einem Roadhouse an der County Line prügeln sich Biker.
Burglary in einem Farmhaus|SO*2|Die Bewohner kamen nach Hause und fanden die Tür eingetreten.
Copper Theft an einer Pumpstation|SO*2|Unbekannte ziehen Kupferkabel aus einer Anlage.
Meth Lab Verdacht auf dem Land|SO*3 SDET|Aus einem Wohnwagen riecht es stark chemisch, Gasflaschen liegen herum.
Prowler am Haus|SO*2|Eine allein lebende Frau hört Schritte auf der Veranda.
Inmate Fight im County Jail|SO*3 AMB|Im Jail sind mehrere Insassen aufeinander losgegangen.
Stolen ATV Pursuit|SO*2|Ein gestohlenes Quad flüchtet über Felder.
''',pris=(0,2),pat=(0,1),dur=22,diag='minor',opt='SK9',pr=2)
L('so','PRIORITY 1','''
Shots Fired auf einer County Road|SO*4 SDET|Ein Autofahrer wurde beschossen, die Heckscheibe ist zersplittert.
Armed Subject auf einer Farm|SO*4 SSGT|Ein Mann mit Gewehr droht, auf jeden zu schießen, der das Grundstück betritt.
Pursuit durch das County|SO*4|Ein Pickup flüchtet nach einer Verkehrskontrolle über Landstraßen.
Escaped Inmate|SO*5 SK9 SSGT|Ein Häftling ist beim Arbeitseinsatz weggelaufen.
Armed Robbery in einem Country Store|SO*3 SDET|Ein maskierter Täter hat den einzigen Laden im Ort überfallen.
''',pris=(1,2),pat=(0,1),dur=34,diag='gsw',opt='SAIR AIR POSSE HP',pr=4)
L('so','COURT & CIVIL','''
Eviction, Räumung einer Wohnung|CIVIL SO|Ein Räumungstitel muss vollstreckt werden, der Mieter hat sich eingeschlossen.
Subpoena Zustellung|CIVIL|Eine Zeugenvorladung muss persönlich übergeben werden.
Protective Order Zustellung|CIVIL|Ein Kontaktverbot muss heute noch zugestellt werden.
Courthouse Security, Tumult im Gerichtssaal|SO*3|Nach einem Urteil gehen zwei Familien im Courthouse aufeinander los.
''',pris=(0,1),dur=14,pr=1)
L('so','WARRANT','''
Felony Warrant auf einer Ranch|WARR SO*2|Ein gesuchter Straftäter hält sich bei Verwandten auf.
Failure to Appear, Haftbefehl|WARR|Ein Angeklagter ist nicht vor Gericht erschienen.
Fugitive in einem Mobile Home Park|WARR SO*2 SK9|Nach einem Hinweis soll ein Flüchtiger festgenommen werden.
''',pris=(1,1),dur=26,pr=3)
L('so','JAIL TRANSPORT','''
Jail Transport ins State Prison|JAIL|Acht verurteilte Häftlinge werden ins Staatsgefängnis verlegt.
Jail Transport zum Arzt|JAIL|Ein Häftling braucht unter Bewachung eine Untersuchung im Hospital.
Überfülltes County Jail, Verlegung|JBUS SO|25 Insassen müssen in ein Nachbarcounty gebracht werden.
''',dur=20,pr=1)
L('so','SPECIAL RESPONSE','''
Standoff auf einer Ranch|SERT*2 SO*6 SSGT SCMD NEG AMB TEMS|Eine bewaffnete Familie weigert sich seit Stunden, das Grundstück zu verlassen.
Jail Riot|SERT*2 SO*8 SSGT*2 SCMD AMB*2|Insassen haben einen Zellenblock übernommen und Matratzen angezündet.
Manhunt nach Flucht aus dem Jail|SERT SO*6 SK9*2 SAIR POSSE SCMD|Zwei gefährliche Häftlinge sind in ein Waldgebiet geflüchtet.
''',pris=(1,4),pat=(0,2),dur=80,diag='minor',opt='HP USMS',pr=5)
L('so','MARINE PATROL','''
Boat Accident auf dem See|SBOAT AMB ALS|Zwei Motorboote sind zusammengestoßen, eine Person ist über Bord gegangen.
Jet-Ski Accident|SBOAT AMB|Ein Jet-Ski ist gegen einen Steg gefahren.
Boating Under the Influence|SBOAT|Ein Bootsführer hat offensichtlich zu viel getrunken.
Treibendes Boot ohne Insassen|SBOAT SO|Ein Fischerboot treibt leer auf dem See, der Motor läuft noch.
''',pat=(0,2),dur=26,diag='water',pr=3)

# ================= STATE POLICE =================
L('hp','TRAFFIC','''
Speeder, 110 mph auf der Interstate|HP|Ein Sportwagen wurde mit 110 mph in einer 70er Zone gemessen.
Disabled Vehicle auf dem Standstreifen|HP|Eine Familie steht mit qualmendem Motor auf dem Standstreifen der Interstate.
Debris auf der Interstate|HP TCT|Eine Leiter liegt mitten auf der Fahrbahn, Autos weichen aus.
Aggressive Driver auf dem Highway|UNM|Ein Pickup drängelt und schneidet andere Fahrer.
Reckless Motorcycles auf dem Highway|HP*2|Eine Gruppe Motorräder fährt Wheelies zwischen den Autos.
Road Rage auf dem Freeway|HP*2|Zwei Fahrer haben auf dem Seitenstreifen angehalten und streiten.
HOV Lane Enforcement auf dem Freeway|MOTOR|Eine Schaufensterpuppe sitzt auf dem Beifahrersitz, die Carpool Lane wird kontrolliert.
Abandoned Car auf der Interstate|HP TOW|Ein verlassenes Auto steht halb auf der rechten Spur.
Fahrer mit defektem Licht auf dem Highway|HP|Ein Fahrzeug fährt nachts komplett ohne Licht.
''',pris=(0,1),dur=12,pr=1)
L('hp','CRASH','''
Interstate Crash mit Verletzten|HP*2 ENG AMB TCT|Drei Autos sind auf der Interstate zusammengestoßen, zwei Spuren sind blockiert.
Rollover auf dem Highway|HP*2 ENG RES AMB ALS TCT|Ein SUV hat sich überschlagen und liegt im Median.
Jackknifed Tractor-Trailer auf der Interstate|HP*2 HTOW TCT*2|Ein Sattelzug steht quer über alle Spuren.
Big Rig verliert Ladung auf dem Freeway|HP*2 ROAD TCT|Tausende Pfund Kartoffeln liegen auf der Fahrbahn.
Falschfahrer auf der Interstate|HP*4|Mehrere Anrufer melden ein Auto, das auf der falschen Seite fährt.
Move Over Violation, Trooper-Fahrzeug gerammt|HP*3 AMB ENG|Ein Auto ist am Straßenrand in einen Streifenwagen gefahren.
Highway Crash mit Hirsch|HP|Ein Auto ist mit einem Hirsch kollidiert, das Tier liegt auf der Fahrbahn.
Fatal Crash auf dem Highway, Reconstruction|HP*2 RECON TCT ME MEV|Nach einem tödlichen Unfall wird die Spur für die Rekonstruktion gesperrt.
Tanker Rollover auf dem Highway|HP*3 ENG*2 HAZ FOAM BC HTOW TCT*2|Ein Tanklaster mit 8.000 Gallonen Benzin ist in einer Auffahrt umgekippt.
Livestock Trailer umgekippt auf dem Highway|HP*2 AC HTOW TCT|Ein Viehtransporter liegt auf der Seite, Schweine laufen über den Highway.
''',pat=(0,3),dur=32,diag='trauma',opt='TOW MEDEVAC SSP',pr=4)
L('hp','PURSUIT','''
Verfolgungsfahrt auf der Interstate|HP*5|Nach einem Raub flüchtet ein Fahrzeug mit 120 mph, Stop Sticks werden vorbereitet.
Verfolgungsfahrt mit Air Support|HP*5 HAIR|Der Fahrer hat die Interstate verlassen, der Hubschrauber hält Sichtkontakt.
Stolen Semi auf der Interstate|HP*5 HSGT|Ein gestohlener Sattelzug ignoriert alle Haltezeichen.
''',pris=(1,2),dur=34,opt='AIR SO',pr=5)
L('hp','ENFORCEMENT','''
Commercial Vehicle Inspection|CVE|Ein Tractor-Trailer hat rauchende Bremsen und keine gültigen Papiere.
Overweight Truck an der Weigh Station|CVE|Ein Lastwagen hat die Waage umfahren.
Drug Interdiction Stop auf dem Highway|HP*2 HK9|Ein Trooper hat bei einer Kontrolle starken Geruch und Widersprüche bemerkt.
Sobriety Checkpoint am Highway|HP*3 DUI|Am Holiday Weekend wird ein großer Kontrollpunkt aufgebaut.
DUI Driver auf der Interstate|HP|Ein Auto pendelt über drei Spuren.
Stolen Vehicle auf der Interstate|HP*3|Ein License Plate Reader meldet ein gestohlenes Fahrzeug.
HazMat Placard Violation|CVE HP|Ein Truck mit Gefahrgut fährt ohne Kennzeichnung durch einen Tunnel.
''',pris=(0,1),dur=20,opt='TOW',pr=2)
A('hp','PILEUP','Massenkarambolage auf der Interstate, 40 Fahrzeuge|HP*8 HSGT*2 RECON ENG*6 LAD HRES*2 BC*2 AMB*10 ALS*3 EMSUP MCI TOW*4 HTOW*2 TCT*3|Bei plötzlichem Nebel sind über 40 Fahrzeuge ineinander gefahren, darunter mehrere Trucks.',pat=(8,16),dur=110,diag='trauma',opt='MEDEVAC HAIR EM ROAD ME',pr=5,big=1)
L('hp','TACTICAL','''
Armed Suspect auf einem Rastplatz|STAC HP*5 HSGT|Ein gesuchter Mörder sitzt bewaffnet in einem Wohnmobil auf einem Rastplatz.
Standoff auf dem Highway|STAC HP*6 HSGT NEG AMB TEMS|Nach einer Verfolgung verschanzt sich der Fahrer im Auto, der Highway ist gesperrt.
''',pris=(1,1),dur=60,opt='HAIR K9',pr=5)

# ================= FEDERAL =================
L('fed','FBI','''
FBI: Bank Robbery Serie|FBI*2 ERT|Dieselbe Tätergruppe hat die vierte Bank überfallen, Spuren werden gesichert.
FBI: Kidnapping über Staatsgrenze|FBI*3 ERT|Ein entführtes Kind soll über die State Line gebracht worden sein.
FBI: Cyber Crime Durchsuchung|FBI*3 ERT|In einem Haus stehen Server einer Ransomware-Gruppe.
FBI: Public Corruption Arrest|FBI*2|Ein County Commissioner soll wegen Bestechung festgenommen werden.
FBI: Terror Tip geprüft|FBI*2|Ein Hinweis meldet auffällige Chemikalienkäufe.
FBI: Art Theft Ring|FBI*2 ERT|In einem Lagerraum sollen gestohlene Gemälde liegen.
FBI: Human Trafficking Operation|FBI*4 ERT|In mehreren Motels werden gleichzeitig Räume durchsucht.
FBI: High-Risk Arrest|FBI*3 FSWAT|Ein bewaffneter Anführer einer Gang soll in seinem Haus festgenommen werden.
''',pris=(0,3),dur=45,opt='PD SO',pr=3)
L('fed','DEA','''
DEA: Fentanyl Stash House|DEA*3|In einem Wohnhaus werden Zehntausende Tabletten vermutet.
DEA: Pill Mill Durchsuchung|DEA*2|Eine Klinik verschreibt massenhaft Oxycodon.
DEA: Meth Lab|DEA*2 DLAB|In einer Scheune wurde ein aktives Labor gefunden, es besteht Explosionsgefahr.
DEA: Cartel Money Drop|DEA*3|Auf einem Truck Stop soll eine Tasche mit Bargeld übergeben werden.
DEA: Marijuana Grow im National Forest|DEA*2 HTAC|In einem Canyon wurden Tausende Pflanzen entdeckt.
''',pris=(0,4),dur=40,opt='PD SO HP',pr=3)
L('fed','ATF','''
ATF: Illegaler Waffenhandel|ATF*2|Ein Händler verkauft Waffen ohne Background Check vom Kofferraum aus.
ATF: Straw Purchase Ring|ATF*2|Mehrere Personen kaufen im Auftrag Waffen für eine Gang.
ATF: Arson mit Todesfolge|ATF NRT ERT|Ein Lagerhausbrand wurde vermutlich gelegt, das National Response Team untersucht die Brandstelle.
ATF: Bombenanschlag, Spurensicherung|ATF*2 NRT|Vor einem Bürogebäude ist ein Sprengsatz detoniert, Fragmente liegen im ganzen Block.
ATF: Pipe Bomb Werkstatt|ATF*2 BOMB|In einer Garage wurden Rohre und Schwarzpulver gefunden.
ATF: Einbruch in einen Gun Store|ATF PD|Aus einem Waffengeschäft wurden 60 Pistolen gestohlen.
''',pris=(0,2),dur=45,pr=3)
L('fed','U.S. MARSHALS','''
Marshals: Fugitive Arrest|USMS*2|Ein Flüchtiger der Kategorie 15 Most Wanted wurde gesehen.
Marshals: Prisoner Transport zum Federal Court|MTRANS|Zwei Angeklagte müssen zum Bundesgericht gebracht werden.
Marshals: Witness Protection Umzug|USMS*2|Eine geschützte Zeugin muss unauffällig umziehen.
Marshals: Fugitive Task Force Operation|FTF USMS PD*2|Die Task Force nimmt an einem Morgen mehrere Gewalttäter fest.
Marshals: Drohung gegen einen Federal Judge|USMS*2|Vor dem Haus eines Bundesrichters wurde ein Drohbrief gefunden.
Marshals: Sex Offender Compliance Check|USMS|Ein registrierter Straftäter wohnt nicht mehr an der gemeldeten Adresse.
''',pris=(0,2),dur=30,pr=2)
L('fed','SECRET SERVICE','''
Secret Service: Counterfeit Money im Supermarkt|USSS|An mehreren Kassen wurden gefälschte 100-Dollar-Noten angenommen.
Secret Service: Drohung gegen den President|USSS*2|Jemand hat online eine konkrete Drohung veröffentlicht.
Secret Service: Motorcade Route Check|USSS*3 PD*4 MOTOR*2|Die Strecke für einen hohen Besuch muss gesichert werden.
Secret Service: Credit Card Skimming|USSS|An mehreren Zapfsäulen wurden Skimmer gefunden.
''',pris=(0,1),dur=35,pr=2)
L('fed','HOMELAND SECURITY','''
Border Patrol: Drug Smuggling Vehicle|BP*2|Ein Van ist an einem Checkpoint durchgebrochen.
Border Patrol: Verletzte Person in der Wüste|BP*2 AMB|Ein Mann mit Hitzschlag wurde abseits der Straße gefunden.
Border Patrol: Tunnel entdeckt|BP*3 HSI|In einem Lagerhaus wurde der Einstieg zu einem Schmuggeltunnel gefunden.
CBP Air: Verdächtiges Kleinflugzeug|CBPAIR BP*2|Eine Maschine ohne Transponder ist nahe der Grenze gelandet.
''',pris=(0,3),pat=(0,1),dur=35,diag='Hitzschlag',st=['TX','AZ','NM','CA'],pr=3,wt=1.4)
L('fed','HOMELAND SECURITY','''
HSI: Gefälschte Markenware im Hafen|HSI*2|Ein Container ist voll mit gefälschten Sneakers und Elektronik.
HSI: Smuggling Ring|HSI*3 BP|In einem Lagerhaus soll eine Schleusergruppe Menschen festhalten.
HSI: Verdächtige Fracht am Flughafen|HSI*2|In einer Sendung wurden Teile für automatische Waffen entdeckt.
''',pris=(0,3),dur=38,pr=3)
A('fed','VIP PROTECTION','Presidential Visit|USSS*5 CAT PD*10 MOTOR*4 SWAT BOMB AMB ALS|Der President spricht in der Stadt. Route, Halle und Hotel müssen gesichert werden.',dur=140,opt='AIR HP SO FBI TEMS',pr=5,big=1)
A('fed','TERRORISM','Terroranschlag auf ein Federal Building|FBI*6 ERT*2 FCMD FSWAT ATF*2 NRT PD*10 BOMB ENG*8 LAD*2 USAR BC*2 AMB*10 ALS*3 EMSUP MCI|Vor einem Bundesgebäude ist ein Fahrzeug explodiert, die Fassade ist eingestürzt.',pat=(8,16),dur=150,diag='trauma',opt='GMP CST EM DMORT MEDEVAC',pr=5,big=1)

# ================= COAST GUARD =================
L('cg','SEARCH & RESCUE','''
Mayday, Boot sinkt|RBS*2|Ein 24-Fuß-Motorboot nimmt Wasser auf, drei Personen tragen Schwimmwesten.
Boot mit Motorschaden|RBS|Ein Fischerboot treibt mit Motorschaden auf die Felsen zu.
Kajakfahrer überfällig|RBS CGT|Zwei Kajakfahrer sind seit drei Stunden nicht zurück.
Segelboot gekentert|RBS|Eine Jolle ist gekentert, zwei Segler halten sich am Rumpf fest.
Person über Bord, Boot im Hafen|RBS*2|Von einem Ausflugsboot ist ein Passagier ins Wasser gefallen.
Medevac von einem Frachter|CGH|Ein Seemann auf einem Frachter hat einen Herzinfarkt, das Schiff ist 40 Meilen vor der Küste.
Fischkutter in schwerer See|MLB CGH|Ein Trawler hat Schlagseite, die Wellen sind 15 Fuß hoch.
Diver in Distress, Boot meldet Dekompression|RBS AMB|Ein Taucher ist zu schnell aufgetaucht und klagt über Gelenkschmerzen.
Surfer abgetrieben an der Brandung|RBS CGH|Ein Surfer wird von der Strömung immer weiter hinausgezogen.
EPIRB Alarm, Boot nicht erreichbar|RBS CGH|Ein Notfunksender sendet, das Boot antwortet nicht.
Yacht auf Grund gelaufen|RBS|Eine Yacht sitzt auf einer Sandbank fest, die Tide fällt.
''',pat=(0,2),dur=35,diag='water',opt='AMB HARB',pr=4)
L('cg','MARITIME SECURITY','''
Drug Smuggling, Go-Fast Boat|CUT RBS*2 CGH|Ein Schnellboot mit vier Außenbordern flüchtet mit Paketen an Deck.
Safety Boarding im Hafen|RBS|Ein Charterboot scheint überladen zu sein.
Security Zone verletzt, Boot am Marinekai|RBS*2|Ein Sportboot ist in eine gesperrte Zone vor einem Navy-Schiff gefahren.
Illegale Fischerei, Boot im Schutzgebiet|CUT|Ein Fischkutter hat seine Netze in einem Schutzgebiet ausgelegt.
Cutter eskortiert Kreuzfahrtschiff im Hafen|CUT RBS|Ein großes Kreuzfahrtschiff wird durch die Hafeneinfahrt begleitet.
''',dur=40,opt='HSI',pr=2)
L('cg','POLLUTION','''
Oil Spill in der Marina|POLL RBS|Aus einem gesunkenen Boot tritt Diesel aus, ein Film breitet sich aus.
Frachter verliert Schweröl im Hafen|POLL*2 RBS*2 CGT|Beim Bunkern sind 600 Gallonen Schweröl ausgelaufen.
Unbekannte Fässer am Strand|POLL CGT|Am Strand sind drei Metallfässer angespült worden.
''',dur=50,opt='HAZ WARD',pr=3)
A('cg','MAJOR MARINE','Fähre brennt im Hafen, 180 Passagiere|CUT RBS*4 MLB CGH*2 FBOAT AMB*8 ALS*2 EMSUP MCI ENG*3 BC|Im Maschinenraum einer Fähre brennt es, 180 Passagiere müssen auf Boote umsteigen.',pat=(4,10),dur=110,diag='fire',opt='HARB SARH LAW EM',pr=5,big=1)

# ================= RANGERS =================
L('pr','RANGER','''
Lost Hiker am Trail|RANG|Eine Wanderin hat den Trail verloren, der Handyakku ist fast leer.
Bär auf dem Campground|RANG|Ein Schwarzbär durchsucht Kühlboxen und lässt sich nicht vertreiben.
Verletzter Wanderer auf dem Trail|RANG RRES AMB|Ein Wanderer ist umgeknickt und kann zwei Meilen vom Parkplatz nicht mehr laufen.
Illegal Camping im Park|RANG|Eine Gruppe hat in einer geschützten Wiese Zelte aufgebaut.
Betrunkene Camper im Park|RANG*2|Auf einem Campground wird laut gestritten, Flaschen fliegen.
Kletterer in der Klippe|RRES RANG AMB|Ein Kletterer hat sich verstiegen und kommt weder hoch noch runter.
Off-Road Vehicle im Park Schutzgebiet|RANG|Ein Jeep pflügt durch eine geschützte Dünenlandschaft.
Tourist zu nah am Bison im Park|RANG AMB|Ein Tourist wollte ein Selfie und wurde auf die Hörner genommen.
Car Break-ins am Trailhead|RANG*2|An einem Wanderparkplatz wurden fünf Autos aufgebrochen.
Vandalism an Felszeichnungen im Park|RANG|Jemand hat Namen in historische Felsmalereien geritzt.
Hitze-Notfall auf dem Canyon Trail|RRES RANG AMB ALS|Eine Wanderin ist bei 105 °F zusammengebrochen.
''',pat=(0,1),pris=(0,1),dur=24,diag='minor',pr=2)
L('pr','GAME WARDEN','''
Wilderer mit Scheinwerfer im Wald|WARD|Aus einem Pickup wird nachts mit Scheinwerfern auf Hirsche geschossen.
Jagd ohne License|WARD|Ein Jäger kann keine Lizenz vorzeigen.
Fishing Over Limit am See|WARD|Zwei Angler haben Dutzende Fische über dem Bag Limit.
Verletzter Hirsch an der Straße im Wald|WARD|Ein angefahrener Hirsch liegt neben einer Landstraße.
Alligator im Swimmingpool|WARD|In einem Backyard Pool schwimmt ein sieben Fuß langer Alligator.
Mountain Lion in einer Nachbarschaft am Wald|WARD*2|Eine Kamera zeigt einen Puma zwischen den Häusern.
Illegaler Handel mit Wildtieren|WARD*2 WK9|In einem Lagerraum werden lebende Schildkröten und Felle vermutet.
Hunting Accident im Wald|WARD AMB ALS|Ein Jäger wurde versehentlich von seinem Begleiter angeschossen.
Boating Safety Check auf dem See|WBOAT|An einem langen Wochenende werden Schwimmwesten und Registrierung kontrolliert.
Net Fishing bei Nacht auf dem See|WBOAT WARD|Zwei Boote ziehen verbotene Netze durch den See.
''',pris=(0,1),pat=(0,0),dur=22,opt='AC',pr=2)

# ================= SAR =================
L('sar','SAR','''
Missing Child am Waldrand|SAR*2 SARK LAW|Ein sechsjähriger Junge ist beim Spielen im Wald verschwunden.
Missing Person mit Dementia|SAR SARK LAW|Ein 81-Jähriger ist aus einem Nursing Home weggelaufen.
Lost Hunter im Wald|SAR SARK|Ein Jäger ist nach Einbruch der Dunkelheit nicht zurückgekehrt.
Wanderer abgestürzt am Canyon|SAR MTN SARC AMB ALS|Ein Wanderer ist 40 Fuß tief gestürzt und liegt auf einem Vorsprung.
Kletterer im Berg gestrandet, Canyon|MTN*2 SARC|Zwei Kletterer sitzen bei einbrechender Dunkelheit in der Wand fest.
Überfällige Rucksackgruppe im Park|SAR*3 SARC SARK|Vier Studierende sind seit einem Tag überfällig.
Swiftwater Rescue, Auto im Fluss|SWIFT AMB LAW|Ein Auto wurde an einer überfluteten Furt weggespült, der Fahrer sitzt auf dem Dach.
Tuber im Fluss festgehangen|SWIFT AMB|Mehrere Personen hängen mit Reifen an einem umgestürzten Baum in der Strömung.
Cave Rescue|SAR*2 MTN*2 SARC AMB ALS|Ein Höhlenforscher steckt in einem engen Gang fest.
Lawine, Skifahrer verschüttet|MTN*2 SARK SARC AMB ALS|Eine Lawine hat zwei Tourengeher erfasst, einer sendet ein Signal.
Hunter Overdue bei Blizzard|SAR*2 MTN SARC|Ein Jäger ist im Schneesturm mit seinem Pickup steckengeblieben.
Helicopter Hoist Rescue am Canyon|SARH MTN|Eine Verletzte kann nur aus der Luft gerettet werden.
Vermisstes Kind im Maisfeld|SAR*2 SARK LAW|In einem Corn Maze ist ein Kleinkind verschwunden.
Evidence Search im Wald|SAR*2|Der Sheriff bittet um eine Suchkette nach einem weggeworfenen Rucksack.
Geo-Cacher im Moor festgesunken|SAR SWIFT|Ein Mann steckt bis zur Hüfte im Morast.
''',pat=(0,1),dur=55,diag='Unterkühlung',opt='RANG WARD AIR DRONE',pr=3)
A('sar','MASS SEARCH','Kleinflugzeug im Wald vermisst|SAR*5 SARK*2 MTN*2 SARC SARH AMB*2 ALS LAW*2|Ein Kleinflugzeug mit fünf Insassen ist vom Radar verschwunden, das letzte Signal kam aus einem Waldgebiet.',pat=(2,5),dur=130,diag='trauma',opt='RANG AIR EM ME GHELI',pr=5,big=1)

# ================= MEDICAL EXAMINER =================
L('me','ME CASE','''
Unattended Death, Senior in seiner Wohnung|ME MEV|Ein Hausarzt kann keinen natürlichen Tod bescheinigen, das ME Office übernimmt.
Death in Custody|ME MEV|Ein Insasse ist im County Jail gestorben, eine unabhängige Untersuchung ist Pflicht.
Scene Investigation nach House Fire|ME MEV|Nach einem Wohnhausbrand wurde eine verstorbene Person gefunden.
Skeletal Remains auf einer Baustelle|ME LAW|Beim Baggern wurden Knochen freigelegt, das Alter ist unklar.
Transport vom Hospital zum ME Office|MEV|Ein Verstorbener aus der Notaufnahme muss überführt werden.
Workplace Fatality|ME MEV LAW|Nach einem tödlichen Arbeitsunfall wird die Todesursache ermittelt.
Nursing Home Death, Untersuchung angeordnet|ME MEV|Angehörige äußern Zweifel an der Todesursache.
Identifizierung nach Verkehrsunfall|ME|Ein Verstorbener hatte keine Papiere bei sich.
''',dur=35,pr=2)
A('me','MASS FATALITY','Mass Fatality Unterstützung nach Unglück|DMORT*2 ME*2 MEV*2|Nach einem Unglück im Nachbarcounty wird Hilfe bei der Identifizierung gebraucht.',dur=90,opt='EM',pr=3)

# ================= ANIMAL CONTROL =================
L('ac','ANIMAL','''
Stray Dog auf dem Schulhof|AC|Ein herrenloser Hund läuft in der Pause zwischen den Kindern herum.
Aggressive Dog in einer Nachbarschaft|AC|Ein Pit Bull hat zwei Passanten in eine Einfahrt gedrängt.
Raccoon im Dachboden|AC|Eine Waschbärfamilie lärmt im Attic.
Snake in the House|AC|Unter der Waschmaschine liegt eine lange schwarze Schlange.
Hund im Auto bei Hitze|AC LAW|Ein Hund hechelt in einem geschlossenen Auto auf einem Parkplatz.
Animal Cruelty Complaint|AC*2 LAW|Nachbarn melden abgemagerte Hunde an kurzen Ketten.
Animal Hoarding, 60 Katzen|AC*3|In einem Haus leben Dutzende kranke Katzen.
Skunk im Fensterschacht|AC|Ein Stinktier kommt aus einem Kellerschacht nicht mehr heraus.
Bat in der Schule|AC|Eine Fledermaus fliegt durch ein Klassenzimmer, Verdacht auf Tollwut.
Coyote im Vorgarten|AC|Ein Kojote nähert sich tagsüber den Häusern.
Entenfamilie im Storm Drain|AC|Sechs Küken sind in einen Gully gefallen.
Loose Horse auf der Farm Road|ACR LAW|Ein Pferd ist ausgebrochen und läuft auf der Straße.
Kuh im Swimmingpool einer Ranch|ACR ENG|Eine Kuh ist durch die Poolabdeckung gebrochen.
Pferd im Schlamm auf einer Ranch|ACR ENG|Ein Pferd steckt bis zum Bauch im Schlamm fest.
Peacock auf dem Dach|AC|Ein Pfau schreit seit Stunden vom Dach eines Nachbarn.
Dog Bite Quarantine|AC|Nach einem Hundebiss muss das Tier zehn Tage beobachtet werden.
Hundekampf-Razzia|AC*3 LAW*3 SDET|Auf einem Grundstück werden Hundekämpfe veranstaltet.
''',dur=16,pr=1)

# ================= DOT & TOWING =================
L('dot','ROADWAY','''
Stalled Vehicle auf der Brücke|TOW|Ein liegengebliebenes Auto blockiert eine Spur auf der Brücke.
Illegally Parked Car abschleppen|TOW|Ein Auto blockiert eine Fire Lane.
Auto im Graben|TOW|Ein Fahrer ist von der Straße gerutscht, niemand ist verletzt.
Repossession mit Polizeibegleitung|TOW LAW|Ein Auto soll im Auftrag der Bank abgeholt werden, der Besitzer droht.
Flat Tire auf dem Freeway|SSP|Eine Frau steht mit einem Kind auf dem schmalen Seitenstreifen.
Out of Gas auf der Interstate|SSP|Ein Auto ist ohne Benzin auf der linken Spur liegengeblieben.
Mattress auf dem Freeway|SSP|Eine Matratze liegt auf der mittleren Spur.
Pothole beschädigt Reifen|ROAD|In einem Schlagloch sind innerhalb einer Stunde vier Reifen geplatzt.
Sinkhole in der Straße|ROAD*2 TCT WATER|Unter dem Asphalt ist ein Loch entstanden, ein Rad eines Autos hängt darin.
Baum auf der Straße|ROAD TCT|Ein Baum ist auf eine Hauptstraße gestürzt.
Guardrail Repair auf dem Highway|ROAD TCT|Nach einem Unfall fehlen 40 Fuß Leitplanke.
Traffic Signal umgefahren|TCT ROAD LAW|Ein Truck hat einen Ampelmast umgefahren.
Bridge Strike, Truck hängt unter der Brücke|HTOW TCT LAW ROAD|Ein Box Truck ist unter einer niedrigen Brücke steckengeblieben.
Tractor-Trailer liegt im Graben am Highway|HTOW*2 TCT|Ein beladener Sattelzug muss aufgerichtet werden.
Lane Closure für Nachtbaustelle|TCT*2|Zwei Spuren müssen für Asphaltarbeiten gesperrt werden.
Dead Deer auf dem Highway|ROAD|Ein toter Hirsch liegt auf dem Standstreifen.
Wasser auf der Fahrbahn|ROAD TCT|Ein verstopfter Ablauf hat eine Unterführung überflutet.
''',dur=18,pr=1)
L('dot','WINTER OPS','''
Schnee auf der Interstate|PLOW*2|Der Schnee liegt sechs Inch hoch, die rechte Spur ist nicht mehr zu sehen.
Glatteis auf der Brücke|PLOW|Eine Brücke ist überfroren, die ersten Autos rutschen.
Schnee: Hospital-Zufahrt räumen|PLOW|Ambulances kommen die Rampe zum Hospital nicht mehr hoch.
Blizzard: gestrandete Autos auf dem Highway|PLOW*3 TOW*2 LAW*2|Über 30 Fahrzeuge stecken im Schnee fest, die Menschen frieren.
Schnee: School Bus steckt fest|PLOW TOW|Ein Schulbus ist an einem Hügel steckengeblieben.
''',dur=30,pr=3)

# ================= UTILITIES =================
L('ut','UTILITY','''
Power Outage in einem Block|POWER|In einem Block ist der Strom ausgefallen, 80 Haushalte sind betroffen.
Downed Power Line|BUCKET ENG|Eine Stromleitung liegt Funken sprühend auf der Straße.
Transformer Explosion|BUCKET ENG|Ein Transformator am Mast ist mit einem lauten Knall ausgefallen.
Baum in der Stromleitung|BUCKET|Ein Ast liegt auf der Mittelspannungsleitung und raucht.
Eichhörnchen legt Substation lahm|POWER*2|Ein Kurzschluss in einer Umspannstation hat 3.000 Kunden vom Netz genommen.
Strommast umgefahren|BUCKET*2 LAW|Ein Mast ist abgebrochen und hängt nur noch in den Leitungen.
Gasgeruch auf der Straße|GAS|Mehrere Anwohner riechen Gas an einem Gullydeckel.
Gas Meter von Auto gerammt|GAS ENG|Ein Auto hat einen Gaszähler abgerissen.
Pilot Light Check nach Gasausfall|GAS*2|Nach einer Störung müssen in 40 Häusern die Zündflammen geprüft werden.
Water Main Break|WATER*2|Eine Hauptwasserleitung ist geplatzt, die Straße steht unter Wasser.
Frozen Pipe, Haus ohne Wasser|WATER|Die Zuleitung eines Hauses ist eingefroren.
Boil Water Notice, Druckverlust im Netz|WATER*2|Nach einem Druckabfall müssen Proben genommen werden.
Sewer Backup|WATER|Abwasser drückt in mehreren Kellern nach oben.
Cell Tower Outage|TEL|Ein Mobilfunkmast ist ausgefallen, Notrufe laufen über Umwege.
Fiber Cut durch Bauarbeiten|TEL*2|Ein Glasfaserkabel wurde durchtrennt, ein Hospital ist offline.
Manhole Fire|POWER ENG LAW|Aus einem Kabelschacht schlagen Flammen, der Deckel ist hochgeflogen.
Life Support Kunde ohne Strom|POWER GEN|Ein Patient mit Beatmungsgerät hat nur noch eine Stunde Akku.
Solar Panel Defekt auf dem Dach|POWER|Eine Solaranlage knistert und riecht verbrannt.
''',dur=26,pr=2)

# ================= EMERGENCY MANAGEMENT =================
L('em','EMERGENCY MGMT','''
Shelter nach Apartment Fire|SHEL|Zwölf Familien brauchen nach einem Brand für die Nacht ein Dach über dem Kopf.
Cooling Center bei Hitze öffnen|SHEL|Bei 108 °F brauchen Senioren einen klimatisierten Raum.
Warming Center bei Blizzard öffnen|SHEL*2|In mehreren Vierteln ist die Heizung ausgefallen.
Damage Assessment nach Sturm|DAM|Nach einem Gewitter mit Hagel müssen beschädigte Häuser erfasst werden.
Damage Assessment nach Tornado|DAM*2 EM|Ein EF1 hat eine Straße mit 25 Häusern getroffen.
Power Outage im Nursing Home|GEN AMB|Der Notstromdiesel springt nicht an, 90 Bewohner sind betroffen.
Water Distribution nach Rohrbruch|SHEL EM|Ein ganzer Stadtteil hat kein Trinkwasser.
Evacuation Support bei Wildfire|EM SHEL LAW*2|Ein Evakuierungsgebiet muss abgefahren und eine Notunterkunft geöffnet werden.
Dam Inspection nach Regen, Hochwasser droht|EM DAM|Am Fuß eines alten Erddamms tritt Wasser aus.
Siren Malfunction|EM|Eine Tornadosirene heult ohne Grund seit 20 Minuten.
Lighting Support bei Nachtsuche|GEN LAW|Für eine laufende Suche wird Licht gebraucht.
Emergency Alert vorbereiten|EM|Eine Wetterwarnung muss mit dem National Weather Service abgestimmt werden.
Animal Shelter nach Flood|SHEL AC|Evakuierte Familien haben ihre Tiere dabei.
Community Drill mit Schule|EM ENG LAW|Eine High School übt eine Evakuierung.
''',dur=40,pr=2)

# ================= NATIONAL GUARD =================
L('ng','GUARD MISSION','''
High-Water Rescue nach Flash Flood|GTR*2 AMB|Straßen stehen vier Fuß unter Wasser, Familien sitzen in den oberen Stockwerken.
Sandbagging am Fluss bei Hochwasser|GTR*3|Der Fluss steigt, 10.000 Sandsäcke müssen verlegt werden.
Guard transportiert Hilfsgüter|GTR*2|Eine abgeschnittene Gemeinde braucht Wasser und Lebensmittel.
Guard räumt Straße nach Tornado|GENG GTR|Umgestürzte Bäume und Trümmer blockieren die Zufahrten.
Guard sichert evakuiertes Gebiet nach Hurricane|GMP*2 GTR|In evakuierten Straßen wird geplündert.
Behelfsbrücke nach Hochwasser|GENG*2 GTR|Eine Brücke ist weggespült, eine Behelfsbrücke wird gebaut.
Black Hawk Medevac nach Flash Flood|GHELI|Eine Schwangere ist vom Wasser eingeschlossen.
Black Hawk mit Löschbehälter gegen Wildfire|GHELI WENG*2|Der Guard unterstützt die Löscharbeiten aus der Luft.
Unbekannte Substanz, Civil Support Team|CST HAZ LAW|In einem Lagerhaus wurden verdächtige Behälter mit Laborgerät gefunden.
Blizzard: Ambulances mit Guard Truck begleiten|GTR*2 AMB|Rettungswagen kommen im Tiefschnee nicht mehr allein durch.
Guard bewacht Krankenhaus nach Stromausfall|GMP GTR|Nach einem längeren Blackout wird ein Hospital abgesichert.
Traffic Control Points durch Military Police|GMP*2|Bei einer Evakuierung müssen Kreuzungen besetzt werden.
''',pat=(0,1),dur=60,diag='Unterkühlung',opt='EM',pr=3)
L('ng','DISASTER','''
Hurricane Landfall|GTR*6 GENG*2 GMP*2 GHELI*2 EM*2 MEOC SHEL*3 SWIFT*2 AMB*8 ALS*2 EMSUP ENG*4 LAW*6|Ein Hurricane der Kategorie 3 hat die Küste erreicht, ganze Straßenzüge stehen unter Wasser.
Tornado EF4 trifft Stadtteil|GTR*3 GENG*2 EM*2 MEOC DAM*2 SHEL*2 ENG*8 LAD*2 USAR*2 HRES BC*2 AMB*12 ALS*4 EMSUP*2 MCI AMBUS LAW*8 BUCKET*3 GAS*2|Ein Tornado hat eine Schneise von zwei Meilen durch die Stadt gezogen, Menschen liegen unter Trümmern.
Dammbruch, Hochwasser im Tal|GTR*5 GENG*2 GHELI*2 EM*2 SHEL*2 SWIFT*3 AMB*6 ALS*2 EMSUP LAW*6|Ein Staudamm ist gebrochen, eine Flutwelle läuft durch das Tal.
''',pat=(6,14),dur=170,diag='trauma',opt='CGH SARH MEDEVAC POWER WATER ROAD DMORT HARB RBS',pr=5,big=1)

# ================= WETTER =================
L('fw','WEATHER','''
Tornado: Haus eingestürzt|ENG*3 RES USAR BC AMB*2 ALS|Ein Tornado hat das Obergeschoss abgerissen, die Familie sitzt im Keller fest.
Tornado: Trümmer auf Trailer Park|ENG*3 RES BC AMB*3 ALS LAW*2|Mehrere Mobile Homes sind umgeworfen worden.
Hurricane: Dach abgedeckt|ENG LAD|Das Dach eines Apartmenthauses ist teilweise abgeflogen.
Hurricane: Bewohner im Flood eingeschlossen|ENG*2 SWIFT AMB|Das Wasser steht im Erdgeschoss, ältere Bewohner kommen nicht heraus.
Flash Flood: Auto in Unterführung|ENG RES AMB|Ein Auto ist in einer überfluteten Unterführung steckengeblieben, das Wasser steigt.
Blitzeinschlag in ein Haus|ENG*2 LAD BC|Ein Blitz hat in den Dachfirst eingeschlagen, es riecht verbrannt.
Schnee: Carport eingestürzt|ENG RES|Unter der Schneelast ist ein Carport zusammengebrochen.
Eis eingebrochen, Person im See|ENG*2 DIVE AMB ALS|Ein Eisangler ist auf dem See eingebrochen und hält sich an der Kante fest.
''',pat=(0,3),dur=32,diag='trauma',opt='POWER GAS',pr=4)
L('rd','HEAT EMERGENCY','''
Hitze: Person kollabiert im Park|AMB|Ein Jogger ist in der Mittagshitze zusammengebrochen.
Hitze: Football-Spieler überhitzt|AMB ALS|Beim Two-a-Days-Training ist ein Spieler verwirrt und taumelt.
Hitze: Seniorin ohne Air Conditioning|AMB|In der Wohnung sind 98 °F, die Bewohnerin ist kaum ansprechbar.
''',pat=(1,1),dur=16,diag='Hitzschlag',pr=3)
L('rd','WATER EMERGENCY','''
Badeunfall am Strand|AMB ALS|Lifeguards haben einen Schwimmer aus dem Wasser gezogen und beatmen ihn.
Rip Current, zwei Schwimmer erschöpft|AMB*2 ALS|Zwei Personen wurden von einer Rip Current hinausgezogen und gerettet.
Hai-Angriff am Strand|AMB ALS LAW|Ein Surfer hat eine tiefe Bisswunde am Bein.
''',pat=(1,2),dur=20,diag='water',opt='CGT RBS',pr=5,wt=.6)

# ================= FEIERTAGE UND VERANSTALTUNGEN =================
def EV(ev,rows):
    for org,kw,line,k in rows: A(org,kw,line,ev=ev,**k)
M=lambda **k:k
EV('newyear',[('pol','PRIORITY 1','New Year: Celebratory Gunfire|PD*3|Um Mitternacht schießen Feiernde mit Pistolen in die Luft.',M(pris=(0,2),dur=16,pr=3)),('fw','OUTSIDE FIRE','New Year: Feuerwerk setzt Balkon in Brand|ENG*2 LAD|Eine Rakete ist auf einem Balkon gelandet, Gartenmöbel brennen.',M(dur=18,pr=3,diag='fire')),('rd','EMS CHARLIE','New Year: Feuerwerk explodiert in der Hand|AMB ALS|Ein Böller ist zu früh explodiert, zwei Finger sind schwer verletzt.',M(pat=(1,1),dur=16,diag='Amputationsverletzung',pr=4)),('pol','TRAFFIC','New Year: DUI Saturation Patrol|PD*2 TRAF|Viele Fahrer kommen von Partys, an mehreren Stellen wird kontrolliert.',M(pris=(0,3),dur=30,pr=2)),('pol','CROWD CONTROL','New Year: Ball Drop Crowd|PD*6 PSGT|Zehntausende stehen Downtown dicht gedrängt vor der Bühne.',M(dur=60,pr=2,opt='MOUNT DRONE AIR'))])
EV('superbowl',[('fw','STRUCTURE FIRE','Super Bowl Party: Fritteuse brennt|ENG*2 LAD BC|Bei einer Watch Party ist Öl für Chicken Wings in Brand geraten.',M(dur=22,diag='fire',pr=4)),('pol','PRIORITY 2','Super Bowl Party: Streit unter Fans|PD*2|Nach einer Wette fliegen Gläser durchs Wohnzimmer.',M(pris=(0,2),dur=16,pr=2)),('rd','EMS CHARLIE','Super Bowl Party: Gast verschluckt sich|AMB ALS|Ein Gast bekommt keine Luft mehr, die Familie versucht den Heimlich-Griff.',M(pat=(1,1),dur=14,diag='Atemnot',pr=4)),('hp','TRAFFIC','Super Bowl Sunday: DUI Enforcement|HP*2|Nach dem Abpfiff sind viele angetrunkene Fahrer auf dem Highway unterwegs.',M(pris=(0,2),dur=26,pr=2))])
EV('stpatrick',[('pol','CROWD CONTROL','St. Patrick’s Day: Parade gerät ins Stocken|PD*4|Betrunkene Besucher klettern auf Festwagen.',M(pris=(0,3),dur=30,pr=2,opt='MOUNT')),('rd','EMS ALPHA','St. Patrick’s Day: Alkoholvergiftung|AMB|Ein Student liegt in grünem Kostüm bewusstlos auf dem Gehweg.',M(pat=(1,1),dur=12,diag='Alkoholvergiftung',pr=2)),('pol','PRIORITY 2','St. Patrick’s Day: Bar Fight|PD*3 AMB|Vor einem Irish Pub prügeln sich zwei Gruppen.',M(pat=(0,2),pris=(1,3),dur=20,diag='minor',pr=3))])
EV('mardigras',[('pol','CROWD CONTROL','Mardi Gras: Gedränge an der Paradestrecke|PD*6 MOUNT|Die Menge drückt gegen die Absperrgitter vor den Floats.',M(pris=(0,3),dur=45,pr=3)),('rd','EMS BRAVO','Mardi Gras: Sturz vom Balkon|AMB ALS|Ein Tourist ist beim Fangen von Beads vom Balkon gefallen.',M(pat=(1,1),dur=18,diag='trauma',pr=4)),('pol','PRIORITY 2','Mardi Gras: Pickpocket Crew|PD*2|Eine Gruppe Taschendiebe arbeitet sich durch die Menge.',M(pris=(1,3),dur=18,pr=2))])
EV('springbreak',[('pol','PRIORITY 2','Spring Break: Strandparty eskaliert|PD*5|Tausende feiern am Strand, es kommt zu Schlägereien.',M(pris=(1,4),dur=35,pr=3,opt='MOUNT')),('rd','EMS DELTA','Spring Break: Überdosis im Hotel|AMB ALS|Eine Studentin ist nach einer Pille nicht mehr erweckbar.',M(pat=(1,1),dur=16,diag='Opioid-Überdosis',pr=5)),('rd','EMS BRAVO','Spring Break: Sprung in den flachen Pool|AMB ALS|Ein junger Mann ist kopfüber in flaches Wasser gesprungen.',M(pat=(1,1),dur=18,diag='Wirbelsäulenverletzung',pr=4))])
EV('memorial',[('rd','EMS BRAVO','Memorial Day: Grillunfall|AMB|Eine Stichflamme hat Gesicht und Hände eines Mannes verbrannt.',M(pat=(1,1),dur=14,diag='Verbrennungen 2. Grades',pr=3)),('hp','CRASH','Memorial Day: Stau und Unfall auf der Interstate|HP*2 ENG AMB|Im Reiseverkehr sind fünf Autos aufeinander aufgefahren.',M(pat=(0,3),dur=26,diag='trauma',pr=3,opt='TOW TCT')),('so','MARINE PATROL','Memorial Day: Bootsunfall auf dem See|SBOAT AMB ALS|Ein Pontonboot hat einen Schwimmer erfasst.',M(pat=(1,1),dur=24,diag='trauma',pr=5))])
EV('july4',[('fw','BRUSH FIRE','July 4th: Feuerwerk entzündet trockenes Feld|BRUSH ENG|Eine Rakete ist in einem trockenen Feld gelandet.',M(dur=20,diag='fire',pr=3)),('fw','STRUCTURE FIRE','July 4th: Feuerwerk im Müll setzt Garage in Brand|ENG*3 LAD BC|Heiße Feuerwerksreste haben in einer Mülltonne geglüht.',M(dur=28,diag='fire',pr=4)),('rd','EMS CHARLIE','July 4th: Handverletzung durch Mortar Shell|AMB ALS|Ein Mann hat eine Mortar Shell in der Hand gezündet.',M(pat=(1,1),dur=16,diag='Amputationsverletzung',pr=4)),('pol','PRIORITY 3','July 4th: Illegal Fireworks|PD|Anwohner melden seit Stunden lautes illegales Feuerwerk.',M(pris=(0,1),dur=12,pr=1)),('pol','CROWD CONTROL','July 4th: Fireworks Show überfüllt|PD*5|Der Park ist voll, Menschen stehen auf den Gleisen.',M(dur=45,pr=2,opt='AIR DRONE')),('fw','OUTSIDE FIRE','July 4th: Dumpster Fire durch Feuerwerk|ENG|Sparklers und Papier haben einen Container entzündet.',M(dur=12,diag='fire',pr=2)),('ac','ANIMAL','July 4th: Hund läuft vor Feuerwerk weg|AC|Ein verängstigter Hund rennt über eine Hauptstraße.',M(dur=14,pr=1))])
EV('labor',[('hp','TRAFFIC','Labor Day: DUI Checkpoint|HP*2|Am langen Wochenende wird der Verkehr kontrolliert.',M(pris=(0,2),dur=28,pr=2)),('rd','WATER EMERGENCY','Labor Day: Schwimmer im See erschöpft|AMB ALS|Ein Schwimmer wurde weit draußen von Freunden herausgezogen.',M(pat=(1,1),dur=16,diag='water',pr=4)),('fw','OUTSIDE FIRE','Labor Day: BBQ Fire auf der Terrasse|ENG|Ein Smoker ist umgekippt, die Holzterrasse brennt.',M(dur=14,diag='fire',pr=2))])
EV('halloween',[('pol','PRIORITY 3','Halloween: Häuser mit Eiern beworfen|PD|Kostümierte Jugendliche bewerfen Häuser mit Eiern und Toilettenpapier.',M(pris=(0,1),dur=10,pr=1)),('fw','OUTSIDE FIRE','Halloween: Jack-o’-Lantern setzt Deko in Brand|ENG|Eine Kürbislaterne hat Strohballen auf der Veranda entzündet.',M(dur=14,diag='fire',pr=2)),('rd','EMS BRAVO','Halloween: Kind angefahren|AMB ALS LAW|Ein Kind im dunklen Kostüm ist zwischen parkenden Autos hervorgelaufen.',M(pat=(1,1),dur=18,diag='trauma',pr=5)),('pol','PRIORITY 2','Halloween: Kostümparty außer Kontrolle|PD*3|Eine Hausparty mit 300 Gästen blockiert die ganze Straße.',M(pris=(0,3),dur=22,pr=2)),('pol','PRIORITY 2','Halloween: Einbruch in ein Haunted House|PD*2|Nach Schließung sind Unbekannte in die Attraktion eingestiegen.',M(pris=(0,2),dur=16,pr=2))])
EV('thanksgiving',[('fw','STRUCTURE FIRE','Thanksgiving: Turkey Fryer Explosion|ENG*3 LAD BC AMB|Ein gefrorener Truthahn wurde in heißes Öl gegeben, die Garage brennt.',M(pat=(0,2),dur=28,diag='fire',pr=4)),('fw','STRUCTURE FIRE','Thanksgiving: Oven Fire|ENG*2 LAD BC|Der Truthahn im Ofen brennt, die Küche ist verraucht.',M(dur=18,diag='fire',pr=3)),('pol','PRIORITY 2','Thanksgiving: Familienstreit am Tisch|PD*2|Ein Streit ist eskaliert, ein Tranchiermesser wurde gezogen.',M(pris=(0,1),dur=18,pr=3)),('rd','EMS CHARLIE','Thanksgiving: Brustschmerzen nach dem Dinner|AMB ALS|Nach dem Essen klagt ein Großvater über Druck auf der Brust.',M(pat=(1,1),dur=15,diag='Brustschmerzen',pr=3)),('hp','CRASH','Thanksgiving: Unfall im Reiseverkehr, Interstate|HP*2 ENG AMB|Auf der Interstate sind drei Autos im Stop-and-go kollidiert.',M(pat=(0,2),dur=24,diag='trauma',pr=3,opt='TOW'))])
EV('blackfriday',[('pol','PRIORITY 2','Black Friday: Schlägerei um einen Fernseher|PD*3|Zwei Kunden prügeln sich um das letzte Angebot.',M(pris=(0,2),dur=16,pr=2)),('pol','CROWD CONTROL','Black Friday: Gedränge am Eingang der Mall|PD*4 AMB|Hunderte drücken gegen die Glastüren.',M(pat=(0,2),dur=25,diag='minor',pr=3)),('pol','PRIORITY 3','Black Friday: Shoplifting Gruppe|PD*2|Drei Personen verlassen den Store mit vollen Taschen.',M(pris=(1,3),dur=14,pr=2)),('pol','TRAFFIC','Black Friday: Parkplatzchaos an der Mall|PD TRAF|Der Rückstau reicht bis auf den Highway.',M(dur=22,pr=1))])
EV('christmas',[('fw','STRUCTURE FIRE','Christmas Tree Fire|ENG*3 LAD BC AMB|Ein trockener Weihnachtsbaum steht im Wohnzimmer in Flammen.',M(pat=(0,2),dur=28,diag='fire',pr=4)),('pol','PRIORITY 3','Christmas: Pakete gestohlen|PD|In einer Straße fehlen zwölf Pakete, eine Kamera hat den Täter gefilmt.',M(pris=(0,1),dur=12,pr=1)),('rd','EMS BRAVO','Christmas: Sturz beim Anbringen der Lichter|AMB ALS|Ein Mann ist beim Aufhängen der Lichterkette vom Dach gefallen.',M(pat=(1,1),dur=16,diag='trauma',pr=4)),('pol','PRIORITY 2','Christmas: Family Disturbance|PD*2|Nachbarn hören Schreie und klirrendes Geschirr.',M(pris=(0,1),dur=16,pr=2)),('fw','STRUCTURE FIRE','Christmas: Kerze setzt Vorhang in Brand|ENG*2 LAD BC|Eine Kerze am Fenster hat die Vorhänge entzündet.',M(dur=20,diag='fire',pr=4))])
EV('fair',[('rd','EMS BRAVO','County Fair: Sturz aus einem Fahrgeschäft|AMB ALS|Eine Jugendliche ist beim Aussteigen aus einem Ride gestürzt.',M(pat=(1,1),dur=16,diag='trauma',pr=4)),('fw','TECHNICAL RESCUE','County Fair: Ferris Wheel steht still|ENG LAD*2|Das Riesenrad ist stehen geblieben, 24 Menschen sitzen fest.',M(dur=35,pr=3,opt='LAW')),('pol','PRIORITY 2','County Fair: Schlägerei im Beer Garden|PD*2|Zwei Gruppen geraten im Beer Garden aneinander.',M(pris=(0,3),dur=16,pr=2)),('ac','ANIMAL','County Fair: Bulle ausgebrochen|ACR|Ein Bulle ist aus dem Gehege gelaufen und trabt über den Parkplatz.',M(dur=24,pr=3,opt='LAW'))])
EV('marathon',[('rd','EMS DELTA','Marathon: Läufer kollabiert am Ziel|AMB ALS|Ein Läufer ist kurz vor der Finish Line zusammengebrochen.',M(pat=(1,1),dur=14,diag='Bewusstlosigkeit',pr=4)),('rd','EMS ALPHA','Marathon: Dehydrierung bei Meile 20|AMB|Eine Läuferin ist schwindlig und kann nicht mehr stehen.',M(pat=(1,1),dur=10,diag='Dehydrierung',pr=2)),('pol','TRAFFIC','Marathon: Auto auf der Laufstrecke|PD TRAF|Ein Fahrer hat die Absperrung umfahren.',M(pris=(0,1),dur=12,pr=3))])
EV('motorcade',[('fed','VIP PROTECTION','Inauguration: Motorcade sichern|USSS*3 PD*5 MOTOR*2|Der Konvoi fährt über die Pennsylvania Avenue.',M(dur=60,pr=3)),('pol','CROWD CONTROL','Inauguration: Protestgruppen trennen|PD*6 MFF|Zwei Demonstrationen treffen an einer Kreuzung aufeinander.',M(pris=(0,3),dur=50,pr=3))])
EV('football',[('pol','PRIORITY 2','Football: Tailgating Fight am Stadion|PD*3 AMB|Fans beider Teams gehen auf dem Parkplatz aufeinander los.',M(pat=(0,2),pris=(0,3),dur=18,diag='minor',pr=2)),('fw','VEHICLE FIRE','Football: Grill setzt Pickup am Stadion in Brand|ENG|Beim Tailgating ist ein Grill auf der Ladefläche umgekippt.',M(dur=14,diag='fire',pr=3)),('rd','EMS CHARLIE','Football: Fan mit Brustschmerzen im Stadion|AMB ALS|Ein Fan auf der Tribüne ist blass und schwitzt.',M(pat=(1,1),dur=15,diag='Brustschmerzen',pr=3)),('pol','TRAFFIC','Football: Abreiseverkehr am Stadion|PD TRAF|60.000 Besucher verlassen gleichzeitig das Stadion.',M(dur=35,pr=1,opt='MOTOR'))])
EV('christmas',[('hp','CRASH','Christmas: Unfall im Reiseverkehr, Interstate|HP*2 ENG AMB|Zwei vollgepackte SUVs sind im Feiertagsverkehr kollidiert.',M(pat=(0,3),dur=24,diag='trauma',pr=3,opt='TOW')),('fw','STRUCTURE FIRE','Christmas: Lichterkette löst Verandabrand aus|ENG*2 LAD BC|Eine überlastete Verlängerung hat die Holzveranda entzündet.',M(dur=18,diag='fire',pr=3,opt='POWER')),('rd','EMS CHARLIE','Christmas: Brustschmerzen beim Schneeschaufeln|AMB ALS|Ein Mann ist in der Einfahrt mit der Schaufel in der Hand zusammengesackt.',M(pat=(1,1),dur=15,diag='Brustschmerzen',pr=4)),('rd','EMS BRAVO','Christmas: Kind stürzt mit neuem Fahrrad|AMB|Das Geschenk wurde sofort ausprobiert, der Arm sieht gebrochen aus.',M(pat=(1,1),dur=12,diag='trauma',pr=2)),('pol','PRIORITY 2','Christmas: Einbruch während des Gottesdienstes|PD*2|Die Familie kommt aus der Kirche zurück, die Hintertür steht offen.',M(pris=(0,1),dur=18,pr=2)),('so','PRIORITY 3','Christmas: Aufblasbarer Santa gestohlen|SO|Aus einem Vorgarten fehlt die komplette Weihnachtsdekoration.',M(pris=(0,1),dur=12,pr=1)),('ac','ANIMAL','Christmas: Hund hat Schokolade gefressen und läuft weg|AC|Ein Labrador ist mit einer Pralinenschachtel durch die offene Haustür entwischt.',M(dur=14,pr=1))])
EV('newyear',[('fw','OUTSIDE FIRE','New Year: Dumpster Fire nach Feuerwerk|ENG|Feuerwerksreste haben einen Container hinter einer Bar entzündet.',M(dur=12,diag='fire',pr=2)),('rd','EMS ALPHA','New Year: Gast mit Alkoholvergiftung|AMB|Eine Frau liegt vor einem Club und reagiert kaum.',M(pat=(1,1),dur=12,diag='Alkoholvergiftung',pr=2)),('hp','CRASH','New Year: DUI Crash auf dem Highway|HP*2 ENG AMB|Ein Wagen ist kurz nach Mitternacht in die Leitplanke gefahren.',M(pat=(1,2),pris=(0,1),dur=24,diag='trauma',pr=4,opt='TOW')),('pol','PRIORITY 2','New Year: Bar Fight nach Mitternacht|PD*3 AMB|Beim Rausgehen geraten zwei Gruppen aneinander.',M(pat=(0,2),pris=(0,3),dur=18,diag='minor',pr=2)),('rd','EMS BRAVO','New Year: Von einer Kugel aus der Luft getroffen|AMB ALS LAW|Eine herabfallende Kugel hat einen Mann an der Schulter verletzt.',M(pat=(1,1),dur=16,diag='trauma',pr=5))])

assert len({m['id'] for m in OUT})==len(OUT)
used=set(k for m in OUT for k in list(m['need'])+list(m.get('opt',{})))
print('Einsätze',len(OUT),'ohne Rolle:',sorted(set(ROLE)-used))
veh=set(t for k in used for t in ROLE[k][1]); print('Fahrzeuge ohne Einsatz:',sorted(set(V)-veh))
from collections import Counter; print(Counter(m['org'] for m in OUT)); print('Level',Counter(m['lvl'] for m in OUT))
json.dump(OUT,open(R+'/data/missions.json','w'),ensure_ascii=False,separators=(',',':'))
