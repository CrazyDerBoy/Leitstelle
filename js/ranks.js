/* Leitstelle – Bundesländer, Dienstgrade und Laufbahnen
   Quellen (Stand Dez. 2026): Landesverordnungen zu Dienstgraden der Freiwilligen Feuerwehr
   (BY AVBayFwG §5, NW Anlage 1 VOFF, BB Anlage zur Verordnung 2024, BW VwV Feuerwehrbekleidung,
   HE HFDV, NI FwVO Anlage 7, TH ThürFwOrgVO Anlage 5, ST Laufbahnverordnung 2015, SN SächsFwVO,
   MV FwLDAVO, RP Rundschreiben Dienstgradabzeichen). Für SH, SL, HH, BE, HB lag keine geprüfte
   Liste vor: dort gilt das verbreitete Schema (verified:false).
   Polizei: NW, HE, NI, RP, SL, HB haben den mittleren Dienst abgeschafft (Einstieg Kommissar). */

const STATES = {
 BW:{name:'Baden-Württemberg',ls:'Integrierte Leitstelle'},
 BY:{name:'Bayern',ls:'Integrierte Leitstelle'},
 BE:{name:'Berlin',ls:'Leitstelle'},
 BB:{name:'Brandenburg',ls:'Integrierte Regionalleitstelle'},
 HB:{name:'Bremen',ls:'Leitstelle'},
 HH:{name:'Hamburg',ls:'Leitstelle'},
 HE:{name:'Hessen',ls:'Zentrale Leitstelle'},
 MV:{name:'Mecklenburg-Vorpommern',ls:'Integrierte Leitstelle'},
 NI:{name:'Niedersachsen',ls:'Regionalleitstelle'},
 NW:{name:'Nordrhein-Westfalen',ls:'Leitstelle'},
 RP:{name:'Rheinland-Pfalz',ls:'Integrierte Leitstelle'},
 SL:{name:'Saarland',ls:'Integrierte Leitstelle'},
 SN:{name:'Sachsen',ls:'Integrierte Regionalleitstelle'},
 ST:{name:'Sachsen-Anhalt',ls:'Integrierte Leitstelle'},
 SH:{name:'Schleswig-Holstein',ls:'Kooperative Regionalleitstelle'},
 TH:{name:'Thüringen',ls:'Zentrale Leitstelle'}
};
const STATE_BY_NAME = Object.fromEntries(Object.entries(STATES).map(([k,v])=>[v.name,k]));
const POLICE_TWO_TIER = ['NW','HE','NI','RP','SL','HB'];

/* Erfahrungspunkte je Laufbahnstufe (Index = Position in der Leiter) */
const RANK_XP = [0,40,110,220,380,600,880,1250,1700,2250,2900,3700,4700,6000,7600,9500];

/* Freiwillige Feuerwehr: [Dienstgrad, Pflicht-Lehrgang] */
const FF = {
 BY:[['Feuerwehranwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Löschmeister','Truppführer'],['Oberlöschmeister','Truppführer'],['Hauptlöschmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Zugführer']],
 NW:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Unterbrandmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Gruppenführer'],['Brandinspektor','Zugführer'],['Brandoberinspektor','Zugführer']],
 BB:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Erster Hauptfeuerwehrmann'],['Löschmeister','Truppführer'],['Oberlöschmeister','Truppführer'],['Hauptlöschmeister','Truppführer'],['Erster Hauptlöschmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Zugführer'],['Erster Hauptbrandmeister','Zugführer']],
 BW:[['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Löschmeister','Gruppenführer'],['Oberlöschmeister','Gruppenführer'],['Hauptlöschmeister','Gruppenführer'],['Brandmeister','Zugführer'],['Oberbrandmeister','Zugführer'],['Hauptbrandmeister','Zugführer']],
 HE:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann','Truppführer'],['Löschmeister','Gruppenführer'],['Oberlöschmeister','Gruppenführer'],['Hauptlöschmeister','Zugführer'],['Brandmeister','Zugführer'],['Oberbrandmeister','Zugführer'],['Hauptbrandmeister','Zugführer']],
 NI:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Erster Hauptfeuerwehrmann'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Gruppenführer'],['Erster Hauptbrandmeister','Gruppenführer'],['Brandinspektor','Zugführer'],['Oberbrandinspektor','Zugführer']],
 TH:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Löschmeister','Truppführer'],['Oberlöschmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Zugführer']],
 ST:[['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Erster Hauptfeuerwehrmann'],['Löschmeister','Truppführer'],['Oberlöschmeister','Truppführer'],['Hauptlöschmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Zugführer'],['Brandinspektor','Zugführer']],
 SN:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Löschmeister','Truppführer'],['Hauptlöschmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Gruppenführer'],['Brandinspektor','Zugführer']],
 MV:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann','Truppführer'],['Löschmeister','Truppführer'],['Oberlöschmeister','Gruppenführer'],['Hauptlöschmeister','Zugführer'],['Brandmeister','Zugführer'],['Oberbrandmeister','Zugführer'],['Hauptbrandmeister','Zugführer']],
 RP:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Löschmeister','Truppführer'],['Oberlöschmeister','Truppführer'],['Hauptlöschmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Brandinspektor','Zugführer']],
 _:[['Feuerwehrmann-Anwärter'],['Feuerwehrmann'],['Oberfeuerwehrmann'],['Hauptfeuerwehrmann'],['Löschmeister','Truppführer'],['Oberlöschmeister','Truppführer'],['Hauptlöschmeister','Truppführer'],['Brandmeister','Gruppenführer'],['Oberbrandmeister','Gruppenführer'],['Hauptbrandmeister','Zugführer']]
};
const FF_VERIFIED = ['BY','NW','BB','BW','HE','NI','TH','ST','SN','MV','RP'];

