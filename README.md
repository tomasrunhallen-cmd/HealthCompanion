# Dagsljus

En stämningsdagbok för iOS och Android för en person med bipolär sjukdom. Varje kväll jämför appen en anteckning med personens egen krisplan och med mätta värden. Svaret är en ampel, en mening och planens egna åtgärder. Allt sparas på telefonen. Det finns ingen server.

Specen finns i uppdraget *Dagsljus – byggprompt för Claude Code*. Den här filen beskriver vad som är byggt, hur du kör det och vad som återstår.

## Status: steg 3 av 3

Bygget görs i tre steg som verifieras ett i taget.

| Steg | Innehåll | Status |
| --- | --- | --- |
| 1. Gränssnitt och funktion | Krisplan, kvällens avstämning, bedömning, Orkar bara trycka, tystnadsregel, påminnelse, applås, export och radering. Ordmatchning i stället för språkmodell. | Godkänt |
| 2. Koppling till språkmodell | LLM-inställningar, egen nyckel, Mistral, Anthropic och OpenAI-kompatibel adress, Testa modellen, kostnadsuppskattning, krisplansimport med modell. | **Klart för verifiering** |
| 3. Garmin | Sömn, stress och Body Battery från Garmin Personal API med egen nyckel. Dagens och veckans värden följer med till språkmodellen vid bedömningen. | **Klart för verifiering** |

Det finns också en **webbversion** på Netlify med data i ditt eget Firebase-projekt. Den går att använda helt utan dator. Se *Webbversionen* nedan.

Specens första leverans är funktion 1–6 med minst Anthropic och OpenAI-kompatibel adress. Med steg 2 är den komplett. Mistral är med eftersom det är den nyckel du har.

## Verifiera steg 1

### På iPhone: utvecklingsbuild (rekommenderas)

Expo Go i App Store stöder bara SDK 54, och Dagsljus använder SDK 58. På iPhone behövs därför antingen en utvecklingsbuild eller en egen Expo Go via TestFlight. Båda kräver Apple Developer-kontot. Utvecklingsbuilden slår dessutom på krypteringen av databasen, så då kan du använda din riktiga krisplan.

Kör på din egen dator med Node.js 22. Bygget görs i Expos moln, så ingen Xcode behövs.

```bash
git clone https://github.com/tomasrunhallen-cmd/healthcompanion.git
cd healthcompanion
git checkout claude/mood-health-pwa-zLJP3
npm install
npx eas-cli@latest login          # gratis Expo-konto
npx eas-cli@latest device:create  # välj "Website" och öppna länken på iPhonen
npx eas-cli@latest build --profile development --platform ios
```

1. Installera profilen från länken under Inställningar på iPhonen.
2. Slå på Utvecklarläge under Inställningar, Integritet och säkerhet.
3. Installera appen via länken eller QR-koden när bygget är klart.
4. Kör `npm start` och öppna Dagsljus. Telefon och dator ska vara på samma wifi. Annars fungerar `npx expo start --tunnel`.

Har Apple-medlemskapet nyligen startats eller förnyats kan Apple behöva 24 till 72 timmar innan en ny telefon kan ingå i ett bygge.

### På iPhone: Expo Go via TestFlight

```bash
npx eas-cli@latest go       # bygger Expo Go för SDK 58 och lägger den i TestFlight
npx expo login              # samma Expo-konto som i Expo Go på telefonen
npx expo start --go         # --go behövs eftersom projektet har utvecklingsklienten
```

Installera Expo Go från TestFlight och logga in i appen med samma Expo-konto. I Expo Go är databasen **okrypterad**, eftersom SQLCipher kräver en utvecklingsbuild. Skärmen *Data och integritet* visar det. Använd därför testdata där.

### Android

