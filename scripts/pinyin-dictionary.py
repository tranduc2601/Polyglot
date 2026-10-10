"""Regenerate the browser lexicon from the bundled, licensed upstream snapshots."""
import argparse
import gzip
import hashlib
import json
import re
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "apps/web/public/pinyin"
SOURCES = ROOT / "data/pinyin"
URLS = {
    "cedict.txt.gz": "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz",
    "jieba.txt.gz": "https://raw.githubusercontent.com/fxsjy/jieba/v0.42.1/jieba/dict.txt",
}


def generate(download=False):
    SOURCES.mkdir(parents=True, exist_ok=True)
    ASSETS.mkdir(parents=True, exist_ok=True)
    if download:
        for name, url in URLS.items():
            with urlopen(url, timeout=60) as response:
                data = response.read()
            if not name.startswith("cedict"):
                data = gzip.compress(data, mtime=0)
            (SOURCES / name).write_bytes(data)
    frequencies = {}
    for line in gzip.decompress((SOURCES / "jieba.txt.gz").read_bytes()).decode("utf8").splitlines():
        word, count, *_ = line.split()
        frequencies[word] = int(count)
    rows = set()
    source = gzip.decompress((SOURCES / "cedict.txt.gz").read_bytes()).decode("utf8")
    for line in source.splitlines():
        match = re.match(r"^\S+ (\S+) \[([^\]]+)\] /", line)
        if not match:
            continue
        word, pinyin = match.groups()
        pinyin = pinyin.lower().replace("u:", "v")
        if not re.fullmatch(r"[a-zv]+[1-5](?: [a-zv]+[1-5])*", pinyin):
            continue
        if not re.fullmatch(r"[\u3400-\u9fff\U00020000-\U000323af]+", word):
            continue
        rows.add((pinyin, word, max(1, frequencies.get(word, 1))))
    output = "\n".join(f"{pinyin}\t{word}\t{frequency}" for pinyin, word, frequency in sorted(rows)) + "\n"
    (ASSETS / "lexicon.tsv").write_text(output, encoding="utf8", newline="\n")
    manifest = {
        "format": "numbered Pinyin TAB simplified Hanzi TAB jieba frequency; UTF-8",
        "entries": len(rows),
        "cedictRelease": next((line for line in source.splitlines() if line.startswith("#! date=")), "unknown"),
        "sources": [{"url": url, "file": f"data/pinyin/{name}", "sha256": hashlib.sha256((SOURCES / name).read_bytes()).hexdigest()} for name, url in URLS.items()],
        "lexiconSha256": hashlib.sha256(output.encode("utf8")).hexdigest(),
        "lexiconLicense": "CC-BY-SA-4.0",
        "frequencyLicense": "MIT",
        "changes": "Removed glosses and non-Hanzi/non-Mandarin entries; normalized u: to v; deduplicated; joined jieba word frequencies. No course answers or custom phrases added.",
    }
    (ASSETS / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(json.dumps({"entries": len(rows), "bytes": len(output.encode("utf8")), "gzipBytes": len(gzip.compress(output.encode("utf8"), mtime=0))}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", help="Explicitly refresh bundled upstream snapshots (network required).")
    generate(parser.parse_args().download)
