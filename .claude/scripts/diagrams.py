#!/usr/bin/env python3
"""Keep the architecture diagrams in step with the code (ADR-0092).

  python3 -B .claude/scripts/diagrams.py stale [--since REF] [--json]
      Diagrams whose `Sources:` changed since the page's `verified_commit`, or since REF.
  python3 -B .claude/scripts/diagrams.py check
      Format, source paths, and the two generated pages. Exit code 1 on any problem.
  python3 -B .claude/scripts/diagrams.py build
      Rewrite the generated pages: the index (README.md) and the entity diagram (erd.md).
  python3 -B .claude/scripts/diagrams.py verify PAGE...
      Record the commit these pages were compared with: HEAD, or where the branch left
      origin/develop. Run it after the comparison.

Uses the standard library and git only.
"""
import argparse
from dataclasses import dataclass, field
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
PAGES = Path('apps/docs/docs/architecture/diagrams')
STATUSES = ('Implemented', 'Partial', 'Not used')
API_SCHEMA = Path('apps/api/prisma/schema')
NOTIFICATIONS_SCHEMA = Path('apps/notifications-service/prisma/schema.prisma')
GENERATED = ('README.md', 'erd.md')


@dataclass
class Diagram:
    page: str
    title: str
    status: str = ''
    sources: list = field(default_factory=list)
    mermaid: int = 0

    @property
    def anchor(self):
        return re.sub(r'[^\w\s-]', '', self.title.lower()).strip().replace(' ', '-')


@dataclass
class Page:
    name: str
    title: str
    verified: str
    diagrams: list


def git(root, *args):
    done = subprocess.run(['git', *args], cwd=root, capture_output=True, text=True)
    if done.returncode:
        raise SystemExit(f'git {" ".join(args)}: {done.stderr.strip()}')
    return done.stdout


def parse_page(path):
    text = path.read_text()
    verified = re.search(r'^verified_commit: ([0-9a-f]{7,40})$', text, re.M)
    title = re.search(r'^# (.+)$', text, re.M)
    diagrams, in_fence = [], False
    for line in text.splitlines():
        if line.startswith('```'):
            if line.strip() == '```mermaid' and diagrams:
                diagrams[-1].mermaid += 1
            in_fence = not in_fence
        elif in_fence:
            continue
        elif line.startswith('## '):
            diagrams.append(Diagram(path.name, line[3:].strip()))
        elif diagrams and line.startswith('Status: '):
            diagrams[-1].status = line[8:].strip()
        elif diagrams and line.startswith('Sources: '):
            diagrams[-1].sources = re.findall(r'`([^`]+)`', line)
    return Page(path.name, title.group(1) if title else '',
                verified.group(1) if verified else '', diagrams)


def load(root):
    return [parse_page(p) for p in sorted((root / PAGES).glob('[0-9][0-9]-*.md'))]


# --- Entity diagram, generated from the Prisma schemas -------------------------------------

SCALARS = {'String', 'Int', 'BigInt', 'Float', 'Decimal', 'Boolean', 'DateTime', 'Json', 'Bytes'}


def parse_prisma(text):
    """Models as {name: (columns, relations)}; relations are (target, optional, cascade)."""
    text = re.sub(r'//.*', '', text)
    models = {}
    for name, body in re.findall(r'^model (\w+) \{(.*?)^\}', text, re.M | re.S):
        composite = re.search(r'@@id\(\[([^\]]+)\]', body)
        ids = {c.strip() for c in composite.group(1).split(',')} if composite else set()
        foreign, relations, columns = set(), [], []
        for keys, line in ((re.search(r'@relation\([^)]*fields: \[([^\]]+)\]', row), row)
                           for row in body.splitlines()):
            if keys:
                names = [k.strip() for k in keys.group(1).split(',')]
                foreign.update(names)
                target = line.split()[1]
                relations.append((target.rstrip('?'), target.endswith('?'), names))
        for row in body.splitlines():
            parts = row.split()
            if len(parts) < 2 or parts[0].startswith('@@') or '@relation' in row:
                continue
            column, kind = parts[0], parts[1]
            base = kind.rstrip('?').removesuffix('[]')
            is_enum = re.search(rf'^enum {base} \{{', text, re.M) is not None
            if base not in SCALARS and not is_enum:
                continue
            marks = [mark for mark, on in (
                ('PK', ' @id' in row or column in ids),
                ('FK', column in foreign),
                ('UK', ' @unique' in row)) if on]
            columns.append((base + ('_list' if kind.endswith('[]') else ''), column, marks,
                            kind.endswith('?')))
        models[name] = (columns, relations)
    return models


