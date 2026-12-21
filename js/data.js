/* Leitstelle – Spieldaten (Norvex Studios)
   Fahrzeug: [Kurz, Name, Org, Gruppe, Besatzung min, max, Preis, ab Level, Voraussetzung, Pflicht-Lehrgang, Funkkenner, km/h]
   Voraussetzung: '' | 'ext:<Erweiterung>' | 'st:<Wachentyp>' | 'veh:<Fahrzeug an der Wache>' */
const VEHICLES = [
 // Feuerwehr – Führung
 ['KdoW','Kommandowagen','fw','Führung',1,2,8000,1,'','Gruppenführer',10,60],
 ['ELW 1','Einsatzleitwagen 1','fw','Führung',2,3,25000,2,'','Zugführer',11,55],
 ['ELW 2','Einsatzleitwagen 2','fw','Führung',4,6,90000,8,'ext:Führungsstelle','ELW 2',12,50],
 ['MTW','Mannschaftstransportwagen','fw','Führung',1,9,12000,1,'','',19,55],
 // Feuerwehr – Löschfahrzeuge
 ['TSF','Tragkraftspritzenfahrzeug','fw','Löschen',3,6,30000,1,'','Maschinist',47,50],
 ['TSF-W','Tragkraftspritzenfahrzeug-Wasser','fw','Löschen',3,6,35000,1,'','Maschinist',47,50],
 ['KLF','Kleinlöschfahrzeug','fw','Löschen',3,6,32000,1,'','Maschinist',41,55],
 ['MLF','Mittleres Löschfahrzeug','fw','Löschen',3,6,45000,1,'','Maschinist',43,50],
 ['StLF 10','Staffellöschfahrzeug 10','fw','Löschen',3,6,52000,2,'','Maschinist',43,50],
 ['LF 10','Löschgruppenfahrzeug 10','fw','Löschen',6,9,55000,1,'','Maschinist',42,50],
 ['LF 20','Löschgruppenfahrzeug 20','fw','Löschen',6,9,70000,2,'','Maschinist',44,50],
 ['LF 20 KatS','Löschgruppenfahrzeug Katastrophenschutz','fw','Löschen',6,9,75000,6,'','Maschinist',48,48],
 ['HLF 10','Hilfeleistungslöschgruppenfahrzeug 10','fw','Löschen',6,9,80000,3,'','Maschinist',45,50],
 ['HLF 20','Hilfeleistungslöschgruppenfahrzeug 20','fw','Löschen',6,9,95000,3,'','Maschinist',46,50],
 ['TLF 2000','Tanklöschfahrzeug 2000','fw','Löschen',2,3,52000,2,'','Maschinist',21,52],
 ['TLF 3000','Tanklöschfahrzeug 3000','fw','Löschen',2,3,60000,2,'','Maschinist',24,50],
 ['TLF 4000','Tanklöschfahrzeug 4000','fw','Löschen',2,3,70000,4,'','Maschinist',23,48],
 ['LUF 60','Löschunterstützungsfahrzeug','fw','Löschen',2,3,180000,13,'ext:Großbrandbekämpfung','Maschinist',29,25],
 // Hubrettung
 ['DLK 23/12','Drehleiter mit Korb 23/12','fw','Hubrettung',2,3,110000,3,'','Maschinist',33,48],
 ['TMB','Teleskopmastbühne','fw','Hubrettung',2,3,120000,9,'','Maschinist',35,45],
 // Technik
 ['VRW','Vorausrüstwagen','fw','Technik',2,3,65000,3,'','',51,60],
 ['RW','Rüstwagen','fw','Technik',2,3,85000,4,'','Maschinist',52,48],
 ['FwK','Feuerwehrkran','fw','Technik',2,3,240000,14,'ext:Kran','Maschinist',58,40],
 // Logistik
 ['GW-L1','Gerätewagen Logistik 1','fw','Logistik',2,3,38000,2,'','',55,52],
 ['GW-L2','Gerätewagen Logistik 2','fw','Logistik',2,3,45000,3,'','',56,50],
 ['SW 2000','Schlauchwagen 2000','fw','Logistik',2,3,40000,5,'','',62,50],
 ['WLF','Wechselladerfahrzeug','fw','Logistik',1,3,50000,6,'ext:Wechsellader','',66,48],
 ['AB-Atemschutz','Abrollbehälter Atemschutz','fw','Abrollbehälter',0,0,20000,6,'veh:WLF','',0,48],
 ['AB-Schlauch','Abrollbehälter Schlauch','fw','Abrollbehälter',0,0,18000,6,'veh:WLF','',0,48],
 ['AB-Rüst','Abrollbehälter Rüstmaterial','fw','Abrollbehälter',0,0,22000,7,'veh:WLF','',0,48],
 ['AB-Gefahrgut','Abrollbehälter Gefahrgut','fw','Abrollbehälter',0,0,30000,10,'veh:WLF','',0,48],
 ['AB-MANV','Abrollbehälter MANV','fw','Abrollbehälter',0,0,35000,11,'veh:WLF','',0,48],
 ['AB-Wasserförderung','Abrollbehälter Wasserförderung','fw','Abrollbehälter',0,0,28000,9,'veh:WLF','',0,48],
 ['AB-Einsatzleitung','Abrollbehälter Einsatzleitung','fw','Abrollbehälter',0,0,40000,12,'veh:WLF','',0,48],
 // Sonder
 ['GW-A','Gerätewagen Atemschutz','fw','Sonder',2,3,55000,5,'','Atemschutz',59,50],
 ['GW-G','Gerätewagen Gefahrgut','fw','Sonder',3,6,95000,10,'ext:Gefahrgutzug','GW-Gefahrgut',64,45],
 ['GW-Mess','Gerätewagen Messtechnik','fw','Sonder',2,3,80000,10,'ext:Gefahrgutzug','ABC-Erkundung',65,50],
 ['Dekon-P','Dekontaminationsfahrzeug Personen','fw','Sonder',4,6,100000,12,'ext:Gefahrgutzug','Dekon-P',67,45],
 ['GW-Öl','Gerätewagen Öl','fw','Sonder',2,3,40000,3,'','',63,50],
 ['GW-Höhenrettung','Gerätewagen Höhenrettung','fw','Sonder',6,9,90000,7,'ext:Höhenrettung','Höhenrettung',59,50],
 ['GW-Wasserrettung','Gerätewagen Wasserrettung','fw','Wasser',4,6,60000,6,'ext:Wasserrettung','Wasserrettung',69,52],
 ['MZB','Mehrzweckboot','fw','Wasser',0,0,30000,6,'veh:GW-Wasserrettung','',0,52],
 ['FLF','Flugfeldlöschfahrzeug','fw','Flughafen',2,3,500000,20,'st:flfw','Maschinist',27,65],
 // Rettungsdienst
 ['KTW','Krankentransportwagen','rd','Transport',2,2,30000,1,'','Rettungssanitäter',85,60],
 ['KTW Typ B','Krankentransportwagen Typ B','rd','Transport',2,2,38000,2,'','Rettungssanitäter',85,62],
 ['RTW','Rettungswagen','rd','Notfall',2,2,60000,1,'','Notfallsanitäter',83,62],
 ['S-RTW','Schwerlast-Rettungswagen','rd','Notfall',2,3,160000,10,'ext:Schwerlast','Notfallsanitäter',87,52],
 ['NEF','Notarzteinsatzfahrzeug','rd','Notarzt',1,2,45000,2,'ext:Notarztstandort','Notarzt',82,70],
 ['NAW','Notarztwagen','rd','Notarzt',3,3,75000,5,'ext:Notarztstandort','Notarzt',81,60],
 ['Baby-NAW','Neugeborenen-Notarztwagen','rd','Notarzt',3,3,150000,12,'ext:Intensivtransport','Notarzt',88,60],
 ['ITW','Intensivtransportwagen','rd','Sonder',3,3,140000,11,'ext:Intensivtransport','Notarzt',86,58],
 ['RTH','Rettungstransporthubschrauber','rd','Luftrettung',3,3,1800000,15,'st:lrs','Pilot (Hubschrauber)',0,220],
 ['ITH','Intensivtransporthubschrauber','rd','Luftrettung',3,4,2200000,18,'st:lrs','Pilot (Hubschrauber)',0,230],
 ['KdoW-LNA','Kommandowagen Leitender Notarzt','rd','Führung',1,1,20000,6,'ext:Notarztstandort','LNA',80,70],
 ['KdoW-OrgL','Kommandowagen Organisatorischer Leiter','rd','Führung',1,1,20000,6,'','OrgL',80,70],
 ['ELW 1 (SEG)','Einsatzleitwagen Schnelleinsatzgruppe','rd','SEG',2,3,35000,7,'ext:SEG','',11,55],
 ['GW-San','Gerätewagen Sanität','rd','SEG',3,6,50000,7,'ext:SEG','Rettungssanitäter',93,52],
 ['MTF-SEG','Mannschaftstransportfahrzeug SEG','rd','SEG',1,9,18000,7,'ext:SEG','',19,55],
 // Polizei – Streife
 ['FuStW','Funkstreifenwagen','pol','Streife',2,2,35000,1,'','',21,70],
 ['ZivKfz','Zivilfahrzeug','pol','Streife',2,2,30000,2,'','',41,72],
 ['Krad','Polizeimotorrad','pol','Streife',1,1,18000,3,'','',31,80],
 ['DHuFüKw','Diensthundeführerkraftwagen','pol','Streife',1,1,40000,4,'ext:Diensthundestaffel','Diensthundeführer',61,68],
 ['VU-Dienst','Verkehrsunfallaufnahme','pol','Verkehr',2,2,38000,4,'ext:Verkehrsdienst','',51,68],
 ['KDD','Kriminaldauerdienst','pol','Kriminalpolizei',2,2,32000,5,'ext:Kriminalpolizei','Kriminalpolizei',71,70],
 ['KTU','Kriminaltechnik','pol','Kriminalpolizei',2,3,70000,8,'ext:Kriminalpolizei','Kriminalpolizei',72,60],
 ['Pferdetransporter','Reiterstaffel','pol','Streife',2,4,90000,9,'ext:Reiterstaffel','Reiterstaffel',91,45],
 // Bereitschaftspolizei
 ['leBefKw','Leichter Befehlskraftwagen','pol','Bereitschaftspolizei',3,3,60000,8,'st:bepo','',11,62],
 ['GruKw','Gruppenkraftwagen','pol','Bereitschaftspolizei',6,9,65000,8,'st:bepo','',12,60],
 ['FüKw','Führungskraftwagen','pol','Bereitschaftspolizei',3,3,70000,9,'st:bepo','Zugführer Polizei',10,62],
 ['GefKw','Gefangenenkraftwagen','pol','Bereitschaftspolizei',2,2,55000,9,'st:bepo','',15,58],
 ['LauKw','Lautsprecherkraftwagen','pol','Bereitschaftspolizei',2,2,58000,10,'ext:Lautsprechertrupp','',16,58],
 ['WaWe 10','Wasserwerfer 10','pol','Bereitschaftspolizei',5,5,900000,16,'ext:Technische Einsatzeinheit','Wasserwerfer',17,45],
 ['SW 4','Sonderwagen 4 (geschützt)','pol','Bereitschaftspolizei',2,8,600000,16,'ext:Technische Einsatzeinheit','',18,50],
 ['BFE-GruKw','Gruppenkraftwagen BFE','pol','Bereitschaftspolizei',6,9,70000,10,'ext:BFE','BFE',13,62],
 // Spezialeinheiten
 ['SEK-ZF','SEK-Zugriffsfahrzeug','pol','SEK',4,9,150000,12,'ext:SEK','SEK',20,70],
 ['SEK-MTF','SEK-Mannschaftstransporter','pol','SEK',4,9,120000,12,'ext:SEK','SEK',21,65],
 ['MEK-ZivKfz','MEK-Zivilfahrzeug','pol','MEK',2,4,90000,12,'ext:MEK','MEK',30,75],
 ['EntschKw','Entschärferkraftwagen','pol','SEK',2,3,280000,14,'ext:Entschärfer','Entschärfer',40,55],
 ['Polizeihubschrauber','Polizeihubschrauber','pol','Luft',2,3,2500000,18,'st:phs','Pilot (Hubschrauber)',0,230],
 ['WSP-Boot','Streckenboot Wasserschutzpolizei','pol','Wasserschutz',2,3,350000,10,'st:wsp','Bootsführer',0,40]
];

