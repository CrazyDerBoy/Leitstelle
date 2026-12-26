# Leitstelle

Browser-Leitstellenspiel von Norvex Studios: Feuerwehr, Rettungsdienst und Polizei auf echter 3D-Karte.

Spielen: https://crazyderboy.github.io/leitstelle/

Kartendaten (c) OpenStreetMap-Mitwirkende, Kacheln: OpenFreeMap, Routen: FOSSGIS und OSRM, Adressen: Nominatim.
3D-Gebäude: basemap.de 3D (LoD2), (c) GeoBasis-DE / BKG, CC BY 4.0, für die Darstellung aufbereitet.


## Dispatch USA

Eigene App nur für die USA (Ordner `us/`): 16 Bereiche vom Fire Department bis zur National Guard, 155 Fahrzeuge, 659 Einsätze, alle 50 Bundesstaaten und Washington, D.C.
Sie nutzt denselben Spielkern wie die deutsche Ausgabe. `python3 us/build.py` baut sie nach `www-us/`, GitHub Actions erzeugt daraus `Dispatch-USA.apk` in den Releases mit dem Tag `us-build-…`.
`python3 us/gen_missions.py` erzeugt die Einsätze neu. Quellen und Lizenzen der 3D-Modelle: [us/CREDITS.md](us/CREDITS.md).
