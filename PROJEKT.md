# Shaper Zeichenprogramm (Origin CAD)

Browser-CAD für den Schreiner, angelehnt an Softtech SPIRIT, mit Export für die Shaper Origin.
Eigenes Projekt (umgezogen aus dem Zuhause-Repository am 22.11.2026).
Live: https://noahfa.github.io/origin-cad/ (installierbar auf iPad/PC, läuft danach auch ohne Internet). Maße in mm.

## Dateien
- `index.html` – Oberfläche und Gestaltung
- `cad.js` – das ganze Programm
- `font.js` – Einstrich-Schrift (Hershey Sans 1-stroke, Hinweis zur Herkunft steht in der Datei)
- `view3d.js`, `vendor/earcut.min.js` (ISC) – 3D-Ansicht (mehrere Betrachter möglich: `CAD3D.create(canvas)`)
- `korpus.js` – Korpusplaner
- `raum.js` – 3D-Modus
- `vendor/clipper.js` – Clipper 6.4.2 (Boost-Lizenz): Versatz und Formen kombinieren
- `sw.js`, `manifest.webmanifest`, Symbole – App-Installation und Offline-Betrieb
- `tests/check.cjs` – Prüfung im echten Browser: `node tests/check.cjs [Foto-Ordner]`

**Bei jeder Änderung** `?v=` in `index.html` und `sw.js` (CACHE und ASSETS) gemeinsam hochzählen.

## Stand: Etappe 1 fertig
- Oberfläche: Menü oben, Werkzeuge links, Eigenschaften + Ebenen rechts, Befehlszeile + Status unten
- Zeichnen: Linie (L), Polylinie (PL), Rechteck (R), Kreis (K), Bogen 3 Punkte (B), Polygon (PG), Langloch (LL)
- Ändern: Verschieben (V), Kopieren (KO), Drehen (D), Spiegeln (SP), Versatz (VS), Abrunden (AR), Fasen (FA), Stutzen (ST), Reihe kopieren (RK), Zerlegen (ZL), Löschen (E)
- Maße: Bemaßung (BM, waagrecht/senkrecht automatisch), ausgerichtet (BA), Abstand messen (MS)
- Eingabe: `x,y`, `@dx,dy`, `@länge<winkel`, Zahl = Länge in Mausrichtung, Rechnen (`720-2*19`)
- Objektfang F3 (End, Mitte, Zentrum, Quadrant, Schnittpunkt), Raster F7, Ortho F8, Rasterfang F9
- Rückgängig/Wiederholen, Rahmenauswahl (links→rechts: ganz drin, rechts→links: berührt)
- Speichern/Öffnen als .json, Autosave im Browser

## Stand: Etappe 2 fertig (22.11.2026)
- **Fräsen je Objekt** (rechts unter „Fräsen“): Frästyp (Außen, Innen, Auf Linie, Tasche, Hilfslinie), Tiefe, Fräser-Ø frei eintippbar; leer = „Fräser-Standard“ der Zeichnung.
  „Automatisch“: geschlossen = Außen, liegt in einer anderen Kontur = Innen, offen = Auf Linie, Ebene „Hilfslinien“ = Hilfslinie.
- **Fräsvorschau F6**: Flächen nach Frästyp eingefärbt, gestrichelt der Weg der Fräsermitte, rot wo Material stehen bleibt (Fräser kommt nicht in die Ecke / passt nicht ins Loch). Warnung dazu auch in den Eigenschaften.
- **Verbinden (VB)**: lose Linien, Bögen und offene Polylinien werden zu Konturen (Toleranz 0,05 mm), Bögen bleiben echte Bögen.
- **Formen kombinieren**: Vereinigen (VE), Abziehen (AB), Schnittmenge (SM). Ergebnis sind Polylinien; Rundungen werden dabei auf 0,01 mm genau in kurze Stücke zerlegt.
- **Bohrbild (BB)**: Lochreihe 32, Topfband Ø35, Dübelbild, Lochkreis – mit Bezugspunkt (Ecke) und relativer Eingabe. Löcher werden als Tasche mit Tiefe angelegt.
- **Text / Gravur (TX)**: Einstrich-Schrift, Umlaute/ß/Ø, als „Auf Linie“ 1 mm tief.
- **App**: installierbar, offline nutzbar; iPad: zwei Finger = Zoom/Verschieben, Punkt wird beim Loslassen gesetzt, Knöpfe „Enter“ und „Esc“ an der Befehlszeile.

## Datenmodell (JSON)
`{ents:[...], layers:[{n,c,v}], cur, nid, def:{tool,depth}}` – Objekte:
- `line {a:[x,y], b}` · `pline {pts:[[x,y]...], closed, rect?, bl?}` · `circle {c, r}`
- `arc {c, r, a0, a1}` (Bogenmaß, gegen Uhrzeigersinn) · `slot {a, b, r}` · `dim {a, b, p, m:'h'|'v'|'al'}`
- `xline {p:[x,y], d:[dx,dy]}` – unendliche Hilfslinie
- `text {p:[x,y], s:'…', h, a}` – p = unten links, h = Höhe der Großbuchstaben, a = Winkel (Bogenmaß)
- `pline.bl`: Wölbung je Segment (wie DXF-„bulge“ = tan(Winkel/4), positiv = gegen Uhrzeigersinn); fehlt = alles gerade
- Jedes Objekt: `id`, `t` (Typ), `ly` (Ebene). Y zeigt nach oben.
- Fräsen (alle freiwillig): `ct` = `outside|inside|online|pocket|guide` (fehlt = Automatik), `cd` = Tiefe, `tool` = Fräser-Ø (fehlen = `def`)

## Stand: Etappe 3 fertig (22.11.2026)
- **SVG für die Origin** (Datei-Menü oder `EX`): Fenster mit Übersicht je Frästyp und Warnungen (offene Konturen, Fräser passt nicht, Ecken), wahlweise nur die Auswahl. Echte Bögen, mm, Shaper-Angaben und Farben je Pfad. Bemaßung und ausgeblendete Ebenen fehlen in der Datei.
- **Öffnen / Dazuladen** von JSON, SVG und DXF (auch per Ziehen aufs Fenster).
  SVG: Pfade, Grundformen, Gruppen mit Verschiebung/Drehung, Einheiten; Kurven werden fein zerlegt, Kreise und Bögen wiedererkannt; Shaper-Angaben werden übernommen. Schrift, Bilder und Verweise werden gemeldet und übersprungen.
  DXF (Textformat): LINE, CIRCLE, ARC, LWPOLYLINE, POLYLINE, ELLIPSE, SPLINE, TEXT/MTEXT, Blöcke (INSERT), Ebenen, Einheit ($INSUNITS). Anderes wird gemeldet.
- **Als DXF speichern** (für SPIRIT und andere CAD-Programme).
- **Vorlagen** (`VO`): mitgelieferte (Topfband mit Dübellöchern, Schrankseite System 32, Griffmulde …) und eigene („Als Vorlage speichern“, liegen im Browser dieses Geräts unter `origincad.tpl`).
- **Skalieren** (`SK`), **Topfband mit Dübellöchern** (Blum 45/9,5 · Hettich/Salice 48/6 · Grass 42/11) im Bohrbild.
- **Abrunden/Fasen** an Rechteck und Polylinie: die Kontur bleibt eine Kontur (wird nicht mehr zerlegt).
- **Bögen wiedererkennen**: nach Vereinigen/Abziehen/Schnittmenge, Versatz und Import werden Rundungen wieder echte Bögen bzw. Kreise.

## Danach ergänzt
- **Winkelfang** (F10, Knopf „WINKEL“ unten, Schritt 90/45/30/15°): Richtung rastet beim Zeichnen ein, grüne Hilfslinie; Länge tippen geht in die gerastete Richtung. Standard an, 45°.

