"""Rozmawia z App Store Connect: `przygotuj` sprawdza klucz i kartę gry, `czekaj` pilnuje, aż Apple przyjmie wersję."""
import json, os, plistlib, re, sys, time, urllib.error, urllib.parse, urllib.request
import jwt

GRA, T = 'pl.mythjong.game', os.environ['RUNNER_TEMP']


def blad(t):
    print(f'::error::{t}')
    sys.exit(1)


def klucz():
    """Wklejony klucz bywa bez końców linii albo z odstępami, więc składa go od nowa."""
    s = re.sub(r'-----[^-]+-----', '', os.environ['ASC_KEY_P8']).replace('\\n', '')
    s = re.sub(r'\s', '', s)
    if not re.fullmatch(r'[A-Za-z0-9+/]{100,}={0,2}', s):
        blad('Sekret ASC_KEY_P8 nie wygląda na klucz. Wklej całą zawartość pliku .p8.')
    return '-----BEGIN PRIVATE KEY-----\n' + '\n'.join(s[i:i + 64] for i in range(0, len(s), 64)) + '\n-----END PRIVATE KEY-----\n'


ID, WYDAWCA, P8 = os.environ['ASC_KEY_ID'].strip(), os.environ['ASC_ISSUER_ID'].strip(), klucz()


def pytaj(sciezka, **par):
    zeton = jwt.encode({'iss': WYDAWCA, 'iat': int(time.time()) - 30, 'exp': int(time.time()) + 600, 'aud': 'appstoreconnect-v1'}, P8, 'ES256', {'kid': ID})
    r = urllib.request.Request('https://api.appstoreconnect.apple.com/v1/' + sciezka + '?' + urllib.parse.urlencode(par), headers={'Authorization': 'Bearer ' + zeton})
    try:
        return json.load(urllib.request.urlopen(r, timeout=60))['data']
    except urllib.error.HTTPError as e:
        if e.code == 401:
            blad('Apple nie przyjmuje klucza (401). Sprawdź ASC_KEY_ID i ASC_ISSUER_ID.')
        if e.code == 403:
            blad('Klucz nie ma uprawnień (403). Musi mieć rolę Admin, a umowa w App Store Connect musi być zaakceptowana.')
        raise


def przygotuj():
    aplikacje = pytaj('apps', **{'filter[bundleId]': GRA})
    b = [x for x in pytaj('bundleIds', **{'filter[identifier]': GRA}) if x['attributes']['identifier'] == GRA]
    if not b:
        blad(f'Na koncie Apple nie ma identyfikatora {GRA}.')
    if not aplikacje:
        blad(f'W App Store Connect nie ma jeszcze karty gry {GRA}.')
    # Drugi Mac z tego samego uruchomienia mógł już wysłać grę
    try:
        numery = [w['attributes'].get('cfBundleVersion') or '' for w in pytaj(f"apps/{aplikacje[0]['id']}/buildUploads", limit=20)]
    except urllib.error.HTTPError:
        numery = []
    if any(n.split('.')[0] == os.environ['NUMER'].split('.')[0] for n in numery):
        open(f'{T}/juz', 'w').close()
    zespol = b[0]['attributes']['seedId']
    print(f'::add-mask::{zespol}')
    for n, t in (('klucz.p8', P8), ('id.txt', ID), ('wydawca.txt', WYDAWCA)):
        with open(os.open(f'{T}/{n}', os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'w') as f:
            f.write(t)
    with open(f'{T}/eksport.plist', 'wb') as f:
        plistlib.dump({'method': 'app-store-connect', 'destination': 'upload', 'signingStyle': 'automatic', 'teamID': zespol, 'uploadSymbols': True, 'manageAppVersionAndBuildNumber': False}, f)
    print('Klucz działa, karta gry istnieje.')


def czekaj():
    gra = pytaj('apps', **{'filter[bundleId]': GRA})[0]['id']
    for _ in range(40):
        w = pytaj('builds', **{'filter[app]': gra, 'filter[version]': os.environ['NUMER']})
        stan = w[0]['attributes']['processingState'] if w else 'jeszcze jej nie widać'
        print('Wersja', os.environ['NUMER'], stan, flush=True)
        if stan == 'VALID':
            return
        if stan in ('INVALID', 'FAILED'):
            blad('Apple odrzucił plik. Powód przychodzi e-mailem do właściciela konta.')
        time.sleep(30)
    print('::warning::Plik wysłany, ale Apple jeszcze go przetwarza.')


def stan():
    gra = pytaj('apps', **{'filter[bundleId]': GRA})[0]['id']
    for w in pytaj('builds', **{'filter[app]': gra, 'limit': 5}):
        a = w['attributes']
        print('WERSJA', a['version'], a['processingState'], a['uploadedDate'], 'ważna do', a['expirationDate'])
    try:
        for w in pytaj(f'apps/{gra}/buildUploads', limit=5):
            a = w['attributes']
            print('WYSYŁKA', a.get('cfBundleVersion'), json.dumps(a.get('state'), ensure_ascii=False))
    except urllib.error.HTTPError as e:
        print('Lista wysyłek niedostępna:', e.code)


{'przygotuj': przygotuj, 'czekaj': czekaj, 'stan': stan}[sys.argv[1]]()
