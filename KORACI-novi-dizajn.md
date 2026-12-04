# Nova verzija dizajna

Ovo radiš svaki put kad iz Google AI Studija skineš novi ZIP.

Dva foldera u `Documents/GitHub`, dva odvojena git repoa. Spring je treći, `rent-me-backend`.

- `rent-me-design` čuva sirovi izvoz. Ne ide na sajt.
- `rent-me-web` je sajt. Njega commit-uješ i push-uješ. Cloudflare kasnije builduje samo ovaj folder.

Skripta ne stavlja fajlove u staged i ne pravi commit. Posle nje u GitHub Desktopu vidiš unstaged razliku u odnosu na prethodnu verziju.

## 1. Skini ZIP

1. Otvori aplikaciju u AI Studiju, u Build modu.
2. Gore, pored Preview, klikni **Code**.
3. Gore desno klikni **Export**.
4. Izaberi **Download as .zip file**.
5. Sačekaj da se preuzimanje završi. Fajl obično završi u Downloads.

**Publish** i **Cloud Run** ne otvaraj.

## 2. Stavi ZIP na jedno od ova dva mesta

- `/Users/urospoznan/Documents/GitHub/rent-me-design/ulaz`

Prevuci ZIP u taj folder. Nemoj da ga raspakuješ. Nemoj da ga stavljaš u `rent-me-web`.

## 3. Pokreni skriptu

Otvori Terminal i nalepi ovo:

```bash
/Users/urospoznan/Documents/GitHub/rent-me-web/scripts/prebaci-izgled.sh
```

Sačekaj da se završi. Na kraju piše da su izmene unstaged.

Šta se desilo:

- stari fajlovi izgleda zamenjeni su novim ZIP-om
- ZIP je sačuvan u `rent-me-design/ulaz/obradjeno/1`, sledeći put `2`, pa `3`
- u `rent-me-web` su prekopirani ekrani, CSS i slike
- `rent-me-web/src/api.ts` nije dirnut
- Node server i Gemini nisu prekopirani

Ako Terminal javi grešku, stani. Nemoj ručno da prepisuješ fajlove.

## 4. Pregled, commit i push u GitHub Desktopu

Otvori repo u GitHub Desktopu. Izmene su u listi promena, još nisu staged dok ih ne uključiš u commit.

1. `rent-me-design` je arhiva dizajna. Pregledaj fajlove, upiši poruku, na primer `Izgled 2`, i klikni **Commit to master**. Push ovog repoa ne objavljuje sajt. Radi ga da kopija exporta ne ostane samo na računaru.
2. `rent-me-web` je sajt koji ide na Cloudflare. Isti pregled, poruka `Izgled 2`, **Commit to master**, pa **Push origin**.
3. `rent-me-backend` je Spring. Njega skripta ne dira.

U listi sajta ne bi trebalo da se pojave `src/api.ts`, `server.ts`, `node_modules` ni `dist`. Ako se `src/api.ts` ipak pojavi, nemoj da ga uključuješ u commit dok ne vidiš da skripta nije obrisala vezu ka Springu.

Ako je među izmenama `package.json`, posle commita u Terminalu:

```bash
cd /Users/urospoznan/Documents/GitHub/rent-me-web
npm install
npm run dev
```

Ako `package.json` nije menjan, `npm run dev` je dovoljan da pogledaš izgled.

## Šta ne radiš

- Ne raspakuješ ZIP preko `rent-me-web`.
- Ne menjaš ekrane ručno u `rent-me-web`. Sledeći ZIP ih zameni.
- Ne mešaš tri repoa u jedan. Svaki folder u `Documents/GitHub` ima svoj git.
- Ne push-uješ dizajn da bi sajt izašao na internet. Sajt izlazi samo push-om `rent-me-web`.