/* Wachentypen: key, Org, Name, Preis, max Stufe, Stellplätze je Stufe, Personal je Stufe, Erweiterungen, Vorbedingung, erlaubte Gruppen, Ehrenamt-Verzögerung (s) */
const STATION_TYPES = {
 ff:{org:'fw',name:'Freiwillige Feuerwehr',price:100000,max:5,slots:1,staff:9,delay:75,ext:[['Führungsstelle',120000],['Höhenrettung',150000],['Wasserrettung',120000],['Wechsellader',90000],['Gefahrgutzug',200000],['Großbrandbekämpfung',300000],['Kran',250000]],desc:'Günstig, aber die Ehrenamtlichen brauchen Zeit bis zum Ausrücken'},
 bf:{org:'fw',name:'Berufsfeuerwehr',price:350000,max:8,slots:2,staff:12,delay:0,ext:[['Führungsstelle',120000],['Höhenrettung',150000],['Wasserrettung',120000],['Wechsellader',90000],['Gefahrgutzug',200000],['Großbrandbekämpfung',300000],['Kran',250000]],desc:'Rund um die Uhr besetzt, rückt sofort aus'},
 flfw:{org:'fw',name:'Flughafenfeuerwehr',price:1200000,max:4,slots:2,staff:12,delay:0,ext:[],desc:'Für Flugfeldlöschfahrzeuge',lvl:20},
 rw:{org:'rd',name:'Rettungswache',price:150000,max:6,slots:1,staff:6,delay:0,ext:[['Notarztstandort',100000],['SEG',120000],['Intensivtransport',200000],['Schwerlast',150000]],desc:'RTW, KTW und mit Notarztstandort auch NEF'},
 lrs:{org:'rd',name:'Luftrettungsstation',price:2000000,max:2,slots:1,staff:6,delay:0,ext:[],desc:'RTH und ITH',lvl:15},
 pw:{org:'pol',name:'Polizeiwache',price:180000,max:6,slots:2,staff:8,delay:0,ext:[['Diensthundestaffel',90000],['Verkehrsdienst',80000],['Kriminalpolizei',150000],['Zellentrakt',120000],['Reiterstaffel',180000]],desc:'Streifenwagen, Zivilfahrzeuge, Diensthunde'},
 bepo:{org:'pol',name:'Bereitschaftspolizei',price:800000,max:5,slots:3,staff:20,delay:0,ext:[['BFE',250000],['Lautsprechertrupp',120000],['Technische Einsatzeinheit',600000]],desc:'Hundertschaften für Großlagen',lvl:8},
 sek:{org:'pol',name:'Spezialeinheiten',price:1500000,max:3,slots:2,staff:14,delay:0,ext:[['SEK',400000],['MEK',350000],['Entschärfer',450000]],desc:'SEK, MEK und Entschärfer',lvl:12},
 phs:{org:'pol',name:'Polizeihubschrauberstaffel',price:1800000,max:2,slots:1,staff:6,delay:0,ext:[],desc:'Polizeihubschrauber',lvl:18},
 wsp:{org:'pol',name:'Wasserschutzpolizei',price:600000,max:3,slots:1,staff:6,delay:0,ext:[],desc:'Streckenboote',lvl:10},
 kh:{org:'rd',name:'Krankenhaus',price:3000000,max:5,slots:0,staff:0,delay:0,ext:[['Innere Medizin',0],['Chirurgie',0],['Unfallchirurgie',400000],['Kardiologie',500000],['Neurologie',500000],['Kinderklinik',450000],['Geburtshilfe',350000],['Verbrennungszentrum',900000],['Intensivstation',600000],['Psychiatrie',400000]],desc:'Eigene Klinik: Patienten bringen Bonus',lvl:6},
 sfw:{org:'fw',name:'Feuerwehrschule',price:500000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für die Feuerwehr, je Stufe ein Lehrsaal',lvl:3},
 srd:{org:'rd',name:'Rettungsdienstschule',price:500000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für den Rettungsdienst',lvl:3},
 spol:{org:'pol',name:'Polizeiakademie',price:500000,max:4,slots:0,staff:0,delay:0,ext:[],desc:'Lehrgänge für die Polizei',lvl:3}
};
/* Welche Wachentypen welche Org-Fahrzeuge aufnehmen */
const HOSTS = {fw:['ff','bf','flfw'],rd:['rw','lrs'],pol:['pw','bepo','sek','phs','wsp']};
const GROUP_HOST = {'Luftrettung':['lrs'],'Luft':['phs'],'Wasserschutz':['wsp'],'Flughafen':['flfw'],'Bereitschaftspolizei':['bepo'],'SEK':['sek'],'MEK':['sek']};

/* Super-Wachen: nur im Sandkasten, enthalten alles ihres Bereichs */
for(const [org,name] of [['fw','Super-Feuerwache'],['rd','Super-Rettungswache'],['pol','Super-Polizeiwache']]){
 const ext=[...new Set(Object.values(STATION_TYPES).filter(t=>t.org===org&&t.slots).flatMap(t=>t.ext.map(e=>e[0])))].map(n=>[n,0]);
 STATION_TYPES['super'+org]={org,name,price:0,max:1,slots:150,staff:600,delay:0,ext,desc:'Nur im Sandkasten: alle Fahrzeuge, alle Erweiterungen, voll ausgebildetes Personal',sandbox:true};
 HOSTS[org].push('super'+org);
}
for(const g of Object.keys(GROUP_HOST)){ const v=VEHICLES.find(x=>x[3]===g); if(v) GROUP_HOST[g].push('super'+v[2]); }

/* Lehrgänge: Name, Org, Dauer (Spielminuten), Kosten, Voraussetzung */
const COURSES = [
 ['Grundausbildung','fw',0,0,''],['Maschinist','fw',30,3000,'Grundausbildung'],['Atemschutz','fw',30,2500,'Grundausbildung'],['Truppführer','fw',40,4000,'Grundausbildung'],['Gruppenführer','fw',60,6000,'Truppführer'],['Zugführer','fw',90,9000,'Gruppenführer'],
 ['ELW 2','fw',60,6000,'Zugführer'],['GW-Gefahrgut','fw',60,7000,'Atemschutz'],['ABC-Erkundung','fw',60,7000,'Atemschutz'],['Dekon-P','fw',45,5000,'Atemschutz'],['Höhenrettung','fw',90,9000,'Atemschutz'],['Wasserrettung','fw',60,6000,'Grundausbildung'],
 ['Rettungssanitäter','rd',0,0,''],['Notfallsanitäter','rd',120,12000,'Rettungssanitäter'],['Notarzt','rd',120,20000,''],['LNA','rd',60,10000,'Notarzt'],['OrgL','rd',60,8000,'Notfallsanitäter'],
 ['Polizeivollzug','pol',0,0,''],['Diensthundeführer','pol',90,9000,'Polizeivollzug'],['Kriminalpolizei','pol',90,8000,'Polizeivollzug'],['Reiterstaffel','pol',90,9000,'Polizeivollzug'],['Zugführer Polizei','pol',60,7000,'Polizeivollzug'],
 ['BFE','pol',90,10000,'Polizeivollzug'],['SEK','pol',180,25000,'BFE'],['MEK','pol',150,20000,'Polizeivollzug'],['Entschärfer','pol',180,25000,'Polizeivollzug'],['Wasserwerfer','pol',60,6000,'Polizeivollzug'],['Bootsführer','pol',60,6000,'Polizeivollzug'],
 ['Pilot (Hubschrauber)','rd',240,60000,'']
];
const BASE_COURSE = {fw:'Grundausbildung',rd:'Rettungssanitäter',pol:'Polizeivollzug'};
const SALARY = {fw:3100,rd:3300,pol:3400};

/* Ausbaumodule je Org: Name, Preis */
const MODULES = {
 fw:[['Wassertank 2000 l',45000],['Atemschutz (4 Geräte)',30000],['Hydraulischer Rettungssatz',60000],['Wärmebildkamera',12000],['Hochleistungslüfter',18000],['Seilwinde',25000],['Stromerzeuger 14 kVA',16000],['Lichtmast',9000]],
 rd:[['Kindernotfall-Set',8000],['Mechanische Reanimationshilfe',22000],['Schwerlasttrage',15000],['Transportbeatmung',18000],['Videolaryngoskop',7000]],
 pol:[['Distanz-Elektroimpulsgerät',6000],['Atemalkohol-Messgerät',3000],['Bodycam-Set',4000],['Absperrmaterial',2500],['Schutzausstattung',9000]]
};

/* Funkrufname-Präfix je Org */
const CALL_PREFIX = {fw:'Florian',rd:'Rotkreuz',pol:'Polizei'};

/* Startstädte (Koordinaten Stadtmitte) */
const CITIES = [
 ['Berlin',13.4050,52.5200,'BE'],['Hamburg',9.9937,53.5511,'HH'],['München',11.5820,48.1351,'BY'],['Köln',6.9603,50.9375,'NW'],['Frankfurt am Main',8.6821,50.1109,'HE'],['Stuttgart',9.1829,48.7758,'BW'],['Düsseldorf',6.7735,51.2277,'NW'],['Leipzig',12.3731,51.3397,'SN'],
 ['Dortmund',7.4653,51.5136,'NW'],['Essen',7.0116,51.4556,'NW'],['Bremen',8.8017,53.0793,'HB'],['Dresden',13.7373,51.0504,'SN'],['Hannover',9.7320,52.3759,'NI'],['Nürnberg',11.0767,49.4521,'BY'],['Duisburg',6.7623,51.4344,'NW'],['Bochum',7.2162,51.4818,'NW'],
 ['Wuppertal',7.1508,51.2562,'NW'],['Bielefeld',8.5325,52.0302,'NW'],['Bonn',7.0982,50.7374,'NW'],['Münster',7.6261,51.9607,'NW'],['Mannheim',8.4660,49.4875,'BW'],['Karlsruhe',8.4037,49.0069,'BW'],['Augsburg',10.8978,48.3705,'BY'],['Wiesbaden',8.2398,50.0782,'HE'],
 ['Mönchengladbach',6.4428,51.1805,'NW'],['Kiel',10.1228,54.3233,'SH'],['Aachen',6.0839,50.7753,'NW'],['Magdeburg',11.6276,52.1205,'ST'],['Freiburg im Breisgau',7.8421,47.9990,'BW'],['Lübeck',10.6866,53.8655,'SH'],['Erfurt',11.0299,50.9848,'TH'],['Rostock',12.0991,54.0924,'MV'],
 ['Mainz',8.2473,49.9929,'RP'],['Kassel',9.4797,51.3127,'HE'],['Saarbrücken',6.9969,49.2402,'SL'],['Potsdam',13.0645,52.3906,'BB'],['Würzburg',9.9534,49.7913,'BY'],['Regensburg',12.1016,49.0134,'BY'],['Osnabrück',8.0472,52.2799,'NI'],['Göttingen',9.9158,51.5413,'NI'],
 ['Schwerin',11.4074,53.6355,'MV'],['Neubrandenburg',13.2617,53.5578,'MV'],['Cottbus',14.3348,51.7563,'BB'],['Frankfurt (Oder)',14.5506,52.3471,'BB'],['Halle (Saale)',11.9696,51.4825,'ST'],['Dessau-Roßlau',12.2421,51.8325,'ST'],
 ['Chemnitz',12.9214,50.8278,'SN'],['Görlitz',14.9866,51.1555,'SN'],['Jena',11.5892,50.9271,'TH'],['Suhl',10.6930,50.6091,'TH'],['Trier',6.6415,49.7490,'RP'],['Koblenz',7.5886,50.3569,'RP'],['Kaiserslautern',7.7689,49.4447,'RP'],
 ['Flensburg',9.4370,54.7836,'SH'],['Neumünster',9.9845,54.0739,'SH'],['Oldenburg',8.2146,53.1435,'NI'],['Lüneburg',10.4115,53.2464,'NI'],['Braunschweig',10.5268,52.2689,'NI'],['Ulm',9.9937,48.4011,'BW'],['Heilbronn',9.2109,49.1427,'BW'],
 ['Passau',13.4319,48.5665,'BY'],['Bayreuth',11.5763,49.9456,'BY'],['Ingolstadt',11.4250,48.7665,'BY'],['Fulda',9.6753,50.5558,'HE'],['Darmstadt',8.6512,49.8728,'HE'],['Gießen',8.6784,50.5841,'HE'],
 ['Siegen',8.0230,50.8748,'NW'],['Paderborn',8.7575,51.7189,'NW'],['Neunkirchen (Saar)',7.1797,49.3481,'SL'],['Bremerhaven',8.5809,53.5396,'HB'],['Wittenberge',11.7525,52.9955,'BB'],['Stendal',11.8584,52.6060,'ST']
];

/* Namen für Bewerber und Straßen (Kartenvorschau ohne Internet) */
const FIRST = ['Lukas','Leon','Finn','Jonas','Paul','Elias','Noah','Ben','Felix','Max','Tim','Jan','Niklas','David','Moritz','Tobias','Simon','Julian','Florian','Sebastian','Daniel','Marco','Murat','Can','Emre','Mehmet','Luca','Fabian','Kevin','Dennis',
 'Anna','Lena','Lea','Laura','Sarah','Julia','Marie','Sophie','Hannah','Emma','Mia','Lisa','Katharina','Nina','Jana','Vanessa','Selin','Aylin','Elif','Melanie','Sandra','Nadine','Carina','Johanna','Clara','Franziska','Svenja','Theresa','Miriam','Lara'];
const LAST = ['Müller','Schmidt','Schneider','Fischer','Weber','Meyer','Wagner','Becker','Schulz','Hoffmann','Schäfer','Koch','Bauer','Richter','Klein','Wolf','Schröder','Neumann','Schwarz','Zimmermann','Braun','Krüger','Hofmann','Hartmann','Lange','Schmitt','Werner','Krause','Meier','Lehmann',
 'Schmid','Schulze','Maier','Köhler','Herrmann','König','Walter','Mayer','Huber','Kaiser','Fuchs','Peters','Lang','Scholz','Möller','Weiß','Jung','Hahn','Yilmaz','Kaya','Demir','Şahin','Nowak','Kowalski','Popović','Rossi','Ivanov','Berger','Vogel','Friedrich'];
const STREETS = ['Hauptstraße','Bahnhofstraße','Schulstraße','Gartenstraße','Dorfstraße','Bergstraße','Lindenstraße','Kirchstraße','Waldstraße','Ringstraße','Mühlenweg','Goethestraße','Schillerstraße','Am Markt','Friedhofstraße','Industriestraße','Rosenweg','Birkenweg','Feldstraße','Wiesenweg',
 'Kastanienallee','Ahornweg','Mozartstraße','Beethovenstraße','Parkstraße','Talstraße','Neue Straße','Lessingstraße','Uhlandstraße','Frankfurter Straße','Kölner Straße','Berliner Straße','Am Sportplatz','Hafenstraße','Brunnenstraße','Rathausplatz','Marktplatz','Kantstraße','Eichendorffstraße','Poststraße'];

/* Diagnosen: Text, Fachabteilung, Notarzt nötig, Transportmittel */
const DIAG = [
 ['Verdacht auf Herzinfarkt','Kardiologie',1],['Schlaganfall','Neurologie',1],['Bewusstlosigkeit','Innere Medizin',1],['Atemnot','Innere Medizin',0],['Oberschenkelfraktur','Unfallchirurgie',0],['Schädel-Hirn-Trauma','Unfallchirurgie',1],
 ['Polytrauma','Unfallchirurgie',1],['Rauchgasvergiftung','Innere Medizin',0],['Verbrennungen 2. Grades','Verbrennungszentrum',1],['Platzwunde','Chirurgie',0],['Unterzuckerung','Innere Medizin',0],['Krampfanfall','Neurologie',0],
 ['Fieberkrampf (Kind)','Kinderklinik',0],['Vorzeitige Wehen','Geburtshilfe',0],['Psychischer Ausnahmezustand','Psychiatrie',0],['Allergische Reaktion','Innere Medizin',1],['Hüftfraktur','Unfallchirurgie',0],['Bauchschmerzen','Chirurgie',0],
 ['Unterkühlung','Innere Medizin',0],['Beinahe-Ertrinken','Intensivstation',1],['Stichverletzung','Chirurgie',1],['Alkoholvergiftung','Innere Medizin',0],['Wirbelsäulenverletzung','Unfallchirurgie',1],['Prellungen','Chirurgie',0]
];

/* Anforderungs-Rollen: Einsätze fordern Rollen an, mehrere Fahrzeugtypen erfüllen eine Rolle */
const ROLES = {
 LF:['Löschfahrzeug',['TSF','TSF-W','KLF','MLF','StLF 10','LF 10','LF 20','LF 20 KatS','HLF 10','HLF 20']],
 HLF:['Hilfeleistungslöschfahrzeug',['HLF 10','HLF 20']],
 TLF:['Tanklöschfahrzeug',['TLF 2000','TLF 3000','TLF 4000']],
 DL:['Drehleiter',['DLK 23/12','TMB']],
 RW:['Rüstwagen',['RW','VRW']],
 ELW1:['ELW 1',['ELW 1','ELW 2']],
 ELW2:['ELW 2',['ELW 2','AB-Einsatzleitung']],
 KdoW:['Kommandowagen',['KdoW','ELW 1']],
 GWA:['GW-Atemschutz',['GW-A','AB-Atemschutz']],
 GWL:['GW-Logistik / Schlauch',['GW-L1','GW-L2','SW 2000','AB-Schlauch','AB-Wasserförderung']],
 GWOEL:['GW-Öl',['GW-Öl','RW']],
 GWG:['GW-Gefahrgut',['GW-G','AB-Gefahrgut']],
 GWMESS:['GW-Messtechnik',['GW-Mess']],
 DEKON:['Dekon-P',['Dekon-P']],
 HOEHE:['GW-Höhenrettung',['GW-Höhenrettung']],
 WASSER:['GW-Wasserrettung',['GW-Wasserrettung']],
 BOOT:['Mehrzweckboot',['MZB']],
 KRAN:['Feuerwehrkran',['FwK']],
 FLF:['Flugfeldlöschfahrzeug',['FLF']],
 LUF:['Löschunterstützungsfahrzeug',['LUF 60']],
 ABMANV:['AB-MANV',['AB-MANV']],
 ABRUEST:['AB-Rüst',['AB-Rüst','RW']],
 MTW:['Mannschaftstransport',['MTW','MTF-SEG']],
 RTW:['RTW',['RTW','S-RTW','NAW']],
 NEF:['Notarzt',['NEF','NAW','RTH','ITH']],
 KTW:['KTW',['KTW','KTW Typ B','RTW']],
 ITW:['Intensivtransport',['ITW','ITH']],
 RTH:['Rettungshubschrauber',['RTH','ITH']],
 SRTW:['Schwerlast-RTW',['S-RTW']],
 BABY:['Neugeborenen-NAW',['Baby-NAW']],
 LNA:['Leitender Notarzt',['KdoW-LNA']],
 ORGL:['OrgL',['KdoW-OrgL']],
 SEG:['SEG-Führung',['ELW 1 (SEG)']],
 GWSAN:['GW-San',['GW-San']],
 FUSTW:['Streifenwagen',['FuStW','ZivKfz']],
 KRAD:['Motorrad',['Krad']],
 HUND:['Diensthund',['DHuFüKw']],
 VU:['Verkehrsunfallaufnahme',['VU-Dienst']],
 KDD:['Kriminaldauerdienst',['KDD']],
 KTU:['Kriminaltechnik',['KTU']],
 REITER:['Reiterstaffel',['Pferdetransporter']],
 GRUKW:['Gruppenkraftwagen',['GruKw','BFE-GruKw']],
 BFE:['BFE',['BFE-GruKw']],
 LEBEF:['leBefKw',['leBefKw','FüKw']],
 FUEKW:['Führungskraftwagen',['FüKw']],
 GEFKW:['Gefangenenkraftwagen',['GefKw']],
 LAUKW:['Lautsprecherkraftwagen',['LauKw']],
 WAWE:['Wasserwerfer',['WaWe 10']],
 SW4:['Sonderwagen',['SW 4']],
 SEK:['SEK',['SEK-ZF','SEK-MTF']],
 MEK:['MEK',['MEK-ZivKfz']],
 ENTSCH:['Entschärfer',['EntschKw']],
 POLHELI:['Polizeihubschrauber',['Polizeihubschrauber']],
 WSP:['Wasserschutzpolizei',['WSP-Boot']]
};
