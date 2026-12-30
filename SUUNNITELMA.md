# Suunnitelma: maalivahdin liikkeen ja asennon mittaus kameralla

Tila: suunniteltu, ei toteutettu. Kirjattu 31.12.2026.

## Tavoite

Löytää maalivahdille peittävin ja torjunnan kannalta paras asento hänen omista suorituksistaan. Painopiste on kameran käytössä: vahdin liikkumisen, asennon vaihtamisen ja niiden aikana aukeavan tilan mittaamisessa. Simulaattoria ei kehitetä toistaiseksi.

Peittävin asento ei ole aina paras. Peitto kertoo, paljonko maalia on auki, mutta ei sitä, mihin vahti ehtii reagoida.

## Nykytilanne

- Live ja video: avoin ja peitetty pinta-ala, yhdeksän alueen prosentit, suurin aukko ja avoimen tilan käyrä 30 sekunnilta.
- Ihmisen ääriviiva tunnistetaan MediaPipe Selfie Segmentationilla. Maalin kulmat merkitään käsin, ja sovellus seuraa niitä, jos puhelin hieman liikkuu.
- Sovellus ei tiedä, missä vahti on, missä asennossa hän on tai milloin hän liikkuu.
- Tunnistusta on kokeiltu yhdellä valokuvalla polvillaan olevasta vahdista täysissä varusteissa. Kypärä, vartalo, jalat ja toinen käsi löytyivät, mutta toisesta kyynärvarresta ja kädestä suurin osa jäi puuttumaan. Livevideota oikeasta vahdista ei ole testattu.

## Mitattavat asiat

| Mittari | Sisältö |
| --- | --- |
| Paikka | Vahdin sivuttaispaikka maalilla, cm |
| Asento | Polvien leveys, käsien korkeus, ylävartalon kallistus, jalkojen suunta, polvillaan vai pystyssä |
| Siirtymä | Matka, kesto ja nopeus, esimerkiksi tolpalta toiselle |
| Asennon vaihto | Kesto ja se, paljonko maali aukeaa vaihdon aikana |
| Yhteenveto | Peittävin ja avoimin hetki kuvina, asentojen keskiarvot |

## Toimintatapa

1. Puhelin tuetaan pallon paikalle, ja maalin kulmat merkitään kerran.
2. Ääriviivan rinnalle lisätään nivelten tunnistus (MediaPipe Pose Landmarker): olkapäät, kyynärpäät, ranteet, lonkat, polvet ja nilkat.
3. Live näyttää suuntaa antavat luvut heti.
4. Tarkat ajat lasketaan tallennetusta videosta kuva kuvalta. Kuvaväli on 30 kuvan videolla noin 0,03 s ja 60 kuvan videolla noin 0,02 s.

## Vaiheet

### 1. Nivelten tunnistuksen kokeilu

- Ladataan `@mediapipe/tasks-vision` (npm) ja asentomalli Googlen palvelimelta väliaikaiskansioon. Arvio yhteensä 15–30 Mt. **Lataukseen pyydetään lupa ennen aloitusta.**
- Kokeillaan kuvilla kahdesta tilanteesta: perusasento keskellä ja kulma-asento, jossa tolpan puoleinen käsi on alhaalla.
- Kokeillaan 10–20 sekunnin videolla, jossa vahti siirtyy tolpalta toiselle ja vaihtaa asentoa.
- Jatketaan, jos polvet, ranteet ja olkapäät löytyvät riittävän luotettavasti. Muuten mitataan ääriviivasta: paikka, leveys, korkeus ja liike.

### 2. Paikka ja siirtymät

- Vahdin sivuttaispaikka senttimetreinä jokaisesta kuvasta.
- Siirtymän alun ja lopun tunnistus, matka, kesto ja nopeus.
- Paikka ja avoin tila samalle aikajanalle.

### 3. Asento ja asennon vaihto

- Asennon luokittelu nivelistä: polvillaan jalat samalla puolella, polvillaan jalat eri puolilla, kulma-asento, pystyssä.
- Vaihdon kesto ja suurin avoin tila sen aikana.

### 4. Harjoituksen yhteenveto

- Peittävin ja avoimin hetki kuvina.
- Keskimääräinen avoin tila asennoittain ja paikoittain.
- Harjoitusten vertailu keskenään.

### 5. Torjuntaulottuvuus

- Avoin tila jaetaan kahteen osaan: ehtii torjua ja ei ehdi. Laskenta perustuu käsien ja jalkojen paikkaan, laukauksen nopeuteen ja vahdin reaktioaikaan.
- Esimerkki: 6 metristä 25 m/s lähtevä laukaus on maalissa noin 0,24 sekunnissa.
- Paras asento on se, jossa ei ehdi torjua -osa on pienin.

## Riskit ja rajoitukset

- Leveät housut ja toisen takana oleva jalka voivat sekoittaa nivelten tunnistuksen.
- Yksi kamera pallon paikalla mittaa sivuttaisliikkeen hyvin, mutta etäisyyden maalista vain karkeasti.
- Vahti on maalin edessä eikä maaliviivalla, joten senttimetrit ovat arvioita ilman etäisyyden korjausta.
- Vanhempi puhelin ei välttämättä jaksa ajaa kahta tunnistusta livenä.
- Muut ihmiset kuvassa häiritsevät mittausta.

## Tietosuoja

- Kuvat ja videot käsitellään jatkossakin vain laitteessa.
- Repo on julkinen, joten testikuvia ja -videoita ei tallenneta siihen.
- Alaikäisen vahdin kuvaamiseen tarvitaan huoltajan lupa.

## Avoimet kysymykset

- Millä puhelimella mittaus tehdään?
- Mitä luokiteltavia asentoja valmennuksessa käytetään, ja millä nimillä?
- Mikä laukauksen nopeus ja reaktioaika sopivat vahdin ikäryhmälle?

## Myöhemmin mahdollista

- Syöttöuhka: avoin tila heti syötön jälkeen.
- Kenttäkartta: mistä paikoista maali on eniten auki.
