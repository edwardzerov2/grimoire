#!/usr/bin/env python3
"""Launch the Grimoire web client in an isolated Chromium application window."""
import os
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

def valid_origin(value):
    try:
        u=urlsplit(value.strip())
        if not u.hostname or u.username or u.password or u.query or u.fragment or u.path not in ("","/"):
            return None
        if u.scheme!="https" and not (u.scheme=="http" and u.hostname in ("localhost","127.0.0.1","::1")):
            return None
        _=u.port
        return f"{u.scheme}://{u.netloc}"
    except ValueError:
        return None

def main():
    base=Path(os.environ.get("XDG_CONFIG_HOME",str(Path.home()/".config")))/"grimoire"
    data=Path(os.environ.get("XDG_DATA_HOME",str(Path.home()/".local/share")))/"grimoire"
    config=base/"server"
    address=sys.argv[1] if len(sys.argv)>1 else os.environ.get("GRIMOIRE_URL")
    if not address and config.is_file():
        address=config.read_text().strip()
    if not address:
        if shutil.which("kdialog"):
            result=subprocess.run(["kdialog","--inputbox","Endereço HTTPS do Grimoire"],capture_output=True,text=True)
        elif shutil.which("zenity"):
            result=subprocess.run(["zenity","--entry","--text=Endereço HTTPS do Grimoire"],capture_output=True,text=True)
        else:
            sys.exit("Use: grimoire https://seu-servidor")
        if result.returncode:return
        address=result.stdout.strip()
    origin=valid_origin(address)
    if not origin:sys.exit("Use HTTPS, ou HTTP somente em localhost.")
    browser=next((shutil.which(b) for b in [os.environ.get("GRIMOIRE_BROWSER","chromium"),"helium","chromium","google-chrome-stable","google-chrome","brave"] if shutil.which(b)),None)
    if not browser:sys.exit("Instale um navegador Chromium ou defina GRIMOIRE_BROWSER.")
    base.mkdir(parents=True,exist_ok=True,mode=0o700)
    data.mkdir(parents=True,exist_ok=True,mode=0o700)
    config.write_text(origin+"\n");config.chmod(0o600)
    subprocess.Popen([browser,"--user-data-dir="+str(data/"browser"),"--app="+origin+"/","--no-first-run"],start_new_session=True)
if __name__=="__main__":main()