/* Berufsfeuerwehr (Amtsbezeichnungen mittlerer, gehobener und höherer feuerwehrtechnischer Dienst) */
function bfLadder(st){ const z=st==='BB'?'Erster Hauptbrandmeister':'Hauptbrandmeister mit Amtszulage';
 return [['Brandmeisteranwärter'],['Brandmeister'],['Oberbrandmeister'],['Hauptbrandmeister'],[z],['Brandoberinspektor','Zugführer'],['Brandamtmann','Zugführer'],['Brandamtsrat','Zugführer'],['Brandoberamtsrat','Zugführer'],['Brandrat','ELW 2'],['Oberbrandrat','ELW 2'],['Branddirektor','ELW 2']]; }
/* Polizei */
function polLadder(st){ const g=[['Polizeikommissar'],['Polizeioberkommissar'],['Polizeihauptkommissar'],['Erster Polizeihauptkommissar'],['Polizeirat','Zugführer Polizei'],['Polizeioberrat','Zugführer Polizei'],['Polizeidirektor','Zugführer Polizei']];
 return POLICE_TWO_TIER.includes(st)?g:[['Polizeimeister'],['Polizeiobermeister'],['Polizeihauptmeister'],['Polizeihauptmeister mit Amtszulage'],...g]; }
/* Rettungsdienst: keine Dienstgrade, sondern Funktionen (Praxisanleiter ab Stufe 5, stv. Wachenleitung ab 8, Wachenleitung ab 11, je Wache nur eine Person) */

/* Spieler: Funktion in der Leitstelle + Amtsbezeichnung, nach Level */
const PLAYER_RANKS = [[1,'Disponent in Ausbildung',0],[3,'Disponent',0],[5,'Disponent',1],[7,'Disponent',2],[9,'Disponent',3],[11,'Schichtführer',4],[13,'Schichtführer',5],[15,'Lagedienstführer',6],[17,'Lagedienstführer',7],[20,'Stellvertretender Leiter der Leitstelle',8],[23,'Stellvertretender Leiter der Leitstelle',9],[26,'Leiter der Leitstelle',10],[30,'Leiter der Leitstelle',11]];
const RD_ORDER = ['Rettungssanitäter','Pilot','Notfallsanitäter','Praxisanleiter','Stellvertretender Rettungswachenleiter','Rettungswachenleiter','Notarzt','Leitender Notarzt'];

/* Weibliche Formen */
function fem(t){ if(!t) return t; if(REG.fem) return REG.fem(t); const map={'Feuerwehrmann-Anwärter':'Feuerwehrfrau-Anwärterin','Feuerwehranwärter':'Feuerwehranwärterin','Brandamtmann':'Brandamtfrau','Leiter der Leitstelle':'Leiterin der Leitstelle','Stellvertretender Leiter der Leitstelle':'Stellvertretende Leiterin der Leitstelle','Stellvertretender Rettungswachenleiter':'Stellvertretende Rettungswachenleiterin','Disponent in Ausbildung':'Disponentin in Ausbildung'};
 if(map[t]) return map[t]; let s=t.replace(/^Erster /,'Erste ').replace(/feuerwehrmann$/i,m=>m[0]==='F'?'Feuerwehrfrau':'feuerwehrfrau').replace(/^Feuerwehrmann$/,'Feuerwehrfrau');
 return s.split(' ').map(w=>/(meister|kommissar|inspektor|direktor|anwärter|führer|leiter|anleiter|Disponent)$/.test(w)?w+'in':/rat$/.test(w)?w.replace(/rat$/,'rätin'):w).join(' ').replace('Erste Erste','Erste'); }

/* Bundesland aus Koordinaten (nächste bekannte Stadt), falls keine Adresse vorliegt */
function stateNear(ll){ let best=null,bd=1e9; for(const c of CITIES){ if(!c[3]) continue; const d=(c[1]-ll[0])**2*Math.cos(ll[1]*Math.PI/180)**2+(c[2]-ll[1])**2; if(d<bd){bd=d;best=c[3];} } return best||'HE'; }
