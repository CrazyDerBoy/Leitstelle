#!/usr/bin/env python3
"""Baut die USA-Ausgabe nach www-us/: gemeinsamer Spielkern + us/-Daten, deutsche Begriffe werden durch die US-Begriffe ersetzt.
Jede Ersetzung muss mindestens einmal treffen, sonst bricht der Bau ab (so fällt auf, wenn sich der gemeinsame Text geändert hat)."""
import os, re, shutil, sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O=sys.argv[1] if len(sys.argv)>1 else R+'/www-us'
VER='1.0'
shutil.rmtree(O,ignore_errors=True); os.makedirs(O+'/js'); os.makedirs(O+'/data')
rd=lambda p: open(os.path.join(R,p),encoding='utf-8').read()
F={f:rd(f) for f in ['index.html','js/ui.js','js/engine.js','js/map.js','js/gl3d.js','js/models.js','js/sound.js','js/drive.js','js/icons.js']}
def sub(files,pairs):
    for a,b in pairs:
        n=0
        for f in files.split():
            n+=F[f].count(a); F[f]=F[f].replace(a,b)
        if not n: sys.exit('Text nicht gefunden: '+a)
sub('index.html',[
 ('<title>Leitstelle – UI</title>','<title>Dispatch USA</title>'),('Feuerwehr · Rettungsdienst · Polizei</span>','Fire · EMS · Police · Sheriff · State Police · Federal · Coast Guard</span>'),('<h1>LEITSTELLE</h1>','<h1>DISPATCH<br>USA</h1>'),
 ('Baue deine eigene Leitstelle in deiner Stadt. Einsätze laufen direkt auf deiner Karte auf. Alarmiere die richtigen Kräfte, steig vom Disponenten zum Leiter der Leitstelle auf und behalte Wetter, Nacht und Großlagen im Griff.','Führe dein eigenes 911 Center in einer echten Stadt der USA. 16 Bereiche vom Fire Department bis zur National Guard, 155 Fahrzeuge und über 650 Einsätze. Steig vom Trainee zum Director auf.'),
 ('<script src="js/reg.js"></script>','<script src="js/reg.js"></script>\n<script src="js/usmodels.js"></script>\n<script src="js/look.js"></script>'),('Version 0.7','Version '+VER)])
