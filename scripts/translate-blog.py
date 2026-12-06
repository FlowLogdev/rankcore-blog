"""Translate blog prose locally while verifying all protected terms survive."""

import json
import re
import sys
from collections import Counter
from itertools import islice
from pathlib import Path

import ctranslate2
import sentencepiece

MARKER = re.compile(r"ZXQ(\d+)QXZ", re.IGNORECASE)
model = Path(sys.argv[1])
tokenizer = sentencepiece.SentencePieceProcessor(model_file=str(model / "sentencepiece.model"))
translator = ctranslate2.Translator(str(model / "model"), device="cpu", intra_threads=4)


def translate_batch(texts):
    tokens = tokenizer.encode(texts, out_type=str)
    results = translator.translate_batch(tokens, beam_size=2, max_batch_size=24, max_input_length=600)
    return [tokenizer.decode(r.hypotheses[0]).replace("▁", " ").strip() for r in results]


def restore_terms(text, terms):
    seen = Counter(int(i) for i in MARKER.findall(text))
    expected = Counter(range(1, len(terms) + 1))
    if seen != expected:
        return None
    return MARKER.sub(lambda match: terms[int(match[1]) - 1], text)


def translate_fragments(masked, terms):
    # The model occasionally changes an identifier token. Translate the gaps
    # separately in that case and put the verbatim terms back in source order.
    fragments = MARKER.split(masked)
    indexes = [i for i in range(0, len(fragments), 2) if re.search(r"[A-Za-z]{2}", fragments[i])]
    for index, translated in zip(indexes, translate_batch([fragments[i] for i in indexes]) if indexes else []):
        original = fragments[index]
        leading = original[: len(original) - len(original.lstrip())]
        trailing = original[len(original.rstrip()) :]
        fragments[index] = leading + (translated or original.strip()) + trailing
    for i in range(1, len(fragments), 2):
        fragments[i] = terms[int(fragments[i]) - 1]
    return "".join(fragments)


rows = iter(json.load(sys.stdin))
translations = {}
while batch := list(islice(rows, 96)):
    for row, translated in zip(batch, translate_batch([row["masked"] for row in batch])):
        terms = row["terms"]
        restored = restore_terms(translated, terms)
        translations[row["hash"]] = restored or translate_fragments(row["masked"], terms) or row["source"]
json.dump(translations, sys.stdout, ensure_ascii=False)
