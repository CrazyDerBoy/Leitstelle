/* Leitstelle – Länderpaket Deutschland. Alles, was hier nicht steht, nutzt die Vorgaben in engine.js, map.js und ui.js.
   Die USA-Ausgabe ersetzt diese Datei durch us/js/reg.js. */
const REG = {
 cc:'de', iso:'DE', store:'leitstelle_slot_',
 orgs:{fw:{n:'Feuerwehr',i:'flame',c:'#d7192d',units:'Löschfahrzeuge'},rd:{n:'Rettungsdienst',i:'cross',c:'#e8590c',units:'Rettungswagen'},pol:{n:'Polizei',i:'shield',c:'#2563eb',units:'Streifenwagen'}},
 law:['pol'], cover:['fw','rd','pol']
};
