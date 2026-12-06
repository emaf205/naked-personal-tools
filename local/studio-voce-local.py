#!/usr/bin/env python3
"""Pulizia conservativa di audio e lezioni lunghe, senza upload."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

PROFILES = {
    "naturale": "highpass=f=65,afftdn=nr=7:nf=-44:tn=1:gs=5",
    "rumoroso": "highpass=f=70,afftdn=nr=12:nf=-40:tn=1:gs=7",
}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio", type=Path, help="File audio o video locale")
    parser.add_argument("--profilo", choices=PROFILES, default="naturale")
    parser.add_argument("--anteprima", action="store_true", help="Esporta al massimo i primi 20 secondi")
    parser.add_argument("--output", type=Path, help="Destinazione .wav (non sovrascrive)")
    args = parser.parse_args()
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        parser.exit(2, "FFmpeg non trovato. Sul Mac con Homebrew: brew install ffmpeg\n")
    src = args.audio.expanduser().resolve()
    if not src.is_file():
        parser.exit(2, "Il file di ingresso non esiste.\n")
    suffix = "_anteprima.wav" if args.anteprima else "_studio_voce.wav"
    dest = (args.output.expanduser() if args.output else src.with_name(src.stem + suffix)).absolute()
    if dest.suffix.lower() != ".wav":
        parser.exit(2, "La destinazione deve avere estensione .wav.\n")
    if dest.exists() or dest.is_symlink() or not dest.parent.is_dir():
        parser.exit(2, "Destinazione già esistente o cartella non disponibile.\n")
    tmp = None
    try:
        # Link atomically without overwriting an existing file.
        fd, tmp = tempfile.mkstemp(prefix=".studio-voce-", suffix=".wav", dir=dest.parent)
        os.close(fd)
        command = [ffmpeg, "-hide_banner", "-nostdin", "-y", "-protocol_whitelist", "file",
                   "-i", str(src), "-map", "0:a:0", "-vn", "-sn", "-dn", "-map_metadata", "-1"]
        if args.anteprima:
            command += ["-t", "20"]
        command += ["-af", PROFILES[args.profilo] + ",loudnorm=I=-16:LRA=11:TP=-2",
                    "-ar", "48000", "-c:a", "pcm_s16le", "-rf64", "auto", tmp]
        subprocess.run(command, check=True)
        if os.stat(tmp).st_size <= 80:
            raise OSError("Nessun audio esportato.")
        os.link(tmp, dest)
    except (OSError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Elaborazione non riuscita: {error}\n")
    except KeyboardInterrupt:
        parser.exit(130, "Elaborazione annullata.\n")
    finally:
        if tmp is not None:
            Path(tmp).unlink(missing_ok=True)
    print(f"Pronto: {dest}")

if __name__ == "__main__":
    main()