- **Strg + Buchstabe** (Mac/iPad ⌘): L Linie, P Polylinie, R Rechteck, K Kreis, B Bogen, G Text/Gravur, H Bohrbild, V Verschieben, C Kopieren, D Drehen, I Spiegeln, U Abrunden, F Fasen, X Stutzen, M Bemaßung, J Verbinden, E SVG-Export, O Öffnen, S Speichern, 0 Zoom alles. Tabelle `CTRL` in cad.js. Strg+T/N/W/Q sind vom Browser belegt. Getippte Kürzel gehen weiter.
- **Knöpfe Rückgängig/Wiederholen** in der Menüleiste.

- **Zeichenbefehle bleiben aktiv** (L, PL, R, K, B, PG, LL, BM, BA, MS): nach dem Fertigstellen startet derselbe Befehl neu, Esc oder Enter ohne Punkt beendet. Liste `REPEAT` in cad.js.

- **Auswahlmodus** mit Shift+A (oder Pfeil oben in der Werkzeugleiste): beendet den laufenden Befehl, danach Objekte anklicken/Rahmen.

- **Hilfslinien**: Shift+H / F2 / Knopf „HILFSLINIE“ schaltet die aktuelle Ebene zwischen „Hilfslinien“ und der vorigen um. `HL` = unendliche Hilfslinie (Typ `xline {p,d}`, d = Richtung, Länge 1); fangbar, Versatz geht, nicht in SVG, in DXF als XLINE.

- **3D-Ansicht** (F4, Knopf „3D“, `DD`): `build3D()` in cad.js zerlegt die Platte in Schichten je Frästiefe (Außenkonturen minus alle Fräsungen, die mindestens so tief sind), `view3d.js` zeigt sie mit eigenem kleinen WebGL-Betrachter (Dreiecke über `vendor/earcut.min.js`). Plattenstärke `def.thick` (Standard 19). Innen-Ausschnitt mit Tiefe < Stärke = nur Nut in Fräserbreite.

## Korpusplaner (22.11.2026)
Eigener Bereich (Knopf „Korpusplaner“ in der Menüleiste), Datei `korpus.js`. Daten in der Zeichnung unter `S.korpus` (wird mitgespeichert, Rückgängig läuft über das normale Undo).
- **Aufbau:** links Maße, Mitte Vorderansicht (Böden/Mittelwände anklicken, ziehen, löschen, per Knopf dazusetzen), rechts 3D, das mitläuft.
- **Konstruktion (Noahs Vorgaben):** Seiten durchgehend, Boden/Deckel dazwischen · 19 mm · Rückwand 8 mm in Nut 10 tief, 20 von hinten · Türen aufschlagend, 3 mm Fuge rundum · Dübel Ø8, 32 vom Rand, 32er-Raster, 12 tief in der Fläche · Lochreihe Ø5, 37 von vorn/hinten, 13 tief · Topf Ø35 Blum 21,5/100 mit Dübellöchern 45/9,5 und Montageplatten-Löchern · Sockel 100 hoch, 50 zurück.
- **Annahmen von Claude (noch nicht von Noah bestätigt):** Einlegeboden 2 mm schmaler und 10 mm kürzer · Rückwand 1 mm Luft in der Nut · Sockel: 2 Längsblenden + Querstücke.
- **Bodenträger = Häfele „Jimmy“ 282.25.716** (Noah, 22.11.2026): Bohr-Ø 4. Bohrtiefe 10 und Lochmitte 2 mm unter der Boden-Unterkante sind Claudes Annahmen (Datenblatt war nicht abrufbar), im Planer einstellbar (`btD`, `btT`, `btA`). Montageplatten der Topfbänder bleiben Ø5.
- **Systemverbinder = Würth SV 20 E** (Noah, 22.11.2026), zusätzlich zu den Dübeln: Gehäuse Ø20, 14 tief, Mitte 9,5 von der Stirnkante (Werte für 19 mm aus dem Würth-Shop; 16 mm: 12,5/8) in Boden (oben), Deckel (unten) und festen Böden (unten – deren Zeichnung zeigt die Unterseite); Systembolzen in Ø5 der Seite/Mittelwand. Claudes Annahmen: Bolzenloch 13 tief, in Plattenmitte (`svO` = 0), 37 von vorn und hinten, 2 Verbinder je Stoß; Dübel rücken dann auf 101 von vorn/hinten (+ Mitte ab 300). Mittelwand ↔ Boden/Deckel bleibt nur gedübelt. Felder `sv, svT, svX, svO, svB`.
- **Kleiderstange** (`cabs[].ks:[{x,y}]`, y = Stangenmitte; Ø `ksD` = 25): je Fach, Länge = Fachbreite − 4, sitzt in der Mitte der Tiefe. Lagermitte an Seite/Mittelwand nur als Hilfskreuz angezeichnet (Lager-Typ unbekannt). In der Stückliste als „Stange“, ohne SVG.
- **Material:** je Zeile wählbar für Korpus (`matK`), Fronten (`matF`), Rückwand (`matR`) aus der Liste `MATS` in korpus.js (beispielhafte EGGER-Dekore mit ungefähren Bildschirmfarben, '' = neutral). Wirkt auf 3D, Vorderansicht und Stückliste/CSV.
- **Maßketten in der Vorderansicht** (`dims()`), immer sichtbar: Korpusbreiten + Gesamtbreite, Sockel/Korpus/Gesamthöhe, je Fach lichte Breite und lichte Höhen, Stangenhöhe, Frontmaße der Schubkästen, Tiefe im Korpus-Titel.
- **Zuschnittplan** (`nest()`): je Material/Stärke Teile in Streifen auf Rohplatten (`plL` 2800 × `plB` 2070, `kerf` 4, `rand` 10); Länge der Teile läuft in Plattenlänge, gedreht wird nur bei Uni-Dekoren und nur wenn es sonst nicht passt. Kein optimierender Algorithmus (First-Fit nach Höhe sortiert). Fenster mit Platten als Bild, druckbar.
- **Fronten** über `fronts(c,k)`: `n` offen, `l`/`r`/`2` Türen, `s` nur Schubkästen, `ml`/`mr`/`m2` = ein Schubkasten oben (`sfh` Fronthöhe, Standard 140) + Tür(en). Bei `m*` keine Mittelwände, Böden bleiben unter dem Schubkasten.
- **Griffe** (`griff:'n'|'b'`, `grA` Lochabstand 128, `grR` 50 von der Türkante, `grO` 80 von oben bzw. beim Hängeschrank von unten): Bügelgriff, zwei durchgehende Löcher Ø5; Tür senkrecht an der Öffnungsseite, Schubkasten quer mittig.
- **Kantenband** (`kb` mm, 0 = ohne): Fronten rundum, Seiten/Mittelwände/Böden vorn, Schubkastenteile oben. Zuschnittmaß `cW/cH` = Fertigmaß − Kante; Stückliste, CSV und Zuschnittplan rechnen mit dem Zuschnittmaß, Zeichnungen/SVG bleiben Fertigmaß.
- **Höhe über Boden** je Korpus (`zo`, 0 = steht auf Boden/Sockel) für Hängeschränke; Sockel nur unter stehenden Korpussen (`sockelRuns`). **Schranktypen** (`TYPEN`) belegen Maße vor.
- **Schubkästen = Holzschubkasten auf Blum TANDEM 560H** (Noah, 22.11.2026; Maße aus Blum-Unterlagen): Innenbreite = lichte Weite − 42 (Seiten 16 mm → außen LW − 10), Länge = Nennlänge − 10, Einbautiefe ≥ Nennlänge + 3, Boden eingenutet und 13 zurückgesetzt, unten 14 / oben 7 Luft. Claudes Annahmen dabei: Nut 6 tief, Hinterstück steht auf dem Boden (keine Ausklinkung nötig), 9 mm zusätzliche Luft in der Höhe, Hakenbohrung Ø6×10 nur angezeichnet (Lage 7/7 nicht bestätigt), Bohrungen für die Korpusschienen fehlen.
- **Daten:** `{t,rw,nt,na,fuge,sockel,sh,sr,lr,dub,topf,nut,cabs:[{b,h,d,mw:[x],fb:[{x,y}],eb:[{x,y}],front:'n|l|r|2|s',sn,nm,nf,ne}]}` – x/y ab linker unterer Außenecke des Korpus, y = Unterkante des Bodens.
- **Teile:** `parts()` liefert je Platte Maße, Lage im Raum (o,u,v) und Bohrungen/Nuten in Zeichnungs-Koordinaten der Bohrseite (Innenseite). Bohrungen von der anderen Seite (Mittelwand) haben `back:true` und landen auf der Ebene „Rückseite“ (wird nicht gefräst). Stirnkanten-Dübel sind nur als Hilfsstriche angezeichnet.
- **Ausgabe:** Stückliste (Drucken, CSV, CSV für CutList Optimizer – Spalten noch nicht am echten Programm geprüft), SVG je Teil, alle Teile ins Zeichenprogramm.
- **Offen:** Fronten mischen (Tür + Schubkasten in einem Korpus), Griffe, Schubkasten-Bohrbilder für Auszüge, Kantenband-Zugabe, 3D in eigenem Browserfenster (zweiter Bildschirm).

