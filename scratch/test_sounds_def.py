import subprocess
import os
import wave
import numpy as np

# Let's test the best phonetic input for each of the 42 Jolly Phonics sounds with Susan
SOUNDS_DEF = [
    # (code, text_to_speak, trim_mode, desc)
    # Group 1
    ("s", "ssssssss", "full", "unvoiced alveolar fricative"),
    ("a", "at", "start_vowel", "short open front unrounded vowel"),
    ("t", "tick", "stop_plosive", "unvoiced alveolar plosive"),
    ("i", "in", "start_vowel", "short near-close near-front vowel"),
    ("p", "pan", "stop_plosive", "unvoiced bilabial plosive"),
    ("n", "nnnnnnnn", "full", "voiced alveolar nasal"),

    # Group 2
    ("ck", "kit", "stop_plosive", "unvoiced velar plosive"),
    ("e", "egg", "start_vowel", "short open-mid front vowel"),
    ("h", "huh", "start_burst", "unvoiced glottal fricative"),
    ("r", "rrrrrrrr", "full", "voiced alveolar approximant"),
    ("m", "mmmmmmmm", "full", "voiced bilabial nasal"),
    ("d", "dot", "stop_plosive", "voiced alveolar plosive"),

    # Group 3
    ("g", "got", "stop_plosive", "voiced velar plosive"),
    ("o", "ox", "start_vowel", "short open back rounded vowel"),
    ("u", "up", "start_vowel", "short open-mid back unrounded vowel"),
    ("l", "llllllll", "full", "voiced alveolar lateral"),
    ("f", "ffffffff", "full", "unvoiced labiodental fricative"),
    ("b", "bat", "stop_plosive", "voiced bilabial plosive"),

    # Group 4
    ("ai", "aim", "start_vowel", "diphthong eɪ"),
    ("j", "jam", "stop_plosive", "voiced postalveolar affricate"),
    ("oa", "oak", "start_vowel", "diphthong əʊ"),
    ("ie", "ice", "start_vowel", "diphthong aɪ"),
    ("ee", "eel", "start_vowel", "long close front vowel iː"),
    ("or", "oar", "start_vowel", "long open-mid back vowel ɔː"),

    # Group 5
    ("z", "zzzzzzzz", "full", "voiced alveolar fricative"),
    ("w", "wet", "stop_plosive", "voiced labial-velar approximant"),
    ("ng", "sing", "end_nasal", "voiced velar nasal"),
    ("v", "vvvvvvvv", "full", "voiced labiodental fricative"),
    ("oo_short", "put", "mid_vowel", "short near-close near-back vowel ʊ"),
    ("oo_long", "ooze", "start_vowel", "long close back rounded vowel uː"),

    # Group 6
    ("y", "yes", "stop_plosive", "voiced palatal approximant"),
    ("x", "six", "end_cluster", "unvoiced consonant cluster ks"),
    ("ch", "chip", "stop_plosive", "unvoiced postalveolar affricate"),
    ("sh", "shhhhh", "full", "unvoiced postalveolar fricative"),
    ("th_unvoiced", "thin", "stop_plosive", "unvoiced dental fricative θ"),
    ("th_voiced", "that", "stop_plosive", "voiced dental fricative ð"),

    # Group 7
    ("qu", "quick", "stop_plosive", "unvoiced cluster kw"),
    ("ou", "out", "start_vowel", "diphthong aʊ"),
    ("oi", "oil", "start_vowel", "diphthong ɔɪ"),
    ("ue", "cue", "full", "long diphthong juː"),
    ("er", "urn", "start_vowel", "long open-mid central vowel ɜː"),
    ("ar", "arm", "start_vowel", "long open back unrounded vowel ɑː")
]

print(f"Total defined phonemes: {len(SOUNDS_DEF)}")

