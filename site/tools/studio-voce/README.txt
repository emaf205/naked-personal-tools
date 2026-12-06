STUDIO VOCE
Emanuele BDC · https://emanuelebdc.com/

APRI L’APP IN LOCALE
Estrai la cartella studio-voce e apri il Terminale in quella cartella.
Esegui: python3 -m http.server 8766 --bind 127.0.0.1
Apri http://127.0.0.1:8766/ nel browser. Premi Ctrl+C nel Terminale per fermare l’app.
Non aprire index.html con un doppio clic: il filtro audio usa un Web Worker.
Il browser non invia online i tuoi audio. Puoi provare il campione sintetico integrato.
Il browser è adatto a clip brevi. Il limite è 10 minuti, o prima se il file/PCM supera il budget di memoria.

LEZIONI LUNGHE DA TERMINALE
Servono Python 3 e FFmpeg già installati. La rete non è necessaria dopo l’installazione.
Esegui dalla cartella estratta:
  python3 studio-voce-local.py "/percorso/lezione.m4a" --anteprima
  python3 studio-voce-local.py "/percorso/lezione.m4a"
Il comando usa filtri FFmpeg, differenti da quelli del browser. Non modifica l’originale e non sovrascrive un WAV esistente.
Lo ZIP contiene il programma, non include FFmpeg e non contiene registrazioni personali.