- **Bemaßung erweitert:** `BK` Kettenmaß, `BR` Radius/Durchmesser (`dim {c,r,p,m:'rad'|'dia'}`), **Drucken/PDF** (`PR`, Datei-Menü): `buildPrintSVG()` schwarz auf weiß, A4 eingepasst.

## Oberfläche aufgeräumt (22.11.2026)
- Werkzeugleiste zweispaltig; seltene Befehle (`less:1` in `CMDS`: Polygon, Reihe, Zerlegen, Fasen, Bemaßung ausgerichtet, Messen, Schnittmenge, Export, 3D) nur noch im Menü und per Kürzel.
- Oben rechts die drei Ergebnis-Knöpfe: Fräsvorschau, 3D, SVG für Origin (unter 1180 px Breite stattdessen in der Statusleiste, Klasse `mob`).
- Statusleiste nur Zeichenhilfen, ausgeschrieben (Objektfang, Winkelfang, Nur gerade, Hilfslinien zeichnen, Raster, Rasterfang).
- Rechts: Spickzettel entfernt (steht in F1), Farblegende nur bei eingeschalteter Fräsvorschau. Bedienhinweis auf der Zeichenfläche verschwindet nach der ersten Benutzung.
- Korpusplaner: Korpus-Reiter (1, 2, … + Korpus), aufklappbare Abschnitte (`openSec`); offen sind nur „Korpus“ und „Innenaufteilung“, eingeklappt mit Kurzinfo: Platte und Material, Verbindungen, Beschläge, Sockel.

## 3D-Modus (22.11.2026)
Eigener Bereich (Knopf „3D-Modus“), Datei `raum.js`, Daten in `S.raum = {bodies:[…], nid}`.
- **Körper:** `{id,name,kind:'box'|'ext',L,B,H,poly?,o,u,v,mat}` – Grundfläche lokal X/Y (bei `ext` als `poly {outer,holes}` aus der Zeichnung), Höhe H in Richtung u×v; nur 90°-Lagen. `box(b)` = umschließender Quader im Raum.
- **Anlegen:** Quader über Maße · Kontur aus der Zeichnung hochziehen (`contours()` in cad.js: gewählte oder alle geschlossenen Konturen, Innenkonturen werden Löcher) · Schrank aus dem Korpusplaner holen (als einfache Quader, Bohrungen bleiben im Planer).
- **Bedienung:** anklicken = wählen, gewählten Körper ziehen = in der Ebene verschieben, Shift = Höhe; Einrasten an Flächen anderer Körper und am Boden (`snap`); Pfeiltasten 1 mm (Shift 10), Bild↑/↓ Höhe; drehen in 90°-Schritten; Lage/Maße/Material über Felder.
- **Maße im Bild** (`drawOver`, eigene Zeichenfläche über dem 3D-Bild): Gesamtmaße und Maße des gewählten Körpers.
- **Ausgabe:** Stückliste (größtes Maß = Länge, kleinstes = Stärke; Formteile mit umschließendem Rechteck), Zuschnittplan über `KORPUS.nestOf`, Bild speichern (PNG), Drucken mit Bild.
- **Grundkörper** (`PRIM`, `kind`): `box` Quader, `sph` Kugel, `cyl` Zylinder, `cone` Kegel (`D2` = Ø oben), `tor` Torus (L = Außen-Ø, H = Rohr-Ø), `plane` Ebene (H = 0). Runde Körper als Dreiecksnetz (`trisOf`, im Betrachter `part.tris`).
- **Bedienung wie SketchUp (22.11.2026):** Werkzeugleiste links (`TOOLS`/`GRP`): Auswählen (Leertaste), Radiergummi (E), Farbeimer (B), Rechteck (R), Kreis (C), Drücken/Ziehen (P), Verschieben (M, Pfeiltasten sperren rot/grün/blau, Strg = Kopie), Drehen 90° (Q, Achse mit → ← ↑), Maßband (T), Ansicht drehen (O) / schieben (H), Alles zeigen (Shift+Z). Unten Statuszeile (Hinweis zum nächsten Schritt) und Feld „Maße“ (`#rmvcb`): Zahlen einfach lostippen, Enter übernimmt; Rechteck „600;400“, nach Drücken/Ziehen ändert eine neue Zahl den letzten Zug (`lastPush`). Rechts Fächer: Objektinfo, Materialien (Farbfelder), Einfügen (Grundkörper, Kontur, Schrank), Gliederung. Fangen (`pickPoint`): Ecken (grüner Punkt „Endpunkt“), Flächen, Boden. Achsen rot/grün/blau durch den Nullpunkt. Rechteck/Kreis erzeugen flache Körper (`plane`/`cyl` mit H = 0) auf Boden oder Fläche; Drücken/Ziehen macht daraus Körper, flache Flächen auch nach unten. Mittlere Maustaste dreht die Ansicht, mit Shift schieben.
- **Bewusst nicht:** Körper verschneiden, schräge Drehungen, automatische Verbinder.
- Der 3D-Betrachter (`view3d.js`) hat dafür Haken (`down/move/up/draw`), `project()`, `ray()`, `shot()`.

- **Anlegen an Kante** (`AN`, Ändern): gerade Kante eines Objekts → Zielkante → Abstand (0 = bündig). `edgeAt()` findet die Kante, `alignTo()` dreht um die Kantenmitte (kleinster Winkel, max. ±90°) und schiebt senkrecht auf die Ziellinie; das Objekt bleibt auf seiner Seite. Gewählte Objekte wandern gemeinsam mit.