F['index.html']=re.sub(r'<meta name="claude:search"[^>]*>','',F['index.html'])
sub('js/ui.js',[
 ('Leitstelle ist ein Einzelspieler-Leitstellenspiel von Norvex Studios. Du übernimmst eine Leitstelle für Feuerwehr, Rettungsdienst und Polizei in einer echten deutschen Stadt und steigst vom Disponenten zum Leiter der Leitstelle auf. Dienstgrade richten sich nach dem Bundesland.','Dispatch USA ist ein Einzelspieler-Spiel von Norvex Studios. Du übernimmst ein 911 Center in einer echten Stadt der USA und steigst vom Telecommunicator Trainee zum Director auf. State Police, Dienstgrade, Wetter und Feiertage richten sich nach dem Bundesstaat.'),
 ('<span>Bundesländer</span><span>16</span>','<span>Bundesstaaten</span><span>50 und D.C.</span><span>Bereiche</span><span>16</span>'),
 ('Fahrzeuge und Einsätze sind an echte BOS-Strukturen angelehnt, Funkrufnamen folgen einem vereinfachten bundesweiten Schema.</p>','Gebäudedaten: USA Structures (ORNL / FEMA). Fahrzeuge, Dienstgrade und Einsätze sind an echte US-Behörden angelehnt, das Spiel steht in keiner Verbindung zu ihnen.</p><p class="ft" style="margin-top:8px">3D-Modelle, umgerechnet und umlackiert: Polyfork von Lucas Martinic und Iron Raptor Lowpoly von khanjal, beide <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank">CC BY 4.0</a>.</p>'),
 ('Gib deiner Leitstelle einen Namen','Gib deinem 911 Center einen Namen'),('Name der Leitstelle','Name des 911 Centers'),('z. B. ILS Nordhessen','z. B. Metro Dispatch'),('5 Mio € Startkapital','$5M Startkapital'),('3 Mio €, langsamere','$3M, langsamere'),(".trim()||'Leitstelle'",".trim()||'911 Center'"),
 ('Wo liegt deine Leitstelle?','Wo liegt dein 911 Center?'),('Suche deine Stadt oder dein Dorf.','Suche eine Stadt in den USA.'),('Stadt oder Gemeinde','Stadt oder County'),
 ("a='Amtliche 3D-Modelle (BKG): '","a='Gebäude aus USA Structures (FEMA/ORNL): '"),('<b>Martinshorn</b>','<b>Sirenen</b>'),("'Sondersignal'","'Sirenen'"),('Einsatzfahrten und Notarzt-Transporten','Einsatzfahrten und kritischen Transporten'),('<b>Blaulicht auf der Karte</b>','<b>Emergency Lights auf der Karte</b>'),
 ('<span>Bundesland</span>','<span>Bundesstaat</span>'),('<b>Bundesland der Leitstelle</b>','<b>Bundesstaat</b>'),('Bestimmt Dienstgrade und Veranstaltungen','Bestimmt State Police, Wetter und Veranstaltungen'),("toast('Bundesland: '","toast('Bundesstaat: '"),('ohne Sprechwunsch','ohne Rückfrage'),
 ('Leitstelle umbenennen','911 Center umbenennen'),(' verlässt deine Leitstelle.',' verlässt dein Team.'),('Einstellung kostet 1.500 €.','Einstellung kostet $1,500.'),("sb?'0 €'","sb?'$0'"),(".replace(' €','')",""),
 ('Von der Nachbarleitstelle übernommen','Von Mutual Aid übernommen'),('· Nachbarleitstelle ','· Mutual Aid '),("'Nachbarleitstelle übernimmt in '","'Mutual Aid übernimmt in '"),('Nachbarleitstelle übernimmt bald','Mutual Aid übernimmt bald'),('übernimmt die Nachbarleitstelle den Einsatz und stellt ihn dir in Rechnung','übernimmt ein Nachbar-County den Einsatz und stellt ihn dir in Rechnung'),
 ('Kostenerstattung an die Nachbarleitstelle','Kostenerstattung an das Nachbar-County'),("?'Nachbarleitstelle '+esc(v.nb)","?'Mutual Aid '+esc(v.nb)"),('<h4>Nachbarleitstelle ${esc(q.from)} um Hilfe bitten</h4>','<h4>Mutual Aid aus ${esc(q.from)} anfordern</h4>'),('`Nachbarleitstelle ${q.from} schickt','`Mutual Aid: ${q.from} schickt'),('von der Nachbarleitstelle übernommen','von Mutual Aid übernommen'),
 (', Notarzt erforderlich',', Paramedic (ALS) erforderlich'),(' · Notarzt erforderlich',' · Paramedic (ALS) erforderlich'),(' · Notarzt',' · Paramedic'),('AAO alarmieren','Run Card alarmieren'),('data-act="aao">AAO<','data-act="aao">Run Card<'),('Alarm- und Ausrückeordnung','Run Card'),
 ('Keine Polizeiwache für Streifen','Keine passende Wache für Streifen'),('Keine Polizeiwache vorhanden','Kein Precinct mit Zellen vorhanden'),('Nachts mehr Polizeieinsätze, Ehrenamtliche brauchen länger.','Nachts mehr Polizeieinsätze, Volunteers brauchen länger.'),
 ('Ausrückzeit Ehrenamt','Ausrückzeit der Volunteers'),('Ehrenamtliche erreichbar','Volunteers erreichbar'),('Feuerwehr, Rettungsdienst oder Polizei mit allem, was der Bereich hat','Einer von 16 Bereichen mit allem, was dazugehört'),('Sofort Status 2 auf der Wache','Sofort AIQ, Available in Quarters'),
 ('Die Dienstgrade richten sich nach Bundesland und Wache.','Die Dienstgrade richten sich nach Behörde und Bundesstaat.'),('beteiligten Organisationen','beteiligten Behörden'),('Höchstgeschwindigkeit','Ø Einsatztempo'),('<h4>Einsatzmeldung ${m.nr}</h4>','<h4>Incident #${m.nr}</h4>'),('Stichwort ${esc(m.kw)}','Call Type ${esc(m.kw)}'),
 ('mit Sonderrechten etwa die Hälfte davon','mit Lights and Sirens etwa die Hälfte davon'),('<span>Funkrufname</span>','<span>Callsign</span>'),('Den Funkrufnamen kannst','Das Callsign kannst'),(" · Laufbahn"," · Laufbahn") if " · Laufbahn" in F['js/ui.js'] else ('Personal','Personal')])