def erd_block(models, names):
    lines = ['```mermaid', 'erDiagram']
    for name in names:
        columns, relations = models[name]
        for target, optional, keys in relations:
            left = '|o' if optional else '||'
            alone = len(keys) == 1 and any(
                column == keys[0] and ('UK' in marks or marks[:1] == ['PK'] and
                                       sum('PK' in c[2] for c in columns) == 1)
                for _, column, marks, _ in columns)
            lines.append(f'  {target} {left}--{"o|" if alone else "o{"} {name} : "{", ".join(keys)}"')
    for name in names:
        lines.append(f'  {name} {{')
        for kind, column, marks, optional in models[name][0]:
            tail = (' ' + ', '.join(marks) if marks else '') + (' "nullable"' if optional else '')
            lines.append(f'    {kind} {column}{tail}')
        lines.append('  }')
    return '\n'.join([*lines, '```'])


def render_erd(root):
    files = sorted((root / API_SCHEMA).glob('*.prisma'))
    api = parse_prisma('\n'.join(f.read_text() for f in files))
    own = parse_prisma((root / NOTIFICATIONS_SCHEMA).read_text())
    out = [
        '---', 'title: Entity relationship diagram', 'sidebar_position: 10', '---', '',
        '# Entity relationship diagram', '',
        'Generated by `.claude/scripts/diagrams.py build` from the Prisma schemas. Do not edit it by '
        'hand.', '',
        f'The API database has {len(api)} tables and the notifications database has {len(own)}. '
        'Tables are grouped by schema file. A table from another group appears by name only.', '',
    ]
    for file in files:
        names = [n for n in re.findall(r'^model (\w+) \{', file.read_text(), re.M)]
        if names:
            out += [f'## {file.stem.capitalize()}', '', f'`{file.relative_to(root)}`', '',
                    erd_block(api, names), '']
    out += ['## Notifications service', '',
            f'`{NOTIFICATIONS_SCHEMA}`. `userId` refers to the API database without a foreign key.',
            '', erd_block(own, list(own)), '']
    return '\n'.join(out)


# --- Index ----------------------------------------------------------------------------------

def render_index(pages):
    every = [d for p in pages for d in p.diagrams]
    counts = ', '.join(f'{sum(d.status == s for d in every)} {s.lower()}' for s in STATUSES)
    out = [
        '---', 'title: Architecture diagrams', 'sidebar_position: 0', '---', '',
        '# Architecture diagrams', '',
        'Generated by `.claude/scripts/diagrams.py build`. Edit the pages it lists, not this one.', '',
        f'{len(every)} topics: {counts}. The complete table structure is in the '
        '[entity relationship diagram](./erd.md).', '',
        'Each topic names its status and the files it was drawn from. "Partial" means that a part of '
        'it works today. "Not used" means that the pattern is absent; the page then shows what '
        'Bitrate does today. Dashed shapes with a dashed border do not exist yet.', '',
        '`/br-sync-docs` compares the diagrams with the code and updates them '
        '([ADR-0092](../0092-architecture-diagrams-as-synced-docs.md)).', '',
    ]
    for page in pages:
        out += [f'## {page.title}', '', '| Topic | Status |', '|---|---|']
        out += [f'| [{d.title}](./{page.name}#{d.anchor}) | {d.status} |' for d in page.diagrams]
        out.append('')
    return '\n'.join(out)