## Prüfung vom 22.11.2026 (v25, vier Prüf-Agenten) – umgesetzt in v26
- **Sicherheit:** Alles Geladene (Datei, Dazuladen, Vorlagen, Browserspeicher) läuft durch `cleanDoc`/`cleanEnt` (cad.js), `KORPUS.clean`, `RAUM.clean` – nur bekannte Typen, endliche Zahlen bis 1e6, Farben `#rrggbb`, Listen-Werte aus festen Listen. Obergrenze 4000 Punkte je Bogen, DXF-Blöcke höchstens 200 000 Objekte, Autosave erst nach dem Zeichnen. Content-Security-Policy (`script-src 'self'`), Service-Worker-Anmeldung in `start.js`, Schrift IBM Plex im Projekt (`fonts/`, keine Google-Anfragen mehr). `THIRD-PARTY-LICENSES.md`.
- **Gleiche Adresse wie Zuhause (noahfa.github.io):** Browserspeicher und Offline-Speicher werden geteilt. Zuhause löscht seit v58 nur noch eigene Speicher. **Offen, Entscheidung Noah:** eigene Adresse für Origin CAD (z. B. eigene Domain).
- **Fehler behoben:** geschlossene Kontur aus 2 Punkten mit Bogen (`fix2`), „rect“ nach Drehen/Spiegeln/Anlegen (`setAll`), Zerlegen behält Fräsangaben, Strg+Y während eines Befehls, VS-Meldung, DXF mit Kopf ($INSUNITS mm), Block-Ebene 0 erbt, „12,5“ als Kommazahl bei Zahl-Abfragen (Punkte mit `;`), 3D: getippte Zahl ändert nur den unmittelbar letzten Zug, gehaltene Strg-Taste, „600,400“. Korpusplaner: feste Böden beidseits einer Mittelwand → Bohrbild des linken Bodens 16 mm versetzt, Bodenträger weichen anderen Löchern aus, Verteilen bei Schubkasten oben, Mittelwände nie übereinander.

- **Bedienung/Darstellung (v27):** Wahlmöglichkeiten wie [L]ochreihe als Knöpfe neben Enter (`#optbar`); getippte Kürzel starten mitten im Befehl keinen anderen Befehl mehr (nur beim ersten Schritt, `steps`); Rücktaste löscht; „Neu“/„Öffnen“ fragen und nennen Zeichnung, Korpusse und 3D-Körper (`askReplace`, „Vorher speichern“); SVG-Export: „nur Gewählte“ standardmäßig aus, „x von y“, Spalten Tiefe/Fräser, Warnung bei Außenkontur flacher als die Platte (`def.thick`); Anlegen bleibt nach Fehlklick im Schritt; Hilfe in Reitern (Zeichnen · Fräsen & Origin · Korpusplaner · 3D-Modus), F1 und Strg+S auch im Planer und im 3D-Modus; Esc schließt Planer/3D nicht mehr; Begriffe vereinheitlicht („Nur gerade“, „3D-Vorschau“, „Schräg“). Menü- und Statusleiste ohne Überlappung (iPad), mobile Knöpfe inkl. SVG vorn in der Statusleiste, Befehlszeile bricht um, Menüs scrollen, kein Einfrieren bei Höhe 0, größere Tippflächen bei Fingerbedienung, Akzentfarbe mit mehr Kontrast, Korpus-Titel kürzen sich, Zuschnittplan-Schrift nach Plattengröße.

## Nachprüfung vom 22.11.2026 (v27, vier Prüf-Agenten) – umgesetzt in v28
- **Korpusplaner:** Bei Mittelwänden wird das Bohrbild fester Böden in jedem zweiten Fach um 16 mm versetzt (nur wenn im Nachbarfach ein Boden auf fast gleicher Höhe liegt) – so treffen sich die Bohrungen auch bei 2–3 Mittelwänden nie. Bodenträgerlöcher tragen das Merkmal `pin` und weichen jedem Loch der Gegenseite oder derselben Seite um 16/32 mm aus, sonst werden sie weggelassen (auch Ø5/13 wie Montageplatten). Front „Schubkasten oben“ setzt die Mittelwände auf 0 und entfernt doppelte Böden. Geladene Korpuswerte werden auf die Formularbereiche begrenzt (`RNG`). Schranktyp bleibt sichtbar, Innenmaße entfallen, wenn sie sich überlagern würden. Knopf heißt „In die Zeichnung“.
- **Zeichnen:** Stutzen behält Frästyp/Tiefe/Fräser, Kreis stutzen bei Schnittpunkt auf 0°, „@12,5<30“, Hinweis wenn „12,5“ als Punkt gelesen wird, unverständliche Eingabe nennt die Möglichkeiten, Rücktaste löscht nur ohne Tastenwiederholung und nicht direkt nach dem Leeren der Befehlszeile, F1 zeigt „Zeichnen“, Radius-/Durchmesser-Knöpfe, Vorgabe-Knopf markiert (`.def`), Treffbereich mit dem Finger 20 px. Anlegen: nur die getroffene Kante leuchtet, bei 90° bleibt das Teil auf seiner Seite, danach „[A]ndere Seite“. Topfband-Abfrage erklärt „@ = ab Bezugspunkt“.
- **Datei:** Dateien, von denen nichts lesbar ist (z. B. DXF weit über 1 km), ersetzen die Zeichnung nicht mehr; Datei aufs Fenster ziehen lädt dazu, sobald Zeichnung, Planer oder 3D etwas enthalten; alte Dateien werden beim Laden repariert (schiefes „Rechteck“, 2-Punkt-Kontur). SVG-Fenster mit Feld Plattenstärke und Knopf „Außenkonturen auf Stärke + 0,5 mm setzen“. DXF-Kopf jetzt `AC1009` (R12, passt zum Inhalt). „Neu“ sagt „Gelöscht wird“.
- **Sicherheit:** Einstellungen `origincad.ui` geprüft (nur bekannte Schalter, Rasterweite 0,01–10 000), Raster höchstens 3000 Linien, eigene Vorlagen geprüft, höchstens 1000 Ebenen (Zählen über Map/Set), DXF: Blöcke als `Map`, höchstens 100 000 Block-Besuche und 5000 Blöcke, SPLINE Grad ≤ 25, Bogen-Erkennung erst bis 20 000 Punkte; Ids ohne `Math.max(...)` (130 000 Objekte laden).
- **3D-Modus:** Antippen des Maßfelds markiert die Zahl (iPad: Tippen ersetzt statt anhängen), Rechteck „600,40“ = 600 × 40, letzter Zug nur korrigierbar, solange seither nichts geändert wurde (`A.chg`), mehrfach hintereinander; Statuszeile nach Esc beim Maßband.
- **Darstellung:** SVG-Knopf bei 1181–1320 px und 901–980 px, Menüs „Zeichnen“/„Ändern“ am iPad hochkant, Meldungen von Planer/3D als Einblendung unten statt in der Kopfzeile, Planer-Hinweis am Handy aus, Handy quer: Eigenschaften und 3D-Fächer als rechte Spalte, Auswahlfelder mit Beschriftung darüber, Statusleiste schmaler, Rückgängig am Handy immer sichtbar, Dateiname, Kontrast Rot, Ebenenliste und Tippflächen am iPad, Stücklisten und Zuschnittplan am Handy seitlich wischbar, Befehlszeile ohne Leerzeile mit Platzhalter, Hilfe-Reiter bleiben stehen, Begriffe „3D-Vorschau“ und „SVG für Origin“ einheitlich.

