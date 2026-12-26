# Trouwwebsite Nynke & Wouter

Statische site (HTML/CSS/JS, geen build-stap) met RSVP naar de Google Sheet **RSVP trouwwebsite** (map *bruiloft* in Drive).

- Algemene teksten (verhaal, cadeau, algemene vragen): `js/config.js`
- Stijl: `css/style.css` (kleuren en fonts van de kaart)
- Backend: Apps Script in de sheet (**Extensies > Apps Script**). De code staat niet in deze openbare repo.

## Afscherming

- Elke kaartvariant heeft een eigen wachtwoord, in tab *Wachtwoorden* van de sheet, met de onderdelen en de openingszin van die kaart. Wijzigen kan daar direct.
- De QR-code op de kaart is `https://wouterennynketrouwen.nl/#wachtwoord`. Het deel na `#` gaat niet naar de server. Wie het adres intypt, vult het wachtwoord zelf in; hoofdletters en spaties maken niet uit.
- Zonder geldig wachtwoord geeft de backend niets: geen programma, locaties, contact of namen.
- Naam opzoeken kan alleen met voor- én achternaam, en alleen binnen de eigen kaart.
- Een fout wachtwoord krijgt een korte vertraging, zodat raden geen zin heeft.

## Hoe het werkt

- Gasten zien alleen de onderdelen van hun kaart. Na het opzoeken van hun naam bepaalt tab *Gasten* (kolommen D-F) wat ze zien. Eén antwoord per huishouden; het laatste antwoord telt.
- Niet gevonden? Gasten kunnen het formulier zelf invullen; die regels krijgen "NEE, controleren".
- Tab *Overzicht* telt per onderdeel en toont wie nog niet heeft geantwoord.
- Bij elk antwoord krijg je een mail. Gasten van de lijst die hun mailadres invullen krijgen een bevestiging.

Na een wijziging in de backend: **Implementeren > Implementaties beheren > bewerken > Nieuwe versie**, dan blijft de URL gelijk.

## Na de bruiloft

Zet in `js/config.js` `showPhotos: true` en vul `photosUrl` in (gedeeld Google Foto's-album).

## Live

De site staat sinds 26 december 2026 live op de hoofdpagina. Oude links naar `concept-8b654da4/` sturen door naar de hoofdpagina, inclusief het wachtwoord.
