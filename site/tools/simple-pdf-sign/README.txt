SIMPLE PDF SIGN • Emanuele BDC
https://emanuelebdc.com/

Apri l'app sul Mac
1. Estrai la cartella simple-pdf-sign.
2. In Terminale entra nella cartella estratta (puoi trascinarla dopo aver scritto cd e uno spazio).
3. Esegui: python3 -m http.server 8766 --bind 127.0.0.1
4. Apri http://127.0.0.1:8766/ nel browser. Per fermare il server premi Ctrl+C nel Terminale.

Serve Python 3 e un browser recente. Se la porta 8766 è occupata, usa un altro numero nel comando e nell'indirizzo.
Non aprire direttamente index.html: il browser deve caricare i moduli PDF da un server locale.
L'app e le librerie sono incluse. Non serve internet per sfogliare, firmare o esportare il PDF.
Le firme salvate sul sito online non sono presenti nello ZIP: il salvataggio appartiene al browser e all'indirizzo in uso.
L'app applica una firma visiva, non crea una firma digitale certificata.

Crediti e licenze: APPLICATION-LICENSE.txt, THIRD_PARTY.md, pdfjs-LICENSE.txt, pdf-lib-LICENSE.md.
