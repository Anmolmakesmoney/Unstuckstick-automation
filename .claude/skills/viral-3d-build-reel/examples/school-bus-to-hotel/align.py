# Word timings for a voiceover, offline and free.   pip install pocketsphinx
# python3 align.py vo.wav "the exact script text"   -> word start end (seconds)
import re, subprocess, sys
from pocketsphinx import Decoder
EXTRA = {'swivel': 'S W IH V AH L', 'walkway': 'W AO K W EY', 'headlight': 'HH EH D L AY T', 'lawnmower': 'L AO N M OW ER', 'armchairs': 'AA R M CH EH R Z', 'heaters': 'HH IY T ER Z', 'bobs': 'B AA B Z', 'afterburners': 'AE F T ER B ER N ER Z', 'plungers': 'P L AH N JH ER Z', 'blower': 'B L OW ER', 'houseboat': 'HH AW S B OW T', 'pontoons': 'P AA N T UW N Z', 'buoys': 'B UW IY Z', 'windshield': 'W IH N D SH IY L D', 'driveshaft': 'D R AY V SH AE F T', 'bathtub': 'B AE TH T AH B', 'outboard': 'AW T B AO R D'}  # add words the dictionary lacks
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ar', '16000', '-ac', '1', '-f', 's16le', '-'], stdout=subprocess.PIPE, check=True).stdout
text = re.sub(r"[^a-z' ]+", ' ', sys.argv[2].lower()).split()
d = Decoder(samprate=16000, bestpath=False, loglevel='FATAL')
for w, p in EXTRA.items():
    if d.lookup_word(w) is None: d.add_word(w, p, True)
missing = sorted({w for w in text if d.lookup_word(w) is None})
if missing: sys.exit('Add pronunciations to EXTRA for: ' + ', '.join(missing))
d.set_align_text(' '.join(text)); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
for s in d.seg():
    if not s.word.startswith('<'): print(f"{re.sub(r'[(].*', '', s.word):14}{s.start_frame / 100:7.2f}{s.end_frame / 100:7.2f}")