## Dritte Prüfung vom 22.11.2026 (v28, vier Prüf-Agenten) – umgesetzt in v29
- **Frästiefe:** Teile aus dem Korpusplaner tragen ihre Plattenstärke (`th`) – Warnung und Knopf im SVG-Fenster rechnen je Teil (Rückwand 8 → 8,5 statt 19,5). Neue Warnung, wenn eine Bohrung/Tasche über die Außenkontur ragt. Topfband-Beispiel passt zur Türkante (`@-21,5;100` bei rechts).
- **Korpusplaner:** „Schubkasten oben“ entfernt doppelte Böden auch ohne Mittelwand (erst nach unten schieben, dann zusammenfassen); Topfbänder weichen festen Böden aus (±45 mm); niedrige Türen: Töpfe näher an die Kanten bzw. einer bei unter 150 mm; gleiche Bodenträgerlöcher werden zusammengelegt statt versetzt; Feld „Mittelwände“ zeigt die tatsächliche Anzahl; Felder rechnen („800-80“); nach „In die Zeichnung“ ist nichts gewählt, Hinweis „Rahmen um ein Teil ziehen“; Korpus-Titel einheitlich; Innenmaße dunkel hinterlegt, senkrechte nur in Fächern ab 44 px; Zuschnitt-Nummern gleich groß.
- **Zeichnen:** „@12,5,30“ wird gemeldet, „2*12,5“ gerechnet, Punkte über 1 km abgelehnt; Anlegen: Zielteil wandert nicht mit, Knopf „Andere Seite“; „Befehl beendet.“ statt „*Abbruch*“; Löschen nennt Strg+Z; „Neu“ beim unveränderten Beispiel ohne Rückfrage; Optionsknöpfe zeigen den Buchstaben, wenn das Wort anders anfängt („Lochkreis (K)“).
- **Sicherheit/Robustheit:** Ebenen-Grenze 1000 auch bei DXF und Dazuladen; automatisches Speichern meldet, wenn die Zeichnung zu groß ist (über 3 Mio. Zeichen wird nicht mehr abgelegt); Wiederherstellen meldet Verworfenes; Bogen-Erkennung nur bis 5000 Punkte; 3D-Formteile höchstens 2000 Löcher / 200 000 Punkte; große Listen ohne `...`-Spread (`replace`, `pushAll`). Dazugeladene Dateien: Hinweis, dass Planer/3D nicht übernommen werden.
- **3D-Modus:** X-Achse sofort rot (drawOver war verschachtelt, `overBusy`), Leerzeichen im Maßfeld, Obergrenze 100 m, Korrektur unter 1 mm wird abgelehnt, Maßzahlen überdecken sich nicht, X/Y/Z-Farben im hellen Modus kräftiger.
- **Darstellung:** Statusleiste springt nicht mehr (Koordinaten ans Ende, am iPad ausgeblendet), „Alles zeigen“ in der Statusleiste (Handy/iPad), Kopfzeilen Planer/3D einzeilig bis 980 px und quer, Handy: kurze Menünamen („Korpus“, „3D“, „Zurück“), Planer am Handy quer dreispaltig, SVG-Fenster: Plattenstärke und Warnung über der Tabelle, Dateiname mit Tooltip, Legende ohne Umbruch, iPad hochkant größere Felder unten, Tippflächen ≥ 40 px.

## Vierte Prüfung vom 22./23.11.2026 (v29, vier Prüf-Agenten) – umgesetzt in v30
- **SVG-Fenster:** keine Fehlwarnungen mehr bei Planer-Teilen – Kreis gilt als „ragt hinaus“ nur, wenn die Mitte außerhalb liegt oder mehr als der halbe Radius übersteht (SV-20-E-Gehäuse sind gewollt am Rand); „Material in Ecken“ zählt nicht, wenn die Ecken außerhalb des Teils liegen (Rückwandnuten). Prüfung mit Umrissrechtecken und Rechengrenze (friert nicht mehr ein). Knopf „n Bohrungen/Linien in den gewählten Teilen mitnehmen“, wenn nur der Umriss gewählt ist.
- **Frästiefe:** `th` (und `src`) bleiben bei Abrunden, Fasen, Stutzen, Zerlegen und Verbinden erhalten.
- **Korpusplaner:** Topfbänder weichen festen Böden aus, ohne auf ein anderes Band zu rutschen (mind. 60 mm); erneutes „In die Zeichnung“ ersetzt die Teile vom letzten Mal (`src:'kp'`); Hilfsstriche fest als Hilfslinie; Griff nur, wenn er auf die Front passt; Bolzenversatz bleibt in der Platte; Zarge mind. 40 statt 60; Felder rechnen (auch Lage, Zuschnitt) und melden Begrenzungen/Unsinn; Vorderansicht mit Platz für die Maßketten.
- **Zeichnen:** jede Änderung wird geprüft (`doCommit`): liegt das Ergebnis über 1 km oder ist ungültig, wird sie zurückgenommen; „12,5-2“ und „12,5+0,5“ in Zahlabfragen; Reihe kopieren höchstens 5000; einheitlich Strichpunkt in den Beispielen; Ziehen aufs unveränderte Beispiel öffnet.
- **Speicher:** automatisch gesichert wird bis 1,5 Mio. Zeichen (Platz für Zuhause); ist es mehr, wird der ältere Stand entfernt und beim nächsten Start gemeldet; eigene Vorlagen höchstens 500 000 Zeichen.
- **3D-Modus:** Maßfeld und Objektinfo rechnen (720-2*19), Unverständliches wird gemeldet; Formteile höchstens 300 Löcher / 50 000 Punkte je Körper / 100 000 insgesamt; Maßzahlen nach den Linien, flache Körper ohne „0“.
- **Darstellung:** 3D am Handy quer wieder groß, Planer am kleinen Handy quer (Werkzeuge in einer wischbaren Zeile), Handy hochkant: „3D“ und „Hilfe“ sichtbar (Wiederholen nur im Menü), iPad hochkant: Werkzeugleiste zweispaltig über die ganze Höhe, Statusleiste zweizeilig, Objektzahl am iPad aus, F4 „Schließen“ rechts, Zuschnitt-Felder am Handy, 3D-Stückliste ohne Umbruch.

