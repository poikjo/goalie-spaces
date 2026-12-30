# Maalivahdin tilat

Salibandyn maalivahtivalmennuksen työkalu. Näyttää livekuvasta, videosta, valokuvasta tai simulaattorista, mistä maalin voi tehdä: prosentit yhdeksälle alueelle sekä avoimen ja peitetyn pinta-alan.

Sivu on tavallista HTML:ää, CSS:ää ja JavaScriptiä. Käännösvaihetta tai asennettavia riippuvuuksia ei ole.

Julkaistu sivu: https://poikjo.github.io/goalie-spaces/

GitHub Pages julkaisee `main`-haaran juuren automaattisesti jokaisen pushin jälkeen.

## Käynnistys

```
python3 -m http.server 8000
```

Avaa `http://localhost:8000`. Sivu ei toimi suoraan tiedostona avattuna (`file://`), koska tunnistus ladataan palvelimelta.

Kamera toimii vain osoitteissa `https://` ja `localhost`. Puhelimella testaamiseen tarvitaan siis https-osoite. Mikä tahansa staattisten sivujen palvelu käy.

## Tiedostot

| Tiedosto | Sisältö |
| --- | --- |
| `index.html` | Sivun rakenne ja tekstit |
| `style.css` | Ulkoasu |
| `app.js` | Laskenta, piirto, simulaattori, live ja tallennus |
| `seg/` | Ihmisen tunnistus (MediaPipe Selfie Segmentation 0.1.1675465747) |

`seg/model.js` sisältää mallitiedostot `selfie_segmentation.tflite` ja `selfie_segmentation.binarypb` base64-muodossa. Muut `seg/`-kansion ohjelmatiedostot ovat muuttamattomia npm-paketista `@mediapipe/selfie_segmentation`.

## Laskenta (`app.js`)

- `homo`: kuvaa maalin neljä kulmaa tasolle 160 × 115 cm.
- `cells`: jakaa maalin 0,5 cm ruutuihin ja merkitsee peitetyt.
- `analyze`: laskee aukot, joista 7,2 cm:n pallo mahtuu, sekä alueiden prosentit ja suurimman aukon.
- `segment`: tunnistaa ihmisen kuvasta.
- `track`: pitää kulmat paikallaan, kun puhelin hieman liikkuu.
- `proj`: laskee simulaattorin vahdin peiton pallosta katsottuna.

Luvut kertovat peittävyyden, eivät maalin todennäköisyyttä.

## Tiedot ja yksityisyys

Kameran kuva, videot ja valokuvat käsitellään laitteessa. Tallennetut tilanteet ovat selaimen `localStorage`-muistissa (avain `mv-tilat-1`). Fontit haetaan Google Fontsista; ilman niitä sivu käyttää järjestelmän fontteja.

## Tunnetut rajoitukset

- Tunnistusta ei ole vielä testattu varusteissa olevalla, polvillaan olevalla maalivahdilla.
- Muut ihmiset maalin edessä tai takana lasketaan peitoksi.
- Selaimen pitää tukea WebAssembly SIMD:iä.

## Lisenssit

`seg/`: MediaPipe, Apache License 2.0, katso `seg/LICENSE`. Sovelluksen omalle koodille ei ole valittu lisenssiä.