def generated(root):
    return {'README.md': render_index(load(root)), 'erd.md': render_erd(root)}


# --- Commands -------------------------------------------------------------------------------

def find_problems(root):
    problems = []
    pages = load(root)
    if not pages:
        problems.append(f'{PAGES}: no diagram pages')
    for page in pages:
        where = PAGES / page.name
        if not page.verified:
            problems.append(f'{where}: no verified_commit in the front matter')
        for d in page.diagrams:
            if d.status not in STATUSES:
                problems.append(f'{where} "{d.title}": status "{d.status}" is not one of {STATUSES}')
            if not d.mermaid:
                problems.append(f'{where} "{d.title}": no mermaid block')
            if not d.sources:
                problems.append(f'{where} "{d.title}": no Sources line')
            problems += [f'{where} "{d.title}": source {s} does not exist'
                         for s in d.sources if not (root / s).exists()]
    for name, expected in generated(root).items():
        file = root / PAGES / name
        if not file.exists() or file.read_text() != expected:
            problems.append(f'{PAGES / name}: out of date, run diagrams.py build')
    return problems


def find_stale(root, since=None):
    """Diagrams with changed sources, each with the files that changed (tests left out)."""
    stale = []
    for page in load(root):
        base = since or page.verified
        if not base:
            continue
        changed = [f for f in git(root, 'diff', '--name-only', base, '--').splitlines()
                   if not re.search(r'[.-](spec|test|fixtures?|stories)\.|/__tests__/|CHANGELOG', f)]
        for d in page.diagrams:
            hits = [f for f in changed
                    if any(f == s or f.startswith(s.rstrip('/') + '/') for s in d.sources)]
            if hits:
                stale.append({'page': str(PAGES / page.name), 'diagram': d.title,
                              'since': base, 'changed': hits})
    return stale


def set_verified(root, names):
    # A branch commit disappears in a squash merge, so record the commit shared with develop.
    # That is at most too early: it can list a diagram again, never hide one.
    shared = subprocess.run(['git', 'merge-base', 'HEAD', 'origin/develop'], cwd=root,
                            capture_output=True, text=True).stdout.strip()
    head = git(root, 'rev-parse', '--short=9', shared or 'HEAD').strip()
    for name in names:
        file = root / PAGES / Path(name).name
        text, count = re.subn(r'^verified_commit: .*$', f'verified_commit: {head}',
                              file.read_text(), count=1, flags=re.M)
        if not count:
            raise SystemExit(f'{file}: no verified_commit in the front matter')
        file.write_text(text)
    return head


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest='command', required=True)
    stale = commands.add_parser('stale')
    stale.add_argument('--since')
    stale.add_argument('--json', action='store_true')
    commands.add_parser('check')
    commands.add_parser('build')
    commands.add_parser('verify').add_argument('pages', nargs='+')
    args = parser.parse_args()

    if args.command == 'stale':
        found = find_stale(ROOT, args.since)
        if args.json:
            print(json.dumps(found, indent=2))
        else:
            for item in found:
                shown = ', '.join(item['changed'][:5])
                more = len(item['changed']) - 5
                print(f'{item["page"]} "{item["diagram"]}" since {item["since"]}: '
                      f'{shown}{f" and {more} more" if more > 0 else ""}')
            print(f'{len(found)} diagram(s) to compare with the code')
        return 0
    if args.command == 'check':
        problems = find_problems(ROOT)
        print('\n'.join(problems) if problems else 'Diagrams: no problems')
        return 1 if problems else 0
    if args.command == 'build':
        for name, text in generated(ROOT).items():
            (ROOT / PAGES / name).write_text(text)
        print('Rewrote ' + ', '.join(GENERATED))
        return 0
    print(f'Verified at {set_verified(ROOT, args.pages)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