## Fünfte Prüfung vom 23.11.2026 (v30, vier Prüf-Agenten) – umgesetzt in v31
- **Prüfung nach Änderungen:** zählt nur *neue* ungültige Objekte (`nBad` vorher/nachher), Wiederholen-Liste bleibt; Abrunden/Fasen und Stutzen laufen über dieselbe Prüfung (`finishCommit`); Abrunden fast paralleler Linien wird abgelehnt („Schnittpunkt zu weit weg“). Anlegen meldet nur, was wirklich geklappt hat.
- **SVG-Fenster:** Topf-Warnung wieder scharf – halber Radius Überstand nur bei Planer-Teilen (`src:'kp'`), sonst höchstens 2,5 mm; unvollständige Prüfung wird gemeldet; Fräsvorschau-Prüfung nur bis 20 000 Punkte; „mitnehmen“ mit Rechengrenze; „Nur gewählte“ und „mitnehmen“ stehen über der Tabelle. Eigenschaften: „Material in Ecken“ wie im SVG-Fenster (Ecken außerhalb der Teile zählen nicht).
- **Planer-Teile:** Kopien (KO, RK, SP …), dazugeladene Dateien und Vorlagen sind keine Planer-Teile mehr (`realize`/`addEnts` ohne `src`); erneutes „In die Zeichnung“ fragt („Ersetzen · Zusätzlich legen · Abbrechen“), wenn die Planer-Teile seither verändert/verschoben wurden (Fingerabdruck `kpSig`); das unveränderte Beispiel wird ersetzt; Formen kombinieren behält `th`/`src`.
- **Geschwindigkeit:** Ebenen-Sichtbarkeit über eine Map (`vis`), Automatik Innen/Außen nur für Objekte ohne festen Frästyp und über ein Gitter statt jeder gegen jeden (`cache`).
- **Speicher:** Speicher voll wird eigens gemeldet; rote Marke „nicht gesichert“ und Rückfrage beim Schließen, bis als Datei gespeichert; Startmeldung einmalig.
- **Korpusplaner:** Strg-Buchstaben gehen nicht mehr an den Browser (Strg+R lädt nicht neu); Meldungen bei Begrenzungen (Lage, Zuschnitt, ganze Zahlen, Mittelwände bei Schubkasten-Fronten), zu niedriges Schubkastenfach wird gemeldet; Bolzenversatz auch bei dünnen Platten richtig; Vorderansicht: Maßstab nie negativ, Handy hochkant größer (Werkzeuge in einer Zeile, 320 px); Maßzahlen nur, wenn Platz ist; Hinweise am Finger-Gerät ohne Maus/Entf.
- **3D-Modus:** Strg+R = Rechteck, Strg+K = Kreis, K und V wie im Zeichnen; „(“ startet das Maßfeld; „7x“ und „600;400;10“ werden gemeldet; Objektinfo meldet Unsinn, Lage höchstens 1 km; höchstens 500 runde Körper; Formteil-Grenzen schon beim Hochziehen, Gekürztes wird gemeldet; Maßzahlen beider Maßkästen zum Schluss; am Finger-Gerät passende Statuszeile.
- **Darstellung:** große iPhones hochkant bekommen nicht mehr die iPad-Regeln, „Hilfe“ bis 480 px sichtbar, leerer 3D-Raum und F4 am Handy quer, Statusleiste am PC bis 1180 px, Ebenennamen quer, Planer quer mit breiterer Mitte.

## STL-Import (v32, 23.11.2026)
- 3D-Modus › Einfügen › „STL-Datei einfügen …“, oder Datei › Öffnen / aufs Fenster ziehen (öffnet den 3D-Modus). Binär- und Text-STL, Maße in mm, bis 20 000 Dreiecke je Modell, 40 000 zusammen. Neuer Körpertyp `mesh` (`b.mesh={v,L0,B0,H0}`, Dreiecke in eigenen Maßen, über L/B/H gestreckt). Drücken/Ziehen geht nicht (Maße in der Objektinfo), nicht im Zuschnittplan.

## Boolesche Operationen im 3D-Modus (v33, 23.11.2026)
- Objektinfo: „Vereinigen …“, „Abziehen …“, „Schnittmenge …“, dann zweiten Körper anklicken (`startBool`/`doBool` in raum.js, Rechnung in `csg.js`, BSP-Verfahren ohne Rekursion). Jeder Körper wird mit `worldTris` zu Dreiecken in Weltkoordinaten (Quader/Zylinder/Formteil über earcut + Seitenflächen). Ergebnis: Körper `mesh` (Freiform), beide Ausgangskörper werden ersetzt. Grenzen: zusammen 12 000 Dreiecke Eingabe, Ergebnis höchstens 20 000, Rechenaufwand begrenzt. Freiform-Körper: nicht im Zuschnittplan, Drücken/Ziehen nur über die Objektinfo.

## In Einzelteile zerlegen (v34, 23.11.2026)
- Objektinfo eines Freiform-Körpers: „In Einzelteile zerlegen“ (`splitSel`): Dreiecke mit gemeinsamen Ecken (auf 0,01 mm) bilden ein Teil; jedes Teil wird ein eigener Körper (`meshFromWorld`), Name „… – Teil n“, nach Größe sortiert, höchstens 500 Teile. Noahs Box mit Einlage → Korpus, Deckel, Einlage, 2 Klötze.

## ZIP und mehrere Dateien (v35, 26.11.2026)
- Datei › Öffnen/Dazuladen und Ziehen aufs Fenster nehmen ZIP-Dateien (eigener Leser `unzip`, gespeichert oder deflate über `DecompressionStream`) und mehrere Dateien auf einmal (`loadMany`). Jede SVG/DXF/JSON kommt auf eine eigene Ebene (Dateiname) und wird nebeneinander gelegt (80 mm Abstand). Grenzen: 200 Einträge, 20 MB je Datei, 60 MB zusammen; `__MACOSX` und andere Dateiarten werden übersprungen.

## Kanten abrunden im 3D-Modus (v36, 26.11.2026)
- Quader: Objektinfo „Kanten oben abrunden, Radius“ + Kanten vorn/hinten/links/rechts (`b.rnd={r,e}`, freiwilliges Feld). Darstellung `roundBoxTris` (Bogen in 16 Stufen, je Stufe ein nach innen versetztes Rechteck), wirkt auch bei Booleschen Operationen und bleibt beim Ändern der Maße erhalten; Radius begrenzt auf Höhe bzw. halbe Breite (`rndR`). Stückliste: „Kanten oben gerundet R …“. Offen: untere Kanten, senkrechte Kanten.

## Speichern unter (v37, 26.11.2026)
- Datei › „Speichern unter …“ (Strg+Shift+S): Chrome/Edge mit Ordnerauswahl (`showSaveFilePicker`), die Datei wird gemerkt (`fileHandle`) und Strg+S schreibt direkt hinein; beim Öffnen/Neu wird sie vergessen. Safari/Firefox/iPad: Fenster `dSaveAs` mit Dateiname und Anleitung, wie der Browser jedes Mal nach dem Ort fragt; Strg+S lädt dort wie bisher direkt herunter.

## Tablett-Funktionen im 3D-Modus (v38, 29.11.2026)
- Quader: `rv` = Ecken-Radius (senkrechte Kanten), kombinierbar mit `rnd` (obere Kanten); `roundBoxTris` mit Rund-Rechteck-Ringen.
- „Aus der Zeichnung fräsen“ (Objektinfo): `A.cutShapes(mode,w,L,B)` in cad.js liefert die Formen (Tasche: geschlossene Konturen vereinigt; Gravur: alle Linien mit Breite w über Clipper-Offset). Bezug = gewählte geschlossene Kontur mit den Körpermaßen, sonst `b.src2d`. Bei Quader/Formteil werden die Fräsungen als `b.cuts=[{d,g,polys}]` gespeichert und über Schichten dargestellt (`cutSections`, wie die 3D-Vorschau; runde Oberkante als feine Stufen) – schnell, Teil bleibt Quader (Stückliste/Zuschnitt). Gravur-Tiefe zählt ab dem Boden der Tasche darunter (`floorAt`). Bei Freiform-Körpern Boolesche Rechnung.
- Hochziehen mit gewähltem Teil, das einen Bezug hat (`src2d`): neue Teile liegen an ihrer Stelle, in einer Tasche auf deren Boden.
- Boolesche Operationen: Bruchstücke gleicher Ebene werden wieder zusammengefasst (`CSG.merge`, Gruppen bis 600 Stück); Grenzen 30 000 Dreiecke Eingabe, 40 000 Ergebnis.
- Materialien ohne EGGER-Nummer: Eiche/Esche/Nussbaum massiv, Wiener Geflecht, Makramee-Garn (`matName` ohne „EGGER“).
- Offen: echtes Geflecht-Muster (nur Farbe), Makramee-Wicklung (nur Zylinder), Fasen/Rundung an Taschenkanten.

## Klappe nach oben (v39, 07.12.2026)
- Front `k` „Klappe nach oben“ und Schranktyp „Oberschrank mit Klappe“ (400 hoch, 350 tief, 1450 über Boden). Noahs Beschlag: **Hettich Lift 90° 80–220 N vernickelt** (Art. 0 010 921): laut Hettich Befestigung in der 32er-Lochreihe, Klappe 200–500 hoch / 300–1000 breit, max. 4,6 kg – Warnung bei Abweichung (Gewicht grob mit 720 kg/m³).
- Bohrbild nach Hettich-Katalog S. 1038 (von Noah, 07.12.2026): Seite 3 × Ø5 bei 37 mm von vorn, 23 / 87 / 119 mm unter dem Deckel; Klappe Schraubpunkte Ø4 (angezeichnet) bei A+26,5 von der Seitenkante und B+33 / B+97 von der Oberkante (A, B = Überstand über Seite/Deckel, B ≤ 16, Warnung); Gewicht mit 700 kg/m³. Klappe zusätzlich mit Topfbändern oben (Hettich-Dübel 48/6) und Montageplatten-Löchern im Deckel (37 mm, ±16) – Annahme, Hettich nennt dazu nur „Topfscharniere“.

## Eine Tür je Fach (v41, 07.12.2026)
- Front `f`: Türen je Fach, geteilt in der Mitte jeder Mittelwand (Fuge beidseits). Erste Tür Band links, alle anderen Band rechts; Montageplatten an der Fläche, an der die Tür angeschlagen ist (Seite oder Mittelwand, `faceL/faceR`), auch beim Ausweichen vor festen Böden. Annahme: mittlere Türen mit Topfbändern halber Kröpfung; Bandseite der mittleren Türen noch nicht wählbar.

## Spiegeln im 3D-Modus (v42, 07.12.2026)
- Objektinfo „Spiegeln“: rote/grüne/blaue Achse durch die Körpermitte, „als Kopie daneben“ (Standard, 50 mm Abstand) oder an Ort und Stelle (`mirrorSel`, `mirrorBody`). Quader/Formteil/Freiform bleiben ihre Art (Formteil- und Fräsungs-Konturen gespiegelt, Rundungs-Kanten getauscht, Freiform-Dreiecke mit umgedrehtem Umlaufsinn); was sich nicht als einfacher Körper spiegeln lässt (Kegel oben/unten, Quader mit Rundung oder Fräsung oben/unten), wird Freiform.

## Ausbauplan (mit Noah, 15.12.2026) – Reihenfolge B → C → D
Erledigt dazu in v43: Außenkonturen der Planer-Teile **Plattenstärke + 0,5 mm** (Entscheidung Noah); **Drucken ohne Pop-up** für Zeichnung, Stückliste, Zuschnittplan und 3D (`printPage` in cad.js: Inhalt in `#printArea`, beim Drucken nur dieser sichtbar – geht am iPad, PC und als App).
Erledigt in v44: **Beschlag-Liste** (8) – `parts(k).hw` (Map Name → {n,note}) zählt Topfbänder (Eck-/Mittelanschlag je nach Platte an Seite oder Mittelwand), Montageplatten, Bodenträger (4 je Einlegeboden), Blum TANDEM-Paare + Kupplungen, Bügelgriffe, Hettich Lift 90° (Satz), Kleiderstangen mit Länge + 2 Lager; Dübel und Systemverbinder werden aus den fertigen Flächenbohrungen gezählt. Tabelle `#kplH` in der Stückliste, im Druck und in der CSV.
Erledigt in v45: **Material-Tabelle** (9) in der Stückliste, im Druck und in der CSV – `matRows(k)`: je Dekor und Stärke Teile, Fläche (Zuschnittmaß) und Kantenband in m mit +10 % Zugabe. Preise/Kosten noch offen (bräuchte Preise je m² und m).
Erledigt in v46: **Hängeschrank über Unterschrank** – freiwilliges Feld `ox` je Korpus (Abstand von links); frei gesetzte Korpusse schieben die Reihe nicht weiter (`cabX`, `rowW`), bekommen keinen Sockel, Maß darunter. Knopf „+ Hängeschrank darüber“ (720 hoch, 320 tief, 1400 über Boden), Formular „Lage“, Warnung bei Überschneidung. **Bandseite je Tür** bei „Eine Tür je Fach“: freiwilliges Feld `fs` ('l'/'r' je Tür).
Erledigt in v47: **Push-to-open** (`k.griff='p'`): keine Griffe, Beschlag-Liste mit Blum TIP-ON für Türen (Adapterplatte, keine Bohrung), Topfbänder ohne Federung, TANDEM 560H TIP-ON + Synchronisation. Offen aus (7): Blum AVENTOS, Hettich Lift Basic, Schubkasten-Innenteilung – Bohrbilder erst mit Herstellerunterlagen.
Erledigt in v48: **Arbeitsplatte** (`k.ap`, `apT` 38, `apU` 20 Überstand vor den Fronten) über zusammenhängenden stehenden Korpussen bis 1000 mm Höhe; **Ausschnitt** je Korpus (`c.aus={typ:'s'|'k',w,d}`, mittig, als Innenkontur ganz durch, Teilefeld `outs`); Arbeitsplatte nicht im Zuschnittplan, aber in Stückliste/Beschlägen. **Ausklinkung Sockelblende** je Korpus (`c.sa={w,h}`, unten mittig, Teilefeld `poly` = eigene Außenkontur).
Erledigt in v49: **Eckschrank als Blindecke** – Fronten `'bl'`/`'br'` (feste Eckblende + Tür mit Band außen), freiwilliges Feld `c.bw` (Blendenbreite, Standard Breite − 450), Schranktyp „Eckschrank (Blindecke)“. L-Form mit gedrehter zweiter Reihe und Dachschräge noch offen.
Erledigt in v50: **Dachschräge** (freiwilliges Feld `c.hh` = Höhe hinten): Seiten und Mittelwände mit schräger Kontur (`poly`), „Deckel (schräg)“ zwischen den Seiten (nur Dübel, keine SV), Rückwand/Nut angepasst, Einlegeböden hinten gekürzt (Warnung), Lochreihe nur unter der Schräge, keine Arbeitsplatte darauf. Nicht mit Klappe. Schräge nach links/rechts (trapezförmige Türen) noch offen.
- **B Korpusplaner:** (5) Eckschrank (L-Form, Blindecke), Dachschräge · (6) Sockelblende mit Ausklinkung, Arbeitsplatte mit Ausschnitt (Spüle, Kochfeld) · (7) weitere Beschläge: Blum AVENTOS, Hettich Lift Basic, Push-to-open, Schubkasten-Innenteilung · (8) Beschlag-Liste zum Bestellen mit Stückzahl · (9) Kantenband in laufenden Metern je Dekor, Kosten je Korpus · dazu: Hängeschrank über Unterschrank, Bandseite der mittleren Türen wählbar.
Erledigt in v51: **Plankopf und Maßstab beim Drucken** – Dialog `dPrint` (Projekt, Kunde, Material, Bemerkung; Papier A4/A3; Maßstab angepasst oder 1:1…1:50, zu großer Maßstab → nächster passender). Plankopf als freiwilliges Feld `kopf:{p,k,m,b}` in der Zeichnung (geprüft in `cleanDoc`).
Erledigt in v52: **Plattenaufteilung für die Origin** – Zuschnittplan „Aufteilen für: Säge / Shaper Origin“ (`k.nestO`): Origin = Fertigmaß, Abstand ≥ Fräser + 4; je Platte Knopf „SVG für die Origin“ (`sheetEnts`: Plattenumriss als Hilfslinie + alle Teile mit Bohrungen, gedreht wo nötig; `xf` aus cad.js exportiert).
Erledigt in v53 (Prüfberichte 15.12.2026): schräger Deckel – Bohrungen/Nut von unten gemessen (`sD`, Stirnkanten-Striche `sDm`); Montageplatten zweier Türen an derselben Mittelwand 48 mm versetzt; Bänder unter der Schräge; Warnungen für Schubkasten/Stange in der Schräge; „+ Hängeschrank darüber“ hängt hinten an (Nummern bleiben), Arbeitsplatte läuft unter frei gesetzten/hängenden Korpussen durch und steht nicht mehr bei den Beschlägen; frei gesetzter stehender Korpus ohne Sockel auf dem Boden; Warnungen fest im Formular (`#kpwarn`) und in der Stückliste (`#kplW`); Koordinaten-Hinweis nur noch bei 12,5-artigen Eingaben; Feldnamen mit mm; Abschnitt-Pfeil im 3D-Fräsen-Unterabschnitt; Ränder der Planer-Ansicht.
- **C Zeichnen & Origin:** (10) Fräsreihenfolge (Taschen vor Außenkontur) und Haltestege · (11) Nesting: Teile auf der Platte anordnen, eine SVG · (12) Bemaßungs-Stile (Kette, Ordinate), Plankopf für den Ausdruck · (13) Ebenen-Vorlagen, eigene Bauteil-Bibliothek (Griffe, Beschläge als Bohrbild).
Erledigt in v54: **Einsenken wie SketchUp** – Rechteck/Kreis auf einem Körper gezeichnet und hineingedrückt (`sinkHost` in `commitPush`): gerader Quader/Formteil von oben → Fräsung `cuts` (bleibt änderbar, „Fräsungen entfernen“); sonst Boolesch abziehen (`doBool`). Test-Zugang `RAUM._push`.
Erledigt in v55: **Fase und Rundung unten** – `rnd.u` (auch untere Kanten), `rnd.f` (Fase statt Rundung), Häkchen „auch unten“ / „Fase statt Rundung“; Fräsen aus der Zeichnung bei Fase/unterer Rundung noch gesperrt. Sicherheit (Prüfbericht): ZIP stückweise entpacken und echte Größe zählen (ZIP-Bombe), Drucktitel nicht doppelt maskiert, gemeinsames Punkte-Budget für 3D-Fräsungen (`gcut`).
Erledigt in v56: **Explosionsansicht** im Korpusplaner-3D – Häkchen „Auseinander“ (`explode` in `model3`: Teile rücken 45 % vom Korpus-Mittelpunkt weg, Fronten 150 mm nach vorn).
Erledigt in v57 (Bedienbarkeit): Abschnitt „Sonderformen“ (Dachschräge, Ausklinkung; klappt von selbst auf, wenn genutzt); Arbeitshöhe „AH“ als Maß links; Ausklinkung in der Vorderansicht; Sprungknöpfe Teile/Material/Beschläge in der Stückliste; Strg+Shift+S = Speichern unter auch im Planer und 3D.
Erledigt in v58: **3D → Zeichnung** – Knopf „In die Zeichnung (für die Origin)“ bei flach liegendem Quader/Formteil (`toDrawing2D`): Außenkontur Stärke + 0,5, Löcher/Durchbrüche innen durch, Fräsungen als Tasche mit Tiefe, Inseln als Hilfslinie, Ebene „Aus 3D“ rechts neben dem Bestehenden.
Erledigt in v59: **Achs-Knöpfe X/Y/Z** in der Statuszeile des 3D-Modus (`#rmax`) – beim Drehen Achse wählen, beim Verschieben Richtung sperren, ohne Pfeiltasten (iPad). Fräsreihenfolge (C10): bleibt wie sie ist – die Reihenfolge in der SVG ist für die Farbdarstellung nötig, die Origin richtet sich nicht danach; Haltestege braucht die Origin nicht (Teil wird mit Klebeband/Schrauben gehalten).
- **D 3D-Modus:** (14) Kanten unten/senkrecht abrunden, Fase · (15) Explosionsansicht, Montage-Reihenfolge · (16) Maserung/Geflecht als Bild · (17) iPad-Knöpfe für Achse/Richtung · (18) 3D-Teile zurück ins Zeichenprogramm.
- **Später (E):** eigene Domain, Projekte in der Cloud, Test an der echten Origin (Testdatei vorbereiten).

Erledigt in v60/v61 (Prüfberichte v60): ZIP liest jede Stelle nur einmal und zählt ungepackte Einträge mit echter Länge; übersprungene große Dateien sperren die folgenden nicht mehr. Einsenken: zu tief gedrückt = Loch durch, getippte Zahl gilt in Zugrichtung, Einsenken an der Seite = ein Rückgängig-Schritt; Fase/„auch unten“/einzelne Kanten bei gefrästen Körpern gesperrt (`rndCutOk`). iPad: neuer Finger setzt Verschieben fort (nach X/Y/Z). Sockel-Ausklinkung: außen 20 mm Steg, aneinanderstoßende werden zusammengefasst. Drucken: `PR` und Strg+P öffnen den Dialog, „Größe“ ohne Bemaßung, Plankopf ohne Rückgängig und nicht mehr am Dateinamen festgeschrieben, Plankopf-Zeile auch auf Stückliste/Zuschnittplan/3D-Druck (`kopfP`, `kopfLine`). Planer: „+ Korpus“ kopiert keinen Eckschrank, Schranktyp entfernt Eckblende, leeres „Höhe hinten“ = gerade, Hinweis wenn die Arbeitsplatte an einer Schräge endet, Schräge-Beschriftung mittig über der Linie, Warnungs-Meldung kurz. Handy/iPad: Statuszeile 3D eigene Zeile, Stückliste ohne Material/Korpus/Bohrungen-Spalten, Zuschnittplan in voller Breite, „Aufteilen für“ oben, im Origin-Modus ohne Sägeblatt, X/Y/Z 44 px. Hilfe auf Stand gebracht.

## Ideen / offen
- Sicherheit langfristig: eigene Adresse (Subdomain) statt noahfa.github.io, weil die Zuhause-App dort ihre Anmeldung speichert; Sicherheitsregel `script-src 'self'` unbedingt beibehalten.
- Aus den Prüfberichten v50 (offen, Geschmack/größer): „Aus der Zeichnung fräsen“ ohne Auswahl = alle Konturen; Klappe + fester Boden nahe oben (Lochüberschneidung).
- Aus den Prüfberichten v60 (offen): um 90° gedrehte flache Platten gelten nicht als flach (`isFlat`); Einsenken vom Taschenboden aus; 3D-Objektinfo aufräumen (Kanten-Häkchen erst ab Maß > 0); Strg-Kürzel im 3D-Modus (Strg+V/D/M); 3D → Zeichnung: Meldung „Konturen“ statt „Linien“, Doppelte verhindern; Bohrbild „0,0“ als Ø ohne Meldung; gleiche Topfmitte mehrfach ohne Warnung; Kundenname liegt in .json und Browserspeicher (Noah Bescheid sagen).
- iPad: Bildschirmtastatur nach getippter Eingabe offen lassen (nicht prüfbar ohne iPad).
- SVG-Fenster: statt Häkchen zwei Knöpfe „Alles speichern“ / „Nur Gewählte“ (Geschmackssache).
- Eigener Speicher: Origin CAD und Zuhause teilen sich den Browserspeicher (siehe eigene Adresse).

## Ideen / offen (älter)
- Eigene Adresse (Domain) für Origin CAD – siehe Prüfung.
- Hängeschrank über einem Unterschrank platzieren (Korpusse liegen bisher nur nebeneinander).
- Weitere Punkte aus der Prüfung zu Bedienung und Darstellung siehe unten bzw. nächste Etappe.
- An der echten Origin prüfen: Wird die SVG mit Frästyp, Tiefe und Fräser-Ø richtig erkannt?
- Stutzen zerlegt Polylinien noch in Einzelstücke (danach `VB`)
- Eigene Vorlagen zwischen Geräten austauschen (bisher: Zeichnung als .json speichern und „Dazuladen“)

## Shaper-SVG-Format (so wird ausgegeben)
- Namespace im `<svg>`: `xmlns:shaper="http://www.shapertools.com/namespaces/shaper"`
- Pro Pfad: `shaper:cutType="outside|inside|online|pocket|guide"`, `shaper:cutDepth="6mm"`,
  `shaper:toolDia="6mm"`, `shaper:cutOffset="0mm"`
- Farbcodierung zusätzlich: Außen = schwarz gefüllt, Innen = weiß gefüllt + schwarzer Rand,
  Auf Linie = nur Linie, Tasche = grau, Hilfslinie = blau
- Maßeinheit im SVG in mm angeben (width/height mit "mm", viewBox passend), Y-Achse umdrehen