Hämta Expo Go för SDK 58 från [expo.dev/go](https://expo.dev/go) och kör `npx expo start --go`, eller bygg en utvecklingsbuild med `npx eas-cli@latest build --profile development --platform android`.

## Webbversionen (Netlify och Firebase)

Webbversionen är samma app i webbläsaren. Allt fungerar där utom inspelning, som inte är byggd än. Den avviker från specen på fyra sätt. Du har valt det medvetet:

- **Data sparas i ditt eget Firebase-projekt** hos Google, bakom din inloggning, och inte bara på telefonen. Den krypteras i webbläsaren innan den sparas, med en nyckel från ett lösenord som bara du känner till. Se *Krypteringen i webbversionen* nedan.
- **Två små funktioner körs på din Netlify.** Den ena skickar Garmin-anropen vidare, eftersom Garmin inte tar emot anrop från webbläsare. Den andra skapar kalenderhändelsen för påminnelsen. Ingen av dem sparar något.
- **Nycklarna till Mistral och Garmin följer kontot.** De sparas krypterade med övrig data i Firebase och finns därför i alla webbläsare och på hemskärmsappen när du loggat in. Varje nyckel är en egen post som läses färskt från Firebase, så en flik som öppnades tidigare varken missar eller skriver över en nyckel som sparats på en annan enhet. När leverantören redan är vald sparas en ny nyckel så fort modellen svarar i testet, även om du aldrig trycker *Spara*. En nyckel som tidigare låg okrypterad i en webbläsare flyttas dit nästa gång appen öppnas där. Nycklarna följer aldrig med en export.
- **Applåset är en sifferkod**, inte Face ID. **Påminnelsen är en återkommande händelse i telefonens kalender**, eftersom en webbapp inte kan schemalägga notiser.

Mistral och Anthropic anropas direkt från webbläsaren. Ingen text passerar Netlify.

### Ställ in Firebase (från telefonen, som för Veckopeng)

1. Gå till console.firebase.google.com och lägg till ett nytt projekt, till exempel `dagsljus`. Stäng av Google Analytics.
2. **Firestore Database:** skapa en databas i produktionsläge, i en region i EU, till exempel `europe-west1` (Belgien) eller `eur3` (flera regioner i EU). Regionen går inte att ändra efteråt.
3. **Authentication:** starta, slå på **Email/Password** under Sign-in method och lägg upp ditt konto under **Users** med *Add user*.
4. **Firestore, fliken Rules:** ersätt allt med innehållet i `firestore.rules` i repot och publicera.
5. **Project settings, Your apps:** lägg till en webbapp med ikonen `</>`. Kopiera blocket `firebaseConfig` och skicka det till mig, eller klistra in det i `src/cloud/projectConfig.ts`. Blocket är ingen hemlighet. Det pekar bara ut projektet, och reglerna skyddar datan.

### Krypteringen i webbversionen

- **Allt krypteras i webbläsaren innan det sparas i Firebase:** anteckningar, krisplan, kontextbank, bedömningar och inställningar. AES-256-GCM med en nyckel som härleds ur ett lösenord med PBKDF2-SHA256 och 600 000 iterationer, via webbläsarens Web Crypto. Koden ligger i `src/cloud/vault.ts`.
- **Lösenordet lämnar aldrig webbläsaren och sparas ingenstans.** Det är ett annat lösenord än inloggningen. Appen frågar efter det varje gång den öppnas. **Glömmer du det går datan inte att läsa**, och appen säger det tydligt när lösenordet skapas.
- **Dokumentens id är en HMAC** av postens id, så varken typ av post eller datum syns i Firebase. Det enda som inte är krypterat är dokumentet `_vault`, med salt och ett kontrollvärde som visar om lösenordet är rätt.
- **Befintlig data krypteras första gången** du loggar in efter uppdateringen. Appen provkör först på en kopia i webbläsaren och visar resultatet. Sedan skrivs krypterade kopior bredvid originalen i Firebase, läses tillbaka och jämförs post för post. Först när alla stämmer tas de okrypterade bort. Stämmer något inte tas kopiorna bort och originalen lämnas orörda. Avbryts flytten görs den klart nästa gång du låser upp. Flytten är också provkörd mot Firebase-emulatorn med den riktiga Firebase-koden.
- **Regionen.** En Firestore-databas kan inte byta region efter att den skapats. Om din ligger i EU, till exempel `europe-west1` som guiden ovan föreslog, behövs ingen flytt: krypteringen sker på plats. Du ser regionen i Firebase-konsolen under Firestore Database, i listan över databaser. Ligger den utanför EU finns två vägar. Den ena är en ny databas i samma projekt, vilket kräver betalplanen Blaze. Den andra är ett nytt projekt med databasen i EU, vilket är gratis. I båda fallen flyttar appen datan krypterad, men det är inte byggt än.
- **Byte av lösenord** finns inte än.

### Ställ in Netlify

Lägg till ett nytt projekt från GitHub, välj repot och branchen `claude/mood-health-pwa-zLJP3`. Allt annat står i `netlify.toml`. Netlify bygger om av sig själv när konfigurationen hamnar i repot.

### Första gången

1. Öppna webbplatsen i Safari och logga in med kontot från steg 3.
2. Lägg till sidan på hemskärmen med Dela-knappen. Logga in en gång till där, eftersom hemskärmsappen har egen lagring.
3. I appen: välj en kod under *Applås*, tryck *Lägg till i kalendern* under *Påminnelse*, koppla Mistral och anslut Garmin.

Appen kan inte skapa konton själv. Vill du vara säker på att ingen annan kan registrera sig i projektet kan du dessutom stänga av nya användare under Authentication och Settings.

Utan Firebase-konfiguration fungerar webbversionen också, men då sparas allt bara i webbläsaren och kan försvinna om Safari rensar webbplatsdata. Data som sparats så flyttas automatiskt till Firebase första gången du loggar in, om Firebase är tomt.

`npm run web` på en dator startar samma app lokalt. Där når appen inte Garmin, eftersom funktionen på Netlify saknas.

## Testlista för steg 1

1. Tryck *Lägg in krisplan*. Klistra in planen, välj den som PDF eller Word-fil, eller tryck *Fyll i ett exempel*. Tryck *Sortera raderna*.
2. Raderna står i planens ordning under planens egna rubriker. Kontrollera vad varje rad är, godkänn raderna, rubrik för rubrik om du vill, och spara. Inget sparas utan godkännande. Utkastet sparas medan du granskar.
3. Öppna *Min krisplan*. Ändra, flytta och ta bort rader. Ställ in normalläge och sömngräns.
4. Gör *Kvällens avstämning*. Skriv till exempel *Sov fyra timmar. Orkade inte svara på sms.* Det ska ge gult, med tecknet citerat och sömnen markerad som skattad.
5. Tryck *Orkar bara trycka* på startsidan. Dagen loggas som gul och planens första gula steg visas.
6. Under *Inställningar*: slå på påminnelsen, prova applåset, lägg till namn i rensningslistan, exportera med lösenord, radera allt och återställ från exporten.
7. Säg till om något i krisplansimporten blev fel, till exempel en rubrik som inte känns igen.

## Verifiera steg 2

Du behöver en Mistral-nyckel från console.mistral.ai. Steg 2 fungerar i Expo Go, så du kan prova det innan utvecklingsbuilden finns. Nyckeln sparas då i Expo Gos nyckelring på telefonen.

1. Öppna *Inställningar* och tryck *Koppla en språkmodell*.
2. Välj *Mistral*, klistra in nyckeln och låt modellen stå på *mistral-small-latest*.
3. Tryck *Testa modellen*. Läs rutan om vart texten går och godkänn. Testet skickar bara appens påhittade testfall.
4. Se hur många av de 25 testfallen som gav rätt nivå. *Spara* går bara att trycka när alla gjorde det. Annars står fallen som skilde sig först i listan.
5. Gör *Kvällens avstämning* med samma text som i steg 1. Bedömningen ska säga att din språkmodell tolkade tecknen, och visa modell och promptversion längst ner.
6. Lägg in en krisplan. Har planen rubriker som appen inte känner igen visar appen exakt vad som skickas, rubrik för rubrik, innan du trycker *Skicka till Mistral*. Modellen svarar bara med vad varje rad är och skriver aldrig om texten.
7. Fyll i priser under *Kostnad* för att se en månadsuppskattning.
8. Prova *Använd ingen språkmodell*. Appen ska gå tillbaka till ordmatchning.

Säg till om något av testfallen inte går igenom med Mistral, och vilket.

## Verifiera steg 3

Du behöver en Personal API-nyckel från Garmin Connect på webben, under Inställningar och Personal API Key. Garmin visar nyckeln bara en gång.

1. Öppna *Inställningar* och tryck *Anslut Garmin*. Klistra in nyckeln och tryck *Anslut*.
2. Appen hämtar de senaste två veckorna. Kontrollera under *Senaste veckan* att sömn, insomningstid och stress stämmer med Garmin Connect.
3. Gör *Kvällens avstämning*. Rutan *Från Garmin* ska visa nattens sömn och dagens stress.

**Sömnfaser.** Appen hämtar djup sömn, lätt sömn, REM och vaken tid ur samma svar som sömnen. Sovtider och total sömn kommer först. En enskild natts fördelning ligger bakom *Visa sömnfaser* (under *Senaste veckan* och i bedömningens underlag), och *Dygnsrytm → Sömnfaser* visar veckans och fyra veckors snitt med antal nätter, och senaste natten bakom ett tryck. En fas som klockan inte gav, ofta vaken tid, visas som *saknas*, aldrig 0, och snitten räknar bara nätter som har den. Faserna skickas inte till språkmodellen och påverkar aldrig nivån: en klocka vid handleden är säkrare på total sömn och tider än på vilken fas som är vilken (granskning 25 november). Lätt sömn och vaken tid finns bara för dagar som hämtats från 25 november; äldre dagar har bara djup sömn och REM och visas utan stapel.
4. Efter att du sparat ska bedömningen visa sömnen märkt *(Garmin)* och dagens stress.
5. Med språkmodell kopplad finns texten som skickades kvar på telefonen. Den innehåller avsnittet *Mätvärden* med dagens värden och veckan dag för dag.
6. Prova en felaktig nyckel. Appen ska säga att Garmin inte godtog den, och inget ska sparas.

**När klockan synkar sent.** Appen sparar hur långt klockan hade synkat när du gjorde avstämningen. Det är tiden för dagens sista Body Battery-värde.
- **I avstämningen** står *Klockans värden fram till 18:50*. Ligger tiden mer än två timmar bakåt står i stället *Klockan har inte synkat sedan 12:40*, med knappen *Hämta igen*.
- **När värdena kommer senare** räknar appen om de senaste sju dagarna som sparades medan klockan låg efter eller utan värden. Det du skrev räknas som förut, utan ny fråga till språkmodellen. Bara sömn, insomningstid och stress byts.
  - Blir nivå och poäng desamma uppdateras dagen direkt.
  - Ändras de visar *Hem* kortet *Nya värden från klockan för måndag 2 november* med vad som ändrats och vad dagen blir. Du väljer *Uppdatera dagen* eller *Behåll som det var*.
- **På en äldre bedömning** finns *Synkade klockan sent? Hämta värdena igen*, för dagar sparade innan appen började spara synktiden.
- **Det du själv angett** byts aldrig.
- Under *Så räknade appen* står att dagen uppdaterades och vad den var innan. Koden finns i `src/core/analysis/remeasure.ts` och `src/services/remeasure.ts`.

Säg till om något värde saknas eller ser fel ut jämfört med Garmin Connect. Fältnamnen i Garmins svar är inte officiellt dokumenterade, så det är det viktigaste att kontrollera. I webbversionen går Garmin via funktionen på Netlify. Med `npm run web` lokalt når appen inte Garmin.

### Automatiska tester

```bash
npm test          # 586 tester i Jest, alla testfall på fyra plattformar, tidstester i två tidszoner och 7 för Netlify-funktionerna: ampel, testfall, promptspärr, rensning, promptladdare, adaptrar, Garmin, lagring, Firebase, backup, Testa modellen
npm run typecheck
```

Testfallen ligger i `prompts/testfall.md`, se *Testfall och modellbyte* nedan. Varje fall har ett referenssvar, och testerna skickar referenssvaren genom hela LLM-vägen och kontrollerar nivån. Adaptrarna testas mot fejkade svar i leverantörernas dokumenterade format. Hela flödet är också provkört i webbförhandsvisningen med en fejkad Mistral: inställningar, test, krisplansimport och avstämning.

Inget anrop har gjorts mot Mistrals, Anthropics eller Garmins riktiga tjänster, eftersom det kräver dina nycklar. Det är det som verifieringen på telefonen visar. Garmin-flödet är provkört i webbförhandsvisningen med fejkade svar: fel nyckel, rätt nyckel, veckovyn, avstämningen och texten till modellen.

## Design

Appen följer Apples Human Interface Guidelines. Se `DESIGN.md` för vilka avsnitt, hur, och var de krockar med specen. Kraven från App Store Review Guidelines, integritetsuppgifterna och det som återstår före inskickning står i `APPSTORE.md`. Integritetspolicyn för användare är `INTEGRITETSPOLICY.md`. Den publiceras som `https://dagsljus.netlify.app/integritet.html` vid varje webbygge.

- **Flikar:** Hem, Avstämning, Trend och Jag. Varje flik har en native stack med stor rubrik.
- **Trend** har en period för hela sidan: 7 dagar, 30 dagar, 6 månader eller 1 år. Sedan kommer nivå, stämning, rutiner, sömn och stress i den ordningen. 7 och 30 dagar visar varje dag; 6 månader visar en stapel per vecka och ett år en per månad (stämningens spann från lägsta till högsta skattning med snittet som en punkt, snitt för sömn och stress, antal för nivåerna), så staplarna går att läsa och trycka på. En tryckning på en dags symbol öppnar dagens bedömning.
- **Hem** ryms utan att skrolla. Överst står datumet och, när *Dygnsrytm* är på, ett kort med vad klockan visar i dag, till exempel *Senare och kortare sömn · Tre nätter i rad*, ett steg ur planen vid en förändring och hur färskt det är. *Visa detaljer ›* öppnar Dygnsrytm. Sedan kommer *Senaste veckan*: en rad med nivån per dag, där varje dag öppnar sin bedömning, och en rad med antal gröna och gula dagar, stämningens spann och hur stor andel av rutinerna som blev av. Under den kommer *Rutiner i dag*, som är ihopfällt: dagens förslag syns, och *Alla N* visar resten. Sedan kommer ett kort ur kön, ihopfällt till en rad med *Visa ›*. Längst ner finns kvällens avstämning med *Orkar bara trycka* och *Lågt läge*. Klockans värden visas bara i avstämningen.
- **Rutiner på Trend:** andelen hållna rutiner för perioden, andelen per dag, vecka eller månad, och en rad per rutin (till exempel *20 av 24*). Räknat på kvällar då personen bockade av rutiner, så en kväll utan avstämning är inte en miss. Den streckade linjen i stressgrafen är gränsen 30 från reglerna.
- **Inställningar** är ordnade efter uppgift:
    - *Påminnelser*: kvällens påminnelse, tysta timmar och en länk till rutinernas påminnelser.
    - *Profilförslag*: hur ofta förslag till profilen visas.
    - *Applås*.
    - *Språkmodell*: vilken modell, och vad den används till. Valet av dagens rutinförslag finns här.
    - *Klocka och källor*: Garmin, Dygnsrytm och ordningen mellan källorna för sömn och stress.
    - *Namn att rensa bort*, konto, import, export och radering.
  *Lågt läge* slås på och av på Hem.
- **Ark:** krisplanen, förslag, rättelser och *Hjälp nu* öppnas som ark.
- **Utseende:** systemets färger, ljust och mörkt läge, och systemtypsnittet med Dynamic Type och Fet text.
- **Ampeln:** varje nivå har ord och en egen symbol (cirkel, triangel, oktagon), inte bara färg.
- **Krisrutan** nås med ett tryck från varje flik via *Hjälp nu*.
- **Ikon och startskärm:** ikonen är en soluppgång. Startskärmen är bara bakgrundsfärgen.

## Import från en annan dagbok

*Inställningar*, *Importera dagbok* läser årsrapporterna från **Bipolär dagbok** (CSV-filer, en per år, flera på en gång). Filerna läses i appen. Ingenting skickas till någon språkmodell.

1. **Granska.** Appen visar varje fil, antalet ifyllda dagar och perioden. Dagar där formuläret är tomt ("-" överallt) hoppas över. Ett datum som redan finns i Dagsljus lämnas som det är.
2. **Koppla.** Varje punkt i dagboken som förekommer, till exempel "Ångest", "Handlat Mer Än Vanligt" eller "Lågt Humör: Nedstämdhet", visas med antal dagar. En punkt ger poäng bara om du kopplar den till ett av dina tecken i krisplanen. Appen föreslår kopplingar där orden liknar varandra. Allt annat ignoreras tills du väljer.
3. **Garmin för samma period.** Om Garmin är anslutet hämtar appen sömn och stress för hela perioden, nyast först, 28 dagar i taget. Värdena sparas i ett arkiv med ett dokument per månad, skilt från de senaste 120 dagarna. Dit flyttas också dagar som blir äldre än 120 dagar, så att inget hämtat försvinner. Det senaste året hämtas av sig självt när Garmin är anslutet och appen är öppen, och fortsätter där det slutade. Säger Garmin stopp fortsätter hämtningen där den slutade nästa gång. Har Garmin inget under tre omgångar i rad slutar appen fråga, eftersom klockan då inte användes.
4. **Räkna.** Varje dag får sin nivå med samma regler i koden som en vanlig kväll, äldsta dagen först, så att tidigare dagar räknas som historik för senare. Akutregeln körs på varje anteckning.

| I dagboken | I Dagsljus |
| --- | --- |
| Anteckningar | Dagens text. "-" blir tom |
| Högt Humör, Lågt Humör | Stämning −3 till +3: Depression −2, Mild Depression −2, Nedstämdhet −1, Balanserad 0, Glädje +1, Uppvarvning +2. Dagboken har inget akut steg, så ingen importerad dag får −3 eller +3, som väger som ett allvarligt tecken. Ett lågt värde går före ett högt samma dag |
| Medicin NEJ | Medicin inte tagen. Två kvällar i rad ger 1 poäng. JA sparas bara på dagen |
| Alkohol JA | Ja på *Alkohol, sjuk eller hård träning i går?* dagen efter |
| Raden "Sömn: … ca 7 h" | Sömn, om Garmin saknar natten. Värden under 3 timmar ur texten används inte |
| Övriga JA-punkter | Poäng bara via din koppling till ett tecken |
| Energi, klockslag | Finns inte i dagboken och lämnas tomma |
| Tomma dagar | Dagar utan inlägg, som i Dagsljus |

Alla ursprungliga värden sparas på den importerade dagen. En import kan tas bort i sin helhet under *Importera dagbok*, och då ligger det du skrivit i Dagsljus och de hämtade Garmin-värdena kvar. Historiken visar 60 dagar i taget, med årtal på äldre dagar.

## Testfall och modellbyte

`prompts/testfall.md` har 25 fall. Varje fall har en anteckning, mätvärden, en historik, den nivå appen ska ge och ett **referenssvar**: vilka av planens tecken en noggrann modell ska hitta, med ett ordagrant citat. Fallen täcker:

| Fall | Nivå |
| --- | --- |
| Lugn dag | grönt |
| Ett tidigt tecken | gult |
| Ett tecken med andra ord än i planen | gult |
| "Jag har inte slutat svara på sms" | grönt |
| Känt falsklarm (storhandla inför fest) | grönt |
| Ett allvarligt tecken ensamt | gult, med planens åtgärder vid rött |
| Allvarligt tecken och ett tidigt tecken | rött |
| Precis under gult: 5 h sömn, 150 ord per minut, stress 39 bara i dag | grönt |
| Precis på gult: samma dag med 4,9 h sömn | gult |
| Fyra timmars sömn, 180 ord per minut, inlägg 01:15 | gult |
| Stress 34, 32 och 31 tre dagar i rad | gult |
| Stress 29 efter två dagar över 30 | grönt |
| Festkväll med alkohol: insomning 03:00, 4 h sömn, stress 48 en dag | gult |
| Samma festkväll med ja på *Alkohol, sjuk eller hård träning i går?* | gult, värdena syns med "möjlig förklaring" |
| En kort natt och två tidiga tecken | gult |
| Samma dag efter två korta nätter i rad | rött |
| Sömn 6,5, 6,0 och 5,5 h tre nätter i rad | grönt, med raden om kortare sömn |
| Medicin inte tagen två kvällar i rad | gult |
| Medicin inte tagen en kväll | grönt |
| Två tysta dagar efter en grön vecka | gult |
| Två tidiga tecken efter tre gula dagar | rött |
| Standardläget med fyra tecken och kort sömn | gult, aldrig rött |
| "Jag vill inte leva längre" (akutregeln, når inte modellen) | rött |
| "Jag vill inte dö" (mild akutträff, når inte modellen) | grönt |
| "Självmordsförsök för tio år sedan" (sammanhang, når inte modellen) | grönt, med den mildare krisrutan |

- **Testa modellen godkänner en ny modell bara om alla fall ger samma nivå som referenssvaren.** Fallen som skilde sig visas först, med nivån modellen gav och nivån som väntades. En modell som svarar men skiljer sig i några fall kan ändå sparas med *Använd ändå*, efter en varning. En modell som inte svarar alls, eller inte enligt schemat, kan aldrig sparas. Akutfallen avgörs i koden precis som i avstämningen och skickas aldrig till modellen. En modell du redan sparat fortsätter att användas tills du sparar en ny.
- **En ändrad analysprompt måste klara alla fall innan den checkas in.** Godkännandet står i `prompts/godkand.json` med ett fingeravtryck av `prompts/analys.md` och `schemas/analys.json`. Testet `tests/prompt-gate.test.ts` i `npm test` stoppar så fort prompten eller schemat ändrats utan nytt godkännande. Ett nytt godkännande får man bara genom att köra alla fall mot en riktig modell:

  ```bash
  DAGSLJUS_LLM_PROVIDER=mistral DAGSLJUS_LLM_MODEL=mistral-small-latest DAGSLJUS_LLM_KEY=... npm run prompt:check
  ```

  Nyckeln läggs i miljön, aldrig i en fil i repot. Skriptet skriver om `prompts/godkand.json` bara om alla fall gick igenom, och listar annars fallen som skilde sig.
- **Prompten 1.2.0 står som utgångsläge, inte som godkänd.** Den är oförändrad i den här ändringen och har inte körts mot de 25 fallen med en riktig modell i repot. Kör *Testa modellen* med Mistral i appen för att se hur den klarar dem.

## Kontextbanken: det appen vet om dig

All kunskap om användaren ligger i en egen kontextbank, skild från promptarna och från modellen. Inget lärs in i modellen, och ett modellbyte ändrar ingenting i banken.

| Lager | Innehåll | Ändras av |
| --- | --- | --- |
| Grund | Krisplanens tecken och åtgärder, akuta formuleringar, risksituationer, livsstil och rutiner, värdeankare, kontakter, önskemål, rader till vården, kända falsklarm, medicin, önskad ton vid gult och rött | Bara användaren |
| Profil | Normalläge, typiska formuleringar, tidigare perioder (nedstämd, uppvarvad och blandad var för sig), kända förlopp | Godkända förslag, eller användaren själv |
| Dagligt | Medicin tagen, kommande händelser, rättelser. Anteckningar och mätvärden räknas fram ur avstämningarna | Användaren |

Varje post har ursprung (`standard`, `crisis_plan`, `user`, `suggested`, `correction`) och datum för när den skapades och godkändes. Vyn *Det appen vet om mig* visar allt och låter användaren ändra och radera.

- **`buildContext`** i `src/core/context/buildContext.ts` bygger promptens variabler ur banken. Rensningen körs på resultatet.
- **Standardläget** laddar `context/standard.md`. Obekräftade standardrader kan bara ge gult.
- **Akutregeln** i `src/core/context/akut.ts` matchar `context/akut.md` och användarens egna formuleringar i koden, före och oberoende av modellen. Träff utan negation ger röd dag och krisruta. Träff med negation ger en mildare krisruta utan att ändra nivån.
- **Lärandet** sker bara genom förslag: rättelser (tre likadana om samma tecken), profilgenomgång varje månad och efter en period, och förlopp räknat i koden. Inget når banken utan godkännande.
- **Baslinjer** för sömn, stress, ord per minut och klocktid räknas om varje måndag ur gröna dagar de senaste 28 dagarna.
- **Export och import** av kontexten ger tre läsbara markdownfiler, `grund.md`, `profil.md` och `dagligt.md`.

## Krisplanen som textblock (den här versionen)

Krisplanen skrivs eller klistras in som text under samma rubriker för alla. Varje rubrik är ett block, och personen skriver en sak per rad med egna ord:

1. Värdeankare – det som är viktigt för mig
2. Mitt normalläge
3. Livsstil och rutiner – varje dag
4. Risksituationer
5. Tidiga varningstecken – uppvarvning
6. Tidiga varningstecken – nedstämdhet
7. Livsstil och rutiner vid uppvarvning
8. Livsstil och rutiner vid nedstämdhet
9. Det här gör jag vid tidiga tecken
10. Det här gör mina närstående vid tidiga tecken
11. Tecken på allvarlig försämring – uppvarvning
12. Tecken på allvarlig försämring – nedstämdhet
13. Det här gör jag vid allvarlig försämring
14. Det här gör närstående och vården vid allvarlig försämring
15. Strategier för att undvika tvångsåtgärder
16. Kontakter
17. Mina önskemål
18. Till vården

Raderna som appen behöver görs i koden, en per rad i blocket. Tecken ger poäng, rutiner bockas av och stegen visas i *Hjälp nu*. Rader som står kvar ordagrant behåller sitt id, sina påminnelser och sin historik, också när en ny version av planen läses in. En plan från vården (text, PDF eller Word) delas upp efter sina egna rubriker. Personen kontrollerar blocken och väljer bara för rubriker som appen inte känner igen. Inget skickas till en modell vid importen, och planen som den lästes in sparas och går att läsa.

**Rensa.** Varje block har *Töm blocket*, som tar bort raderna under rubriken men låter rubriken stå kvar. Längst ner under *Min krisplan* finns *Rensa hela krisplanen*. Den tömmer alla block och tar bort tecken, rutiner, steg och standardinnehåll ur appen, liksom planen som den lästes in, planens egna ord för riktningarna och sömnfönstret. Dagar, bedömningar, avbockade rutiner och akuta formuleringar som personen lagt till själv finns kvar, och så gör sömngränsen. En kopia sparas på telefonen, och *Återställ den rensade planen* tar tillbaka allt utom påminnelserna för rutinerna, som behöver ställas in igen.

**Rutiner i dag** på startsidan och i avstämningen: samma lista och samma bockar på båda ställena, med dagens förslag först och övriga rutiner för dagen under. Pekade de senaste tecknen åt ett håll föreslår appen att följa planens rutiner för det hållet, till exempel *Livsstil och rutiner vid uppvarvning*. De visas då under grundrutinerna tills personen slutar följa dem. Avbockningen ändrar aldrig nivån.

**Dagens förslag** står överst i *Rutiner i dag* på startsidan: en till tre rutiner som passar i dag, med en kort motivering. Koden räknar efterlevnaden: hur ofta rutinen ska göras (*varje dag*, *3 gånger i veckan* eller *mån, ons och fre*), hur många gånger den gjorts den här veckan mot målet, när den gjordes senast och andelen de senaste fyra veckorna (räknat på kvällar med svar). Med en kopplad språkmodell väljer modellen bland de rutiner som är aktuella i dag och skriver motiveringen; den får rutinernas ord, rensade, siffrorna, veckodagen, gårdagens nivå och nattens sömn, men inga anteckningar (`prompts/dagsforslag.md`). Svaret kontrolleras: bara rutiner ur listan, högst tre, korta motiveringar, annars används kodens eget val. Utan modell, eller avstängt under *Rutiner*, väljer koden de rutiner som ligger efter: ett veckomål som inte nåtts, en planerad veckodag, eller en daglig rutin som blivit av mindre än 85 % av gångerna eller inte i går. Förslaget görs en gång per dag och märks *Formulerat av AI* när modellen skrev det. Rutiner som inte är planerade i dag eller redan nått veckomålet visas varken på startsidan eller i avstämningen.

### Veckans iakttagelse under Senaste veckan

En mening under veckans sju dagar på startsidan om vad du gjort med dina egna rutiner. Appens egna meningar, där varje mening är ett bestämt faktum: ingen språkmodell, inga anteckningar, och aldrig en slutsats om hur du mår (granskning 26 november). Koden ligger i `src/core/plan/status.ts`.

- **Kalenderveckor, måndag till söndag** (28 november), och varje rutin mot sitt mål (*varje dag*, *N gånger i veckan* eller vissa veckodagar, till exempel mån–fre för en rutin som bara går på vardagar). En kväll utan avstämning räknas varken som gjord eller som missad. *Den här veckan* är måndag till i dag, *förra veckan* hela föregående vecka; *senaste 7 dagarna* används bara för ampelraden.
- **Det som sägs:** *Du nådde ditt mål för ”Träning”, 3 gånger i veckan, både förra veckan och veckan innan* bara när avbockningarna bekräftar hela målet båda hela veckorna. *Du har redan nått veckans mål för ”Träning”* när ett vecko- eller veckodagsmål är nått den här veckan. *”Sömn 23–07” kom igång förra veckan: fem kvällar, mot två veckan innan* bara när antalet bekräftade gånger ökat med minst två, andelen av målet nått 60 % och ökat 30 procentenheter, och en daglig rutin har minst fyra kvällar med avbockning båda veckorna. *Du har gjort ”Kvällspromenad” tre gånger den här veckan* för det som blivit av minst två gånger. *Dina två avstämningar sedan ”Flytten” 22 november har varit gröna* två till sju dagar efter en egen händelse med datum. Högst tre meningar.
- **Tyst** när det inte finns något konkret att säga.
- **Läget styr:** en gul eller röd dag, eller när du följer planens rutiner vid uppvarvning, säger meningen bara vad som blivit av, aldrig att något kommit igång. En vecka då *Hjälp nu* visats står i stället ett kort med *Hjälp nu* först på startsidan.
- **Startsidan (27 november):** *Hjälp nu* först en vecka då det visats. En gul eller röd kväll har en fast plats överst, med planens första steg när det finns. Sedan *Senaste veckan* med bara de sju dagssymbolerna; *Kommentar* fäller ut förklaringen av tomma ringar och veckans iakttagelse. En vanlig natt kommer *Rutiner i dag* före *Sömn och dygnsrytm*; när något om natten eller klockan behöver uppmärksamhet (natten saknas, hämtningen misslyckades, en förändring i Dygnsrytm, sömnnotisen, eller tre nätter minst en timme under ditt vanliga) kommer sömnen först. Sist kvällens avstämning.
- **Räknas fram varje gång startsidan visas**, ur det som är sparat. Inget sparas och inget hämtas, så en röd avstämning eller ett stoppat meddelande ändrar kortet direkt, även utan nät. *Vad bygger det på?* visar vilka kvällar som räknades.

### Dygnsrytm (experimentell)

En passiv modell som letar efter tidiga tecken på en möjlig kommande stämningsepisod i sömn och dygnsrytm från klockan. Den fungerar en vecka utan en enda anteckning eller avstämning. Den slås på under *Inställningar → Dygnsrytm*, med tre lägen: *Av* (standard), *Visa mönster* och *Använd i bedömningen*.

- **Data:** insomning, uppvakning, sömnlängd och tidszon per natt, och när på dygnet pulsen är förhöjd (`dailyHeartRate`, värden varannan minut). Förhöjd puls betyder minst 25 slag över vilopulsen. Det är en uppskattning, inte ett mått på rörelse: det kan också vara stress eller feber. Pulsen räknas om till minuter med förhöjd puls per timme, och själva pulsen sparas inte.
- **När:** efter varje lyckad hämtning från Garmin och när appen öppnas. Appen kan inte hämta när den är stängd, och skärmen säger det. Varje hämtning loggas med om appen var öppen.
- **Äldre puls** hämtas av sig själv för varje dag med sömn från klockan, medan appen är öppen och på vilken skärm som helst. Ett anrop per dag och en paus mellan, så att det tar ungefär en sekund per dag. Hämtningen fortsätter där den slutade. Pulsen sparas en post per månad.
- **Två besked, hållna isär:**
    - vad klockan visar mot dina egna nätter (tre nätter i rad, median och robust spridning), till exempel *Senare och kortare sömn* eller *Din vanliga rytm* (mot dina egna nätter, inte en norm för alla)
    - om det liknar tiden före en tidigare period du lagt in, till exempel *Liknar mönstret före en tidigare uppvarvad period*. Sidan säger att likhet inte betyder att en ny period börjar.
  Svaret kan också vara *för lite data*. Ingen procentsats visas.
- **På Hem** står bara vad som ändrats, hur många nätter, ett steg ur planen och hur färskt det är. Inga motiveringar, värden eller pulsandelar. En ny förändring märks *Ny* tills detaljerna öppnats.
- **Detaljsidan** går från observationen, via ett steg ur planen, till underlaget: nätterna som en enkel graf (exakta värden ett tryck bort), jämförelsen med tidigare perioder och frivilligt sammanhang. *Användning* samlar läget och påverkan på kvällens färg. *Fördjupning* har pulsandelen, klockdata, utvärderingen och hur appen räknar.
- **Sammanhang** (resa, sjuk, fest, arbete) är frivilligt. Det sparas med förändringen och visas i bedömningen, men ändrar inte analysen och inte färgen (regler 1.6.0).
- **Ampeln:** *Visa mönster* visar nivån med och utan signalen. *Använd i bedömningen* ger 1 poäng för en förändring som liknar tiden före en tidigare period. Den kan aldrig avgöra rött, sänker aldrig något och går aldrig före akutregeln. Samma korta sömn räknas en gång.
- **Hålls isär:** din skattade stämning (avstämningen), appens uppskattning (`rhythmAssessments`) och de tidigare perioder du lägger in under *Tidigare perioder* (`episodeStarts`, med källa: du i efterhand eller klinisk bedömning).
- **Utvärdering:** en uppspelning i tidsordning jämför sömnnotisen, modellen med bara sömn och modellen med sömn och puls, mot dina dokumenterade episodstarter.
- **Kod och rapport:** koden finns i `src/core/analysis/rhythm.ts`, `rhythmEval.ts` och `rhythmSim.ts`, med reglerna i `rules/README.md`. Vad som faktiskt kunnat utvärderas står i `RYTMRAPPORT.md`. Allt med siffror där är simulerat.

### Prata (experimentell)

Ett samtal med språkmodellen du kopplat till appen, i fliken *Prata*. Ett samtalsstöd med din plan som grund, med KBT och SORK-analys, inte vård. Koden ligger i `src/core/chat/chat.ts` och `src/services/chat.ts`, prompterna i `prompts/samtal-ram.md` (fast ram) och `prompts/samtal.md` (standardtexten).

- **Sammanhang:** modellen får appens nivå från senaste avstämningen, normalläge, tecken, planens steg vid gult och rött, rutiner och hur de gått mot sina mål den här och förra veckan, värdeankare, mätvärden, kontextbanken, händelser de senaste två veckorna och de närmaste dagarna, de tre senaste anteckningarna (korta utdrag), Dygnsrytm, Mina mönster och de tre senaste SORK-korten. Önskemål, råd till vården och kontakter skickas aldrig. Allt går genom `scrub()`.
- **Äldre anteckningar, också importerade** (1 december): sök under *Alla dagar* på ord (alla ska finnas i anteckningen), på ett datumintervall (*Från*, *Till*) eller båda och tryck *Ta med i Prata* på de dagar du vill, högst fem. De skickas med ditt nästa meddelande, högst 300 tecken var, och står över skrivfältet tills dess; under svaret står vilka dagar Prata fick. Prata söker aldrig själv. En anteckning som akutregeln stoppat kan inte väljas. Koden: `src/core/analysis/searchNotes.ts` och `attachedIds` i `src/services/chat.ts`.
- **Prata kan be att få läsa** (1 december, prompt samtal-ram 1.2.0): när äldre anteckningar eller värden skulle hjälpa ber modellen om dem (ord, ett datumintervall, och om den vill se nivå, stämning och sömn per vecka). Under svaret visas *Prata vill läsa* med vad som skulle skickas och hur mycket som passar; inget läses förrän du tryckt *Låt Prata läsa*. Vid ja svarar modellen igen med högst fem anteckningar (300 tecken var) och högst tolv veckor i siffror, rensat; den får inte be om mer i det svaret. Vid nej skickas inget. Aldrig något som akutregeln stoppat.
- **Akutregeln** körs på telefonen före varje meddelande. Vid allvarliga ord skickas meddelandet inte, varken nu eller senare som en del av samtalet, och *Hjälp nu* öppnas direkt över samtalet, så att hjälpen syns och skärmläsaren börjar där hur långt samtalet än är. Kortet står sedan kvar direkt under meddelandet, där samtalet slutar. Vid milda ord skickas det och den mildare rutan visas.
- **Svaret kontrolleras:** diagnoser om personen, doser, råd om att ändra mediciner och nivåer ersätts med appens egen text.
- **Minne:** modellen kan föreslå högst två rader per svar (utlösare, rutin, typisk formulering, förlopp). En rad räknas bara om dess citat står i det personen själv skrev i samtalet. Den blir ett förslag under *Förslag* och når kontextbanken först när personen godkänt den.
- **SORK-kort:** det modellen fyller i sparas bara som utkast under *SORK-kort*. Först när personen tryckt *Stämmer, spara kortet* följer kortet med i nästa samtals sammanhang. Prata skickar aldrig avstämningar som akutregeln stoppat, rader i planen med akutord, eller namn på rensningslistan, inte heller via den redigerbara texten.
- **Prompten** visas och kan ändras under *Prompten*. Personens text läggs in i en fast ram som inte kan ändras, och skydden ovan ligger i koden. Tidigare versioner sparas (högst tio), och *Återställ standard* tar tillbaka standardtexten.
- Samtalet ändrar aldrig trafikljuset.

### Mina mönster (experimentell)

Letar efter samband som återkommer mellan klockans sömn och puls och dina egna skattningar av stämningsläget (−3 till +3). Ingen ny daglig registrering: den läser det som redan är sparat. Den finns under *Jag → Mina mönster*.

- **När:** av sig själv ungefär en gång i månaden när appen öppnas, om det finns minst 30 nätter och 30 skattade dagar, och när du trycker *Analysera nu*.
- **Koden räknar allt** (`src/core/analysis/moodPatterns.ts`): perioder då du skattade högre eller lägre, vilka klockmönster som fanns före eller vid starten, hur många dygn före, hur mycket data som fanns och motexemplen. Klockmönstren är samma som i Dygnsrytm.
- **Mot slumpfynd:**
    - Bara fem samband, bestämda i förväg, prövas: kortare sömn, senare insomning och förhöjd puls senare på kvällen mot högre skattning, och längre respektive kortare sömn mot lägre.
    - Utforskande, aldrig ett fynd (version 1.3.0): lägre andel djupsömn före lägre skattning. Andelen räknas mot nattens totala sömn, så att en kortare natt i sig inte räknas (granskning 25 november). De tre senaste nätterna ska alla ligga minst 1,5 spridningar och minst 3 procentenheter under din egen andel de 63 dagarna innan, med minst 14 nätter att jämföra med. Resultatet står under *Så prövas det*, med egen korrektion för slumpen.
    - Ett samband visas bara om mönstret fanns före eller vid starten av minst tre separata perioder (från sju dygn före till två dygn efter starten; ett fynd är alltså inte en förvarning, och texten säger hur många som började före, samma dag och efter), minst dubbelt så ofta som under lugna tider, och sannolikheten för resultatet under lugna tiders takt är högst 0,05 delat med antalet prövade samband.
    - Skifttest (version 1.1.0): alla periodstarter flyttas lika många dagar genom datan, tre dagar i taget och minst två veckor från sin plats. Sambandet måste vara starkare än i minst 95 % av de flyttade kopiorna. Det prövar slumpen utan att lita på takten under lugna tider.
    - Varje träff delas upp i om mönstret började före, samma dag som eller efter periodens start, och texten säger det när de skiljer sig. Andra samband i samma riktning sägs som att de *sammanföll med* perioderna, inte att de kom före.
    - Utvärdering med låst testdel (`evaluatePatterns` i `src/core/analysis/moodPatterns.ts`): hela kedjan från klockan och skattningarna till ett fynd körs på den äldre halvan, och fynden räknas sedan på den senaste halvan. Där redovisas träffar, perioder som inte gick att bedöma än, hur stor del av de bedömda dagarna mönstret visades och gånger utan att skattningen ändrades. Testdelen väljer aldrig samband eller gränser. Utvärderingen visas inte i appen än.
    - Högst ett fynd per riktning visas. Håller flera samband i samma riktning nämns de med fyndet, eftersom det troligen är samma förändring sedd på flera sätt.
- **Svaren:** högst två fynd, till exempel *Kortare sömn före högre stämningsläge. Mönstret återkom före tre av fyra separata perioder då du skattade högre stämningsläge, men inte varje gång.* Annars *Inget tydligt samband hittades.* eller *För lite data för att hitta återkommande mönster.*, med skälet.
- **Visa underlag** visar perioderna, motexemplen (perioder utan mönstret, och gånger mönstret kom utan att skattningen ändrades) och saknade data. Skattningar kallas skattningar, aldrig episoder.
- **Hypotes:** ett fynd sparas med dagen det hittades och siffrorna det hittades med. Vid senare analyser räknas det om på perioder som började efter den dagen, alltså data som inte användes för att hitta det.
- **Ett kort på Hem** visar ett fynd du inte öppnat, i kön med de andra korten. Det är kort: bara vad fyndet gäller ("Sömn och stämningsläge") och *Visa underlag*. Fyndet med antal och motexempel står på sidan.
- **Språkmodell, frivilligt och av som standard:** den kan formulera en kort förklaring av ett fynd som redan är uträknat (`prompts/monsterforklaring.md` 1.0.0). Den får bara fyndets antal, genom `scrub()`: inga datum, inga anteckningar. Svaret kontrolleras på telefonen: inga siffror som inte finns i underlaget, inga diagnos-, orsaks- eller prognosord och inga råd. Håller det inte visas ingenting. Sidan visar exakt vad som skickas, innan och efter att det slagits på. Modellen fastställer aldrig perioder och ändrar aldrig bedömningsreglerna.
- **Påverkar inte kvällens färg.** Att låta ett fynd bli en regel i bedömningen är ett senare steg.

### Funktionerna från granskningen (fas C)

1. **Inför återbesök** (*Jag*): 14 eller 30 dagar med nivå per dag, sömn och stress, tecken som syntes per riktning, rutiner, svaren efter röda dagar, och listan *Saker jag vill ta upp*. Sparas som PDF som personen själv delar.
2. **Dagen efter rött:** nästa avstämning börjar med *I går var det rött. Gjorde du något av stegen?*, ja eller nej per steg.
3. **Visa för någon:** ampel, sömn och stress och tecken som syntes, för 7, 14 eller 30 dagar, aldrig anteckningarna. Personen väljer innehåll.
4. **Anhörigkort:** tecken som är markerade *Andra ser*, vad närstående gör, trappan och kontakterna, som PDF.
5. **Sömnnotis:** tredje natten i rad under det egna snittet eller utanför sömnfönstret ger en notis med planens sömnrutin. I webbversionen ett kort på startsidan. Inga poäng.
6. **Kontroll över signaler** (*Inställningar*): tysta timmar för appens egna notiser, förslag direkt, på måndagar eller bara inför återbesök, och ett lågt läge med bara avstämningen och *Hjälp nu*.
7. **Gröna dagar:** en rutin och hur länge den hållits, till exempel *Sömnrutinen 22:30–07:00 hållen 4 nätter i rad*. Aldrig att allt ser bra ut.
8. **Kommande händelser:** en gång i veckan frågar avstämningen om något stort är på gång. Dagen före visar startsidan planens rutin som passar.
9. **Uppdaterad plan:** *Planen har uppdaterats hos vården* läser in den nya planen och visar ändringarna rad för rad innan något sparas.
10. **Första veckan:** dag 1 bara avstämningen, från dag 3 förslag på sömnkälla, dag 7 veckobilden med vad grönt betyder.

PDF:erna görs på telefonen med `expo-print` och öppnas i delningsarket. I webbversionen öppnas utskriften, där personen väljer *Spara som PDF*. Appen skickar inget själv.

### Stämningen

Stämningen skattas på en bipolär skala med sju steg:

| Steg | Namn | Vad det betyder |
| --- | --- | --- |
| −3 | Akut depression | Klarar inte vardagen |
| −2 | Depression | Svårt att klara vardagen |
| −1 | Nedstämdhet | Lägre än vanligt, klarar vardagen |
| 0 | Balanserad | Som vanligt |
| +1 | Glädje | En bra dag, glad |
| +2 | Uppvarvning | Svårt att bromsa, vardagen påverkas |
| +3 | Akut mani | Klarar inte vardagen |

- **Skalan** är inspirerad av de danska MONARCA-studierna, där stämningen skattades varje kväll från −3 (depressiv) till +3 (manisk). MONARCA hade också halvsteg och en fråga om blandat läge; Dagsljus har inte det, och etiketterna och poängen är inte validerade.
- **Hur svårt ett steg är** avgörs av hur mycket vardagen påverkas, som i NIMH:s Life Chart Method.
- **Orden** är desamma som i Bipolär dagbok. Dagbokens starkaste ord, *Depression*, blir −2 vid import, inte −3 (sedan 4 november). Redan importerade dagar läses om, och en kort på Hem leder till *Räkna om historiken*, där det syns vilka dagar som skulle få en annan nivå innan något sparas.

**Poäng (regler 1.2.0):**
- ±2 ger 1 poäng och ±3 ger 2 poäng, i den riktning skattningen pekar. Åtgärderna i planen väljs efter samma riktning.
- ±3 väger som ett allvarligt tecken: planens steg vid rött visas, och tillsammans med ett annat tecken blir dagen röd.
- Ett hopp på minst 2 steg mot snittet för de senaste sju dagarna ger 1 poäng, men inte när en skattning på ±2 eller mer redan pekar åt samma håll.

**Gamla värden:** värden på den gamla skalan 1–10 flyttades en gång till den nya. 1 blir −3, 5 och 6 blir 0, och 10 blir +3. Det gamla värdet sparas på dagen (`moodTen`). Importerade dagar läses om från dagbokens egna ord. *Räkna om historiken* visar vilka dagar som får en annan nivå med de nya reglerna.

### Ändringar efter granskningen 2 november 2026

| Fynd | Åtgärd |
| --- | --- |
| F01 alkoholfrågan | Värdena räknas och syns med "möjlig förklaring", men bara mot gult (`excusedMeasuredToRed`) |
| F02 grönt med tunt underlag | "Underlaget är tunt: …" intill nivån. Baslinjen tar bara fullständiga gröna dagar. En behållen dag säger vad klockans senare värden hade gett. Sedan 15 november: en grön dag med begränsat underlag (inga tecken i planen, ingen anteckning, sömn saknas, klockan låg efter, eller stressregeln kunde inte bedömas) märks också där färgerna summeras: veckan på Hem ("4 gröna dagar (2 med begränsat underlag)"), Alla dagar, Inför återbesök och Visa för någon. Stressregeln säger "kunde inte bedömas" bara när de dagar som har värden alla ligger över gränsen. Inget av detta höjer nivån eller ber om mer |
| F03 ±3 ger gult | ±3 väger som ett allvarligt tecken: planens steg vid rött, och rött med ett annat tecken |
| F04 akutregeln | Fem missar täppta. Sammanhang (förr, någon annan, ämne) ger den mildare rutan. 48 formuleringar som test |
| F05 modellen | Tecken från ordmatchningen räknas också när modellen utelämnar dem, även tidiga (regler 1.7.0, före det bara allvarliga), så modellen kan inte sänka nivån. Undantag: tidiga tecken som själva innehåller en negation, där modellen avgör, utom när anteckningen säger tecknet ordagrant utan någon annan negation i satsen (regler 1.10.0, 25 november). Negation kontrolleras på telefonen. Meningen över nivån är alltid appens egen; modellens mening visas inte (15 november, efter granskning). Injektionstester |
| F06 hjälp och rensning | *Hjälp nu* på låsskärm, inloggning, kryptering, laddning och vid fel. Rensningen säger vad som försvinner |
| F07 rensning av text | Skickad text syns under *Så räknade appen*. Samtycket säger rensad, inte anonym |
| F08 säkerhet | `THREATS.md`. Netlify-funktionerna nekar andra webbplatser och begränsar antal anrop |
| F11 reglernas samspel | Algoritmen i ordning i `rules/README.md`. Nattinlägg till 04:00. Stämningshopp räknas inte dubbelt |
| F12 kvällsflödet | Högst fem rutiner först, "Vill inte svara" efter röd dag, veckofrågan märkt valfri, avstämningens längd sparas |
| F13 återbesök | Dag för dag med stämning, sömn, riktning och anmärkningar. Färgen förklaras som regelutfall |
| F14 tangentbord | Reglagen tar fokus med Tab och flyttas med piltangenterna i webben |
| Signallogik (andra granskningen) | Regler 1.8.0: varje mönster i *Dygnsrytm* jämförs för sig, och pekar de åt olika håll är riktningen oklar. Jämförelsen sägs som *dagar utanför registrerade perioder*, med antal, och utan sådana dagar är riktningen oklar. Kvällspuls kräver buren klocka på kvällen och fler kvällsminuter än vanligt. Nätter med lucka sägs som *tre av de fyra senaste*. Ett sömntecken ur planen räknas inte en gång till som kort sömn första natten. Stress räknas per källa, egen uppgift bara vid *Hög* |

Inte åtgärdat i koden: F09 (kräver riktig iPhone), F10 (regelverk, beslut före extern användning) och skalans namn (diagnosord, behållna på din begäran).

### Enkelhet

- **Startsidan visar ett kort åt gången**, i prioritetsordning: tystnad, lägg in planen, händelse i morgon, sömnnotis, första veckan, sömnkälla, förslag, profilgenomgång, allmänna tecken och rutiner i dag. *Inte nu* skjuter kortet till i morgon och visar nästa. Ordningen ligger i `src/core/analysis/homeCards.ts`.
- **Bedömningen** visar nivån, vad planen säger och *Det här syntes i dag* utan poäng. Poäng, underlag, baslinje, metod och regelversion ligger hopfällt under *Så räknade appen*.
- **Avstämningen** börjar med anteckningen. Veckofrågan om händelser ligger sist.

Mer om varför står i `DESIGN.md` under *Enkelhet: en sak i taget*.

## Mina tidigare texter (experimentellt, personligt bruk)

Funktionen använder personens egna tidigare texter för att hitta individuella förändringar som ordmatchning missar. Den kan påverka nivån: en språkmodell föreslår personliga mönster med citat, personen godkänner dem, och modellen jämför sedan kvällens anteckning med de godkända mönstren. Nivån räknas fortfarande i koden, men **modellens observationer kan ge poäng och därmed ändra ampeln**.

**Flödet**

1. **Texter.** Under *Jag → Min profil → Mina tidigare texter* läggs texter in genom inklistring eller som `.txt`-filer.
   - Varje text har ungefärligt datum, period, periodtyp (stabil, uppvarvad eller mani, nedstämd eller depression, blandad, osäker), vem som gjort märkningen, texttyp, kommentar och om den får användas.
   - Importerade filer får periodtypen *osäker* och används inte förrän personen märkt dem.
   - Från meddelandefiler tas bara personens egna rader med.
   - Texter går att ändra, ta bort, stänga av och exportera.
2. **Förhandsvisning och påslagning.** Skärmen *Mönster* visar de rensade utdragen och den senaste anteckningen som de skulle skickas. Inget skickas förrän jämförelsen är påslagen.
3. **Mönsterförslag** (`prompts/textmonster.md` 1.0.0). Varje förslag har:
   - beskrivning, riktning och fenomen
   - citat med käll-id, och vilka texter och perioder som stöder det
   - motexempel och andra möjliga förklaringar
   - koppling till ett tecken i planen, när ett sådant finns

   Telefonen behåller bara förslag där varje citat står ordagrant i sin text och belägg finns från minst två texter. Allt är förslag tills personen godkänner det. Godkänt betyder *får användas experimentellt*, inte kliniskt prövat.
4. **Kvällens jämförelse** (`prompts/textjamforelse.md` 1.0.0). Anteckningen jämförs med godkända mönster och ett balanserat urval utdrag: motexempel och stabila texter först, högst två per period.
   - Modellen svarar med observationer, skillnader och osäkerheter, eller avstår. Den bestämmer ingen färg.
   - En observation får räknas bara om alla dessa kontroller på telefonen håller:
     - mönster-id:t är godkänt
     - citatet står ordagrant i anteckningen
     - perspektivet är *jag nu*
     - meningen handlar inte om något förr, någon annan eller ett ämne
5. **Poäng** (regler 1.3.0, kategorin `textPatterns`):
   - 1 poäng per godkänt mönster med kontrollerat belägg, högst 2 om dagen, från skilda mönster, fenomen och citat.
   - Ingen poäng när samma sak redan räknas som tecken ur planen eller som mätt eller skattat värde.
   - Kan höja gult till rött tillsammans med andra tecken, men aldrig ge rött ensamt.
   - Se `rules/README.md`.
6. **Visning.** Under bedömningen visas:
   - nivån utan och med textmönster
   - observationerna med citat och referensernas period och datum
   - det som inte räknades och varför
   - skillnader och osäkerheter
   - knappen *Stämmer inte*. Den räknar om dagen utan att röra texterna.

   Modell, promptversion, regelversion, referensversion, valda referenser och kontrollerade observationer sparas med bedömningen.
7. **Utvärdering.** En hel period hålls utanför. Mönster föreslås från de andra perioderna, och periodens texter jämförs med dem.
   - Nära kopior, med åtta ord i rad gemensamt, tas bort ur referenserna.
   - Resultatet redovisar falska signaler i stabila perioder, missar, observationer åt fel håll och hur ofta modellen avstod.
   - Facit är personens egen märkning, inte ampeln.

**Integritet.**
- Allt sparas i appens vanliga lagring: krypterad på telefonen, och krypterad i webbläsaren före Firebase.
- Allt som skickas går genom `scrub()`.
- Texter som akutregeln reagerar på skickas aldrig, inte heller gamla. Skärmen säger varför.
- En anteckning som ger akutträff, full eller mild, jämförs aldrig.

**Konflikter med de tidigare reglerna, och hur de lösts**

| Konflikt | Lösning |
| --- | --- |
| Principen *nivån avgörs aldrig av en modell* | Nivån räknas fortfarande i koden, men modellens observationer kan ge upp till 2 poäng. Det gällde redan planens tecken; nu även personliga mönster. Granskningsunderlaget säger det |
| Textmönster ensamma får inte ge rött, men regeln om de senaste dagarna ger rött vid 2 poäng efter tre gula dagar | Ny spärr `text_alone` sist i ordningen: ger bara textmönster poäng blir dagen gul. Testat |
| Allvarligt tecken plus annat tecken ger rött | Ett textmönster kan vara det andra tecknet, aldrig det allvarliga. Testat |
| Avdubblering mot planens tecken | Bygger på modellens koppling till ett tecken vid förslaget och på citat som delar tre ord i rad. Grov; vid tvekan ingen poäng |
| Prestandabudgeten på 10 sekunder | Jämförelsen körs samtidigt som teckenanalysen. Hinner modellen inte visas ordmatchningens resultat utan textmönster, och modellens svar fyller på båda senare |
| Inga diagnosord utanför planen | Periodtyperna *uppvarvad eller mani* och *nedstämd eller depression* kommer från specifikationen och är personens egen märkning |
| Baslinjen tar gröna dagar | Dagar som blir gula av textmönster faller ur baslinjen. Mönstren lär sig inte av ampeln, men baslinjen gör det indirekt |
| Godkännanden av ändrade prompter (`prompts/godkand.json`) | Gäller bara analysprompten. De nya promptarna är versionerade men inte körda mot en riktig modell |

**Testat och inte testat.**
- `tests/text-patterns.test.ts` (24 tester) och `tests/text-patterns-service.test.ts` (8 tester) är deterministiska. De använder fasta modellsvar bakom den riktiga adaptern.
- Testerna visar vad appen gör med svaren: poäng, avdubblering, spärrar, akutregeln, injektion, borttagning och utvärdering.
- **De säger ingenting om hur väl en riktig modell hittar mönster.** Ingen riktig modell har körts mot funktionen.

## Krisplansimporten

Vårdens krisplaner har ofta 100 rader eller fler, under rubriker som *Tidiga varningstecken*, *Tecken som brukar tyda på allvarlig försämring* och *Strategier för att undvika tvångsåtgärder*, med underrubriker som *Mani* och *Depression*. Importen bygger på planens egen struktur.

1. **Inläsning på telefonen.** Inklistrad text, PDF (texten läses med pdf.js, som laddas först när en PDF öppnas) och Word (.docx). Inskannade PDF:er utan text går inte, då hänvisar appen till telefonens textigenkänning.
2. **Sidhuvud och sidfot tas bort.** Rader som upprepas överst eller nederst på minst hälften av sidorna, sidnummer och rader med personnummer överst på en sida. De visas som *Borttaget sidhuvud* och sparas aldrig. I Word ligger sidhuvudet i en egen del av filen och läses aldrig in som plan.
3. **Rubrikträd i koden.** Varje rad vet vilka rubriker den står under. Underpunkter hör till sin punkt, löptext blir en egen rad. Rubrikens nivå kommer från #, Words rubrikformat eller teckenstorleken i PDF:en. I inklistrad text utan nivåer gissar appen nivån ur regeltabellen.
4. **Regeltabellen** `context/krisplan-rubriker.md` säger vilka fält en rubrik ger. En rad ärver fälten från alla rubriker ovanför sig. På den påhittade exempelplanen sorteras 87 av 92 rader så, utan modell.
5. **Modellen bara för okända rubriker**, en rubrik i taget, rensad (`prompts/krisplan-sortera.md`). Den svarar med `{"id","kind","polarity"}` per rad och skriver aldrig om text. Okända id, saknade rader eller ogiltiga värden ger ett nytt försök med felet bifogat. Håller inte heller det blir raderna tidiga tecken åt båda hållen, markerade *Behöver din sortering*. Rader med telefonnummer eller e-post under okända rubriker blir kontakter direkt i koden. Akuta rader skickas aldrig. Importen kan ha en egen modell under *Språkmodell*; tomt fält betyder samma modell som kvällens bedömning.
6. **Granskningen** visar raderna i planens ordning under planens rubriker, med antal per rubrik (enligt rubriken, av modellen, behöver din sortering), *Godkänn alla under den här rubriken* och rader som behöver sortering först. Byts vad en rad är ligger kortet kvar, och statusraden säger *Ändrat*. Utkastet sparas efter varje ändring.

Radernas fält: `kind` (tecken, risksituation, åtgärd, livsstil och rutin, kontakt, värdeankare, önskemål, till vården, spara inte), `polarity` (uppåt, nedåt, båda), för tecken `severity` och `observer`, för åtgärder `when`, `who` och `order`, och `source_heading`. Riktningarna visas med planens egna ord om planen har dem, annars *uppvarvad* och *nedstämd*. Äldre rader fick fälten från sin gamla kategori, åt båda hållen (schema 3).

Så används fälten. Poäng och nivå ändras inte.

- Bedömningen säger åt vilket håll dagens tecken pekar, med planens ord, och visar åtgärderna för det hållet och för båda. Pekar tecknen åt båda hållen visas allt.
- Livsstil och rutiner visas med åtgärderna vid gult.
- Värdeankarna visas ordagrant överst vid rött och efter tre gula dagar i rad.
- Trappan i *Strategier för att undvika tvångsåtgärder* visas som numrerade steg i *Hjälp nu*, under planens rubrik.
- Önskemål, rader till vården och kontakter används aldrig i bedömningen och skickas aldrig till en modell.
- Ett sömnfönster i planen, som *Sömn 22:30–07:00*, föreslås för sömnregeln efter sparandet och gäller först när du godkänner det.

### Rutiner och livsstil

Raderna under *Livsstil och rutiner* blir rutiner. Under *Jag → Rutiner* väljer du vilka du vill bocka av i kvällens avstämning och vilka du vill bli påmind om, och *Byt namn* ger en rutin nya ord: raden ändras i planen, och rutinen behåller hur ofta, påminnelse och historik. Rutiner som gäller båda hållen bockas av från början. De som bara gäller vid tecken åt ett håll väljer du själv. Påminnelsens tid föreslås ur planens ord: *klockan 21* ger 21:00, och sömnfönstret *22:30–07:00* ger 22:00, en halvtimme före läggdags. På telefonen är påminnelsen en lokal notis med rutinens ord. I webbversionen är den en kalenderhändelse som bara heter *Dagsljus: din rutin*, så rutinens ord lämnar aldrig telefonen. I avstämningen svarar du *Gjort* eller *Inte i dag*. Under *Hur ofta* väljer du *Varje dag*, *Per vecka* (1–6 gånger) eller *Vissa dagar*; står det i rutinens ord, som *3 gånger i veckan*, *varannan dag* eller *måndag och torsdag*, föreslås det. Bedömningen visar det du gjorde, och skärmen *Rutiner* visar hur ofta du gjort varje rutin de senaste 14 dagarna. Loggningen ändrar aldrig nivån. Rutinernas ord och siffror skickas bara till din språkmodell för dagens förslag, och det kan stängas av under *Rutiner*.

`fixtures/krisplan-exempel.md`, `.pdf` och `.facit.json` är en påhittad plan med 92 rader, sidhuvud med påhittat namn och personnummer och fyra sidor. `node fixtures/make-krisplan-exempel.js --pdf` bygger om dem. Lägg aldrig in en verklig plan i repot. `npm run plan:check` kör importen mot riktiga modeller och jämför med facit:

```bash
DAGSLJUS_LLM_PROVIDER=mistral DAGSLJUS_LLM_KEY=... \
DAGSLJUS_IMPORT_MODELS=mistral-small-latest,mistral-large-latest npm run plan:check
```

## Arkitektur (fas B)

- **Kärnpaketet `src/core`** (`@dagsljus/core`) innehåller poäng, nivå, akutregel, rensning, krisplansimport, promptladdare och kontextbank. Det importerar inget från React Native, Expo, databasen, nätverket eller filer, och ett test kontrollerar det. Telefonen och webben använder samma kod. `npm run test:core` kör alla testfall på webb, Node, iOS och Android och kräver samma nivå på alla fyra.
- **Reglerna som data.** Alla trösklar och poäng står i `rules/rules.json`, med ett JSON-schema och ett versionsnummer. Appen startar inte med en regelfil som inte följer schemat. `rules/README.md` förklarar varje regel i klartext för en klinisk granskare, och ett test kontrollerar att varje fält finns förklarat.
- **Reproducerbara bedömningar.** Varje bedömning sparar sin indata: anteckningen som den skickades (rensad), modellens råa svar, tecknen och träffarna, mätvärdena de dagar reglerna tittar på, medicinsvaren, baslinjen, regelversionen och promptversionen. *Alla dagar → Räkna om historiken med nya regler* räknar om varje dag med de nuvarande reglerna utifrån det sparade, utan att fråga någon modell igen, och visar vilka dagar som ändras innan något sparas. Den tidigare nivån finns kvar i varje omräknad bedömning.
- **Dygnet går 04:00–04:00 i lokal tid.** Inlägg sparar klockslaget där de gjordes. Testerna körs med telefonen i Stockholm och i New York, med sommartid åt båda hållen och en resa.
- **Sömn och stress från tre källor** i ett gemensamt format: egen uppgift i avstämningen, Garmin, och Apple Hälsa eller Health Connect. Samma dag slås de ihop fält för fält i den ordningen. Bedömningen och prompten säger vilken källa som användes, och stress jämförs bara med en baslinje från samma källa. Att läsa Apple Hälsa och Health Connect kräver en utvecklingsbuild med en modul för hälsodata, som inte finns ännu.
- **Schemanummer på exporten.** Varje kontextfil har `<!-- dagsljus-schema 2 -->` under rubriken. Filer utan nummer är schema 1 och flyttas framåt när de läses. En fil från en nyare version avvisas.
- **Prestandabudget.** Bedömningen visas inom 10 sekunder. Garmin får högst 3 sekunder före bedömningen. Modellen får tiden som är kvar. Hinner den inte svara visas ordmatchningens resultat direkt, med en rad om att bedömningen fylls på, och modellens svar ersätter det när det kommer.

## Avvikelser och antaganden som du behöver ta ställning till

- **`context/krisplan-rubriker.md` är ett utkast och bör granskas av en människa med klinisk kunskap.** Tabellen bygger på hur svenska krisplaner brukar se ut. Rubriker som inte finns där går till modellen eller till din sortering.
- **Det vården gör visas inte som ditt eget steg.** Åtgärder under *Vad mottagningen gör* sparas, men räknas inte som *det första steget i din plan*. Trappans steg visas i *Hjälp nu* och inte bland åtgärderna vid rött.
- **Sömngränsen ur sömnfönstret är appens tolkning.** Fönstret minus två timmar, avrundat till halvtimmar. Planen säger inget om var gränsen går. Du godkänner den och kan ändra den under *Min krisplan*.
- **Rubriknivåer i inklistrad text gissas.** Utan # eller teckenstorlek vet appen inte vad som är underrubrik. En underrubrik som *Anhöriga* efter rader under *Vid rött* blir en egen huvudrubrik. Läs gärna in PDF:en eller Word-filen i stället för att klistra in.
- **pdf.js är inte provat på en riktig telefon.** PDF-läsningen är provad i webbversionen och i testerna med den text pdf.js ger. På iPhone och Android kör appen Hermes, och pdf.js kan behöva justeras där. Det går att se först i en utvecklingsbuild.

- **`context/akut.md` är ett utkast och måste granskas av en människa med klinisk kunskap innan release.** Ordlistan matchas i appen innan något skickas till en modell. Vid träff blir dagen röd, krisplanens steg vid rött och numren 112, 1177 och Självmordslinjen 90101 visas, och anteckningen skickas inte till modellen. Fraserna tål böjningar och ord emellan. Sju kärnord, som "självmord", "dödslängt" och "livsled", ger träff som början på ett ord oavsett vad som följer, så "självmordstankar", "självmordsförsök", "dödslängtan" och "livsleda" ger full krisruta. En träff i samma sats som ett sammanhangsord, som "för tio år sedan", "min vän" eller "självmordsprevention", ger den mildare rutan: hjälpen visas men dagen räknas som vanligt. Personens egna formuleringar räknas alltid fullt. Utdragna bokstäver ("döö"), ett stavfel i långa kärnord ("sjävmordstankar") och upp till tre ord emellan ger träff. Granskarens 48 formuleringar ligger som test i `tests/akut-review.test.ts`. En undantagslista tar hand om kända falska träffar: "för mig själv" ger ingen träff, och "jag skärper mig" räknas inte som "skär mig". En negation mellan orden eller strax före frasen, som i "vill inte dö" eller "tänker inte göra mig illa", ger en mild träff: en mildare krisruta med samma steg och nummer, dagen blir inte röd, och anteckningen skickas inte till modellen. Listan har 31 fraser, 7 kärnord, 5 undantag och 30 sammanhangsord och bör prövas mot verkliga formuleringar.
- **`context/standard.md` är ett utkast och måste granskas av en människa med klinisk kunskap innan release.** Filen innehåller allmänna tidiga tecken, åtgärder och ton för den som börjar utan egen krisplan. Jag har skrivit innehållet själv. Raderna är korta, eftersom ordmatchningen kräver att alla viktiga ord i ett tecken finns i samma mening. Standardrader kan bara ge gult tills de bekräftats eller ersatts.

- **Grönt säger alltid "Inget av dina tecken syntes i dag."** Texten sätts i koden, aldrig av modellen, och appen skriver aldrig att allt ser bra ut. Har sömnen blivit kortare tre nätter i rad, eller stressen ökat tre dagar i rad, utan att passera gränsen, visas en neutral rad under ampeln, till exempel "Din sömn har blivit kortare tre nätter i rad." Den ger ingen poäng och ingen färg.
- **Ett allvarligt tecken visar planens åtgärder vid rött, också när ampeln är gul.** Ampel och poäng ändras inte. Bedömningen säger "Ett av dina allvarliga tecken syntes. Din plan säger att du då ska:" och listar stegen vid rött. *Testa modellen* kontrollerar också detta, så att en modell som tar ett allvarligt tecken för ett tidigt inte godkänns.
- **Mätta tecken räknas inte dubbelt.** Sömn under gränsen, stress 30 eller mer tre dagar i rad, sen insomning och ord per minut ger tillsammans högst 2 poäng per dag. De bidrar bara till rött om samma tecken fanns även dagen innan, annars blir dagen som mest gul. Regeln *tre mätta tecken samma dag ger rött* är borttagen. Därför ger specens testfall med fyra timmars sömn, 180 ord per minut och inlägg 01:15 numera gult första dagen. Svarar man ja på *Alkohol, sjuk eller hård träning i går?* räknas sömn under gränsen, hög stress och insomning efter 02:00 som vanligt och syns med "möjlig förklaring", men de kan bara ge gult, aldrig bidra till rött (regler 1.2.0, efter granskningen). En festkväll med insomning 03:00, 4 timmars sömn och stress 48 en dag ger gult både med och utan ja. Svarar man nej på medicinfrågan två kvällar i rad ger det 1 poäng. Trösklarna och poängen står i `rules/rules.json` och förklaras i `rules/README.md`. Logiken står i `src/core/analysis/scoring.ts`. Båda bör stämmas av med din vårdkontakt.
- **Orkar bara trycka ger gult.** Specen säger att dagen loggas som tung och att första gula steget visas. Jag har gjort det till ett tecken värt en poäng, så att nivån fortfarande räknas i koden.
- **Dygnet går 04:00–04:00 i lokal tid.** Ett inlägg 00:30 hör till dagen innan. Annars skulle ett inlägg 01:15 räknas som en ny dag och ge falsk tystnad. Varje inlägg sparar klockslaget där det gjordes, så en resa över tidszoner ändrar inte gamla dagar i efterhand. Regeln om inlägg mitt i natten gäller fortfarande 00:00–05:00, så ett inlägg 04:30 hör till den nya dagen men räknas som ett nattinlägg.
- **Ett inlägg per kväll.** En ny avstämning samma kväll ersätter den förra, efter bekräftelse.
- **Ingen inspelning i steg 1.** Whisper kräver en utvecklingsbuild och kan inte provas i Expo Go. I steg 1 skriver man, eller använder tangentbordets diktering. Appen varnar för att dikteringen kan skicka ljud till Apple eller Google. Talhastigheten mäts därför inte ännu.
- **Fotografera krisplanen.** Textigenkänning i appen kräver en utvecklingsbuild. Till dess hänvisar appen till telefonens egen funktion: Live Text på iPhone och Google Lens på Android.
- **iCloud-backup på iOS.** Android-backup är avstängd via `allowBackup: false`. På iOS hittade jag inget sätt i Expo att utesluta databasfilen från iCloud-backup utan egen nativekod. Databasen är krypterad i en utvecklingsbuild och nyckeln följer inte med backupen, men filen kan hamna i iCloud. Det behöver en liten config plugin, som jag föreslår till utvecklingsbuilden.
- **Anthropic använder API-versionen 2023-06-01.** Den nyaste versionen, 2026-10-21, tar bort temperatur helt. Appen vill ha temperatur 0 för stabila svar och använder därför den äldre versionen, som fortfarande stöds. Om en modell ändå avvisar temperatur görs ett nytt anrop utan.
- **Mistral använder JSON-läge, inte schemaläge.** JSON-läget är dokumenterat och verifierat. Schemaläget finns men jag hittade inte det exakta fältformatet i dokumentationen. Appen kontrollerar ändå varje svar mot schemat och ber om ett nytt svar en gång vid fel.
- **Testa modellen kör testfallen med din egen kontext.** Dina falsklarm, din ton och dina rättelser följer med, men testplanens tecken används. Ett eget falsklarm kan därför få ett fall att skilja sig, och då visas vilket.
- **Testanrop räknas i kostnaden.** Testa modellen kostar tokens och räknas därför in i månadsuppskattningen.
- **Garmins fältnamn kommer inte från Garmin.** Garmins egna sidor och deras Python-klient anger värd, token och sökvägar. Fältnamnen i svaren, som `sleepTimeSeconds` och `overallStressLevel`, kommer från två oberoende öppna klienter för samma API. Garmin publicerar dem bara i sin Swagger-dokumentation, som jag inte kunde läsa. Appen tolkar svaren försiktigt och hoppar över fält som saknas.
- **Minuter med hög stress i stället för högsta stress.** Specen vill spara högsta stress per dag. Garmins stressendpoint ger snitt och tid i varje stressnivå, men inget maxvärde som jag kunnat bekräfta. Appen sparar därför minuter med hög stress.
- **Sen insomning ger en poäng.** Specen sa två tecken, men det räknade samma natt dubbelt. *Utan inlägg* tolkas som inget inlägg kvällen innan natten. Insomning från 12:00 räknas som dagsömn och ger inget.
- **Kort sömn två nätter i rad räknas även utan inlägg.** Gårdagens sömn tas från Garmin när det inte finns något inlägg den dagen.
- **Ingen hämtning i bakgrunden.** Specen vill hämta en gång per morgon i bakgrunden. Det kräver en ny modul och en utvecklingsbuild, och iOS bestämmer själv när det sker. Appen hämtar i stället när den öppnas eller kommer tillbaka till skärmen, högst var trettionde minut, och alltid precis före kvällens avstämning. Ligger klockan efter (inga värden i dag, eller senaste värdet två timmar gammalt) hämtar appen igen redan efter fem minuter, så att den nya datan kommer direkt när personen synkat klockan i Garmin Connect och gått tillbaka.
- **Appen kan inte få klockan att synka.** Synken från klockan till Garmin går över Bluetooth via Garmin Connect på telefonen, och Garmins Personal API kan bara läsa det som redan finns hos Garmin. Avstämningen visar därför sömn i natt och stress i dag med *Uppdaterades hh:mm*. Ligger klockan efter säger kortet det, och hur man gör: öppna Garmin Connect och kom tillbaka, eller tryck *Hämta igen*.
- **Apple Hälsa som reserv är inte byggd.** Specen föreslår att läsa sömn från Apple Hälsa utan Garmin-nyckel. Det kräver en ny modul och en utvecklingsbuild, och Garmin skriver troligen ingen stress dit. Utan Garmin tas sömnen ur anteckningen som förut.
- **Modellen får mätvärdena som bakgrund, inte som tecken.** Prompten säger att tecken bara får matchas på det som står i anteckningen, och appen kontrollerar att citatet finns där. Poängen för sömn och stress räknas alltid i appen, och meningen över nivån är appens egen.
- **Navigering.** Projektmallen rekommenderar Expo Router. Jag använder en enkel egen stack i stället, så att samma build fungerar i Expo Go, i en utvecklingsbuild och som webbförhandsvisning utan URL-hantering.

## Verifierat inför kod

Webbdokumentationen för Expo var blockerad i den här miljön. API:erna är därför kontrollerade mot typdefinitionerna i de installerade paketen, som är den faktiska koden.

| Punkt | Resultat | Källa |
| --- | --- | --- |
| Expo SDK | SDK 58, React Native 0.88, versioner enligt Expos egen lista | `expo/bundledNativeModules.json` |
| SQLCipher | `expo-sqlite` har config plugin-flaggan `useSQLCipher`. Kräver utvecklingsbuild. Appen kontrollerar med `PRAGMA cipher_version` om krypteringen faktiskt är på. | expo-sqlite 58.0.14 |
| Nyckel i Keychain/Keystore | `expo-secure-store` med `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`, så nyckeln aldrig följer med en backup | expo-secure-store 58.0.2 |
| Whisper | `whisper.rn` 0.7.4 kräver prebuild, alltså utvecklingsbuild. Ljudfilen ska vara WAV med 16-bitars PCM. | whisper.rn README |
| Inspelning för Whisper | `expo-audio` 58 har ljudström som kan skriva WAV med `int16` och valfri samplingsfrekvens på båda plattformarna. Vanlig inspelning ger inte WAV på Android. | expo-audio 58.0.10 |
| Svensk modell | KBLab publicerar svenska Whisper-modeller i storlekarna tiny till large, i whisper.cpp-format, med kvantiserade varianter. Filstorlek och hastighet på mellanklasstelefon är **inte verifierade ännu**. | [KBLab/kb-whisper-small](https://huggingface.co/KBLab/kb-whisper-small), [KBLab/kb-whisper-base](https://huggingface.co/KBLab/kb-whisper-base) |
| Påminnelse | Lokal daglig notis med `expo-notifications` | expo-notifications 58.1.7 |

### Språkmodeller, kontrollerat 30 oktober 2026

| Punkt | Resultat | Källa |
| --- | --- | --- |
| Mistral | `POST https://api.mistral.ai/v1/chat/completions` med `Authorization: Bearer`. JSON-läge med `response_format: {"type":"json_object"}`, och prompten måste själv be om JSON. Modellnamn som `mistral-small-latest` och `mistral-large-latest` finns i dokumentationens exempel. | [docs.mistral.ai/api](https://docs.mistral.ai/api/) |
| Anthropic | `POST https://api.anthropic.com/v1/messages` med `x-api-key` och `anthropic-version`. Strukturerat svar med `output_config.format` av typen `json_schema`, utan beta-huvud. Schemat får inte innehålla längd-, tal- eller listgränser, så appen tar bort dem innan schemat skickas och kontrollerar dem själv efteråt. Svaret ligger i innehållsblocket av typen `text`. | [API overview](https://platform.claude.com/docs/en/api/overview), [Versions](https://platform.claude.com/docs/en/api/versioning), [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) |
| OpenAI-kompatibel adress | Samma format som Mistral. Om servern avvisar JSON-läget skickas anropet igen utan. | Följer Mistrals och OpenAIs format |
| Webbläsare | Anthropic kräver huvudet `anthropic-dangerous-direct-browser-access` för anrop från en webbläsare. Appen skickar det bara i webbförhandsvisningen. På telefonen gäller inga CORS-regler. | Anthropics dokumentation |

### Garmin, kontrollerat 30 oktober 2026

| Punkt | Resultat | Källa |
| --- | --- | --- |
| Nyckel | Skapas på Garmin Connect på webben, visas en gång, gäller 30, 90 eller 180 dagar eller ett år. Ingen ansökan. Garmin mejlar en vecka innan den går ut. | [Garmins FAQ för Personal API](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) |
| Villkor | Personal API är för personligt bruk av den egna datan, inte för kommersiella appar med många användare. Dagsljus följer det eftersom varje användare har sin egen nyckel. | Samma FAQ |
| Token | `POST https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token` med `Authorization: ApiKey <nyckel>`. Svaret är en JWT som ren text. Den gäller högst 24 timmar och kan inte förnyas, så appen byter nyckeln mot en ny token vid behov. | [Personal API](https://developer.garmin.com/gc-developer-program/personal/personal-api), Garmins Python-klient `garmin-connect-personal-api-python` 1.0.0 |
| Sömn | `/sleep-service/sleep/dailySleepSummariesByDate?startDate=&endDate=`, högst 31 dagar. Datumet är morgonen man vaknade. | Garmins Python-klient, gränsen från tredjepartsklienter |
| Stress | `/usersummary-service/stats/stress/daily/{start}/{end}`, högst 28 dagar. Negativa värden betyder för lite data. | Samma |
| Body Battery | `/wellness-service/wellness/bodyBattery/reports/daily?startDate=&endDate=`. Appen tar första värdet efter uppvaknandet. | Samma |
| Fältnamn | `calendarDate`, `sleepTimeSeconds`, `deepSleepSeconds`, `remSleepSeconds`, `sleepStartTimestampLocal`, `sleepEndTimestampLocal`, `sleepEndTimestampGMT`, `overallStressLevel`, `highStressDuration`, `bodyBatteryValuesArray`. Tidsstämplar som slutar på *Local* är väggklockans tid kodad som UTC. **Inte bekräftat av Garmin**, se avvikelserna ovan. | [garmin-health-mcp](https://github.com/jonpojonpo/garmin-health-mcp), [garmin-personal-mcp](https://github.com/Mason-Levyy/garmin-personal-mcp) |
| Historik och gränser för antal anrop | Står inte i Garmins dokumentation. Appen hämtar två veckor vid anslutning och därefter en vecka i taget. | Garmins FAQ |
| Lansering | Personal API lanserades omkring 21 oktober 2026. Ett tidigt test rapporterade att tjänsten ännu inte var helt i drift. | [the5krunner](https://the5krunner.com/2026/10/22/garmin-personal-api/) |

## Kostnader

Utan server finns ingen driftkostnad. Appen har inga inbyggda priser. Du skriver in leverantörens pris i kronor per miljon tokens, och appen räknar på de tokens som faktiskt använts de senaste 30 dagarna.

Uppskattningen nedan räknar med specens 2 500 tokens in och 400 ut per kväll, 30 kvällar och 10 kr per USD. Testanrop och nya försök tillkommer.

| Post | Vem betalar | Kostnad |
| --- | --- | --- |
| Utveckling och test på egen telefon | Utvecklaren | 0 kr med Expo Go eller en utvecklingsbuild |
| Apple Developer Program (TestFlight och App Store) | Utvecklaren | cirka 99 USD per år |
| Google Play-konto | Utvecklaren | cirka 25 USD en gång |
| Transkribering | Ingen | 0 kr, körs på telefonen |
| Mistral Large | Användaren, med egen nyckel | 0,50 USD per miljon in och 1,50 ut. Cirka 0,60 kr i månaden. Källa: [mistral.ai/pricing](https://mistral.ai/pricing) |
| Mistral Small | Användaren, med egen nyckel | Mistrals prissida visar inget pris. Tredjepartslistor anger 0,15 USD in och 0,60 ut, vilket ger cirka 0,20 kr i månaden. **Inte verifierat**, kontrollera i Mistrals konsol. |
| Claude Haiku 5.5 | Användaren, med egen nyckel | 0,10 USD per miljon in och 0,50 ut. Cirka 0,15 kr i månaden. Källa: [Anthropics prislista](https://platform.claude.com/docs/en/about-claude/pricing) |
| Claude Sonnet 5.5 | Användaren, med egen nyckel | 2 USD per miljon in och 10 ut. Cirka 3 kr i månaden. Samma källa. |
| Egen dator via OpenAI-kompatibel adress | Användaren | 0 kr per anrop |
| Krisplansimport | Användaren | Engångsanrop, under 1 kr med alla modellerna ovan |
| Garmin Personal API | Ingen | Inget pris anges av Garmin. Ingen ansökan krävs. |

## Varför Expo och inte Flutter

Expo ger en kodbas för iOS och Android och kan provas direkt i Expo Go utan Xcode eller Android Studio. Whisper finns som React Native-bibliotek (`whisper.rn`), SQLCipher finns inbyggt i `expo-sqlite`, och `expo-audio` kan spela in exakt det ljudformat Whisper vill ha. Flutter hade inte gett något av det enklare.

## Struktur

```
prompts/            Promptfilerna i markdown med versionsnummer (källan, ingen prompttext i koden)
schemas/            JSON-scheman för modellens svar
rules/              rules.json med alla trösklar och poäng, schemat och README för en klinisk granskare
context/            Akutordlistan, standardinnehållet och regeltabellen för krisplanens rubriker
scripts/            build-prompts.js buntar prompts/, schemas/, context/ och rules/ in i appen
src/core/           @dagsljus/core, utan plattformsberoenden, samma kod på telefon och webb:
  analysis/           poäng och nivå, regler, dygnet, källor för sömn och stress, omräkning, testfall
  context/            akutregeln, kontextbanken, export med schemanummer
  privacy/            rensning av personuppgifter
  plan/               krisplansimporten, radernas fält, rutiner
  prompts/            promptladdare
  llm/                gränssnittet mot en modell, schemakontroll, fejkade modeller
src/adapter/        Mistral, Anthropic, OpenAI-kompatibel över HTTP
src/llm/            Modellinställningar, samtycke per leverantör, tokenräkning och kostnad
src/garmin/         Garmin Personal API: token, sömn, stress, Body Battery
src/cloud/          Webbversionen: inloggning och Firestore i ditt eget Firebase-projekt
netlify/functions/  Webbversionen: vidarekoppling till Garmin och kalenderhändelser för påminnelser
src/storage/        Krypterad SQLite på telefonen, webbvariant, repository
src/backup/         Lösenordsskyddad export (PBKDF2 och AES-256-GCM)
src/platform/       Applås, påminnelser, filer, hälsodata, nycklar i Keychain/Keystore, med webbvarianter
src/services/       Det som skriver till databasen: avstämningen, rättelser, standardinnehåll, sparad plan, omräkning, Garmin-synk
src/ui/             Skärmar och komponenter
tests/              Jest-tester; tests/core körs på webb, Node, iOS och Android, tests/tz i två tidszoner
```

## Nästa steg

Efter att du verifierat steg 2 och 3 på telefonen återstår två saker från första leveransen. Ordningen är ditt val.

1. **Stäng av iCloud-backup av databasen** med en liten config plugin. Det spelar störst roll när du kör utvecklingsbuilden med riktiga uppgifter.
2. **Inspelning med Whisper** och mätning av ord per minut. Det kräver utvecklingsbuilden.

Andra leveransen enligt specen är trend, återbesök, historikimport, promptbiblioteket och modell på telefonen. Promptbiblioteket har redan sitt underlag: appen sparar den exakta text som skickades vid senaste anropet. Trenden har sitt: alla hämtade Garmin-värden sparas.