sub('js/engine.js',[
 ("radio('Leitstelle'","radio('Dispatch'"),("radio('Leitstelle '+q.from","radio('Dispatch '+q.from"),("radio('Einsatzleiter'","radio('Incident Command'"),('von der Nachbarleitstelle übernommen','von Mutual Aid übernommen'),("'Übernahme Nachbarleitstelle'","'Mutual Aid Kostenerstattung'"),("'Nachbarleitstelle '+q.from","'Mutual Aid '+q.from"),('`Nachbarleitstelle ${q.from}: Wir schicken','`Mutual Aid ${q.from}: Wir schicken'),
 ('(Ehrenamt nicht erreichbar)','(Volunteers nicht erreichbar)'),("'Einheit der Nachbarleitstelle'","'Mutual Aid Einheit'"),("'Nachbarhilfe genutzt'","'Mutual Aid genutzt'"),('Willkommen in der ${','Willkommen im ${'),('Sprechwunsch: Patient (${p.diag}) versorgt, erbitte Zielklinik.','Patient (${p.diag}) versorgt, erbitten Hospital Assignment.'),('Sprechwunsch: ${n} Festgenommene${n>1?\'\':\'r\'} an Bord, erbitte Zuweisung.','${n} in Custody, erbitten Jail Assignment.'),
 ('Vollalarm prüfen!','Zusätzliche Alarmstufen prüfen!'),('Einsatzbereit über Funk, Rückfahrt','Clear and available, Rückfahrt'),('Außer Dienst gemeldet.','Out of Service.'),('% Organisationsbonus','% Multi-Agency-Bonus'),("name:o.name||'Leitstelle'","name:o.name||'911 Center'"),('Nächstes','Nächstes') if 'Nächstes' in F['js/engine.js'] else ('Einsatzbereit','Einsatzbereit'),("'Accept-Language':'de'","'Accept-Language':'en'")])
sub('js/map.js',[('3D-Gebäude © GeoBasis-DE / <a href="https://www.bkg.bund.de" target="_blank">BKG</a> CC BY 4.0','Gebäude: <a href="https://gis-fema.hub.arcgis.com/pages/usa-structures" target="_blank">USA Structures</a> (ORNL/FEMA) · Modelle: Polyfork, khanjal (CC BY 4.0)')])
for f in F: 
    p=os.path.join(O,f); open(p,'w',encoding='utf-8').write(F[f])
for f in ['data.js','ranks.js','reg.js','look.js','usmodels.js','lod2.js']: shutil.copy(R+'/us/js/'+f,O+'/js/'+f)
shutil.copy(R+'/us/data/missions.json',O+'/data/missions.json')
print('fertig:',O,sum(os.path.getsize(os.path.join(d,x)) for d,_,fs in os.walk(O) for x in fs)//1024,'KB')
