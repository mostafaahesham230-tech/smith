#!/usr/bin/env python3
"""Fail if any page or stylesheet loads something from another origin.

Outbound links (<a href="https://...">) are allowed on purpose: the contact
links are meant to leave the site. What must never appear is a subresource -
script, stylesheet, font, image, iframe, media, preconnect - because the site
has to work with no network at all beyond its own files.
"""
import pathlib
import re
import sys

SUB = re.compile(r'(?:src|poster)\s*=\s*["\']https?://', re.I)
LINK = re.compile(r'<link\b[^>]*\bhref\s*=\s*["\']https?://', re.I)
STYLE = re.compile(r'style\s*=\s*["\'][^"\']*url\(\s*["\']?https?://', re.I)
CSSURL = re.compile(r'(?:url\(\s*["\']?|@import\s+(?:url\(\s*["\']?)?)https?://', re.I)

bad = []
site = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'docs')
for p in sorted(site.rglob('*')):
    if p.suffix.lower() not in ('.html', '.css') or '.git' in p.parts:
        continue
    text = p.read_text(encoding='utf-8', errors='replace')
    pats = (SUB, LINK, STYLE) if p.suffix.lower() == '.html' else (CSSURL,)
    for n, line in enumerate(text.splitlines(), 1):
        if any(rx.search(line) for rx in pats):
            bad.append('%s:%d: %s' % (p, n, line.strip()[:120]))

if bad:
    print('off-site subresource found:')
    print('\n'.join(bad))
    sys.exit(1)
print('clean: no off-site subresources (outbound <a href> links are allowed)')
