"""Behaviour of .claude/scripts/diagrams.py on a small temporary repository."""
import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[2] / 'scripts/diagrams.py'
spec = importlib.util.spec_from_file_location('diagrams', SCRIPT)
diagrams = importlib.util.module_from_spec(spec)
import sys  # noqa: E402  dataclasses look the module up by name
sys.modules['diagrams'] = diagrams
spec.loader.exec_module(diagrams)

PAGE = '''---
sidebar_position: 1
verified_commit: {commit}
---

# System

## Queues

Status: Implemented

```mermaid
flowchart LR
  a --> b
```

Sources: `src/queues`

## Edge

Status: Implemented

```mermaid
flowchart LR
  c --> d
```

Sources: `src/edge.conf`
'''


class DiagramsTest(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.root = Path(self.folder.name)
        self.addCleanup(self.folder.cleanup)
        self.write('src/queues/a.ts', 'one')
        self.write('src/edge.conf', 'one')
        self.write(str(diagrams.API_SCHEMA / 'user.prisma'),
                   'model User {\n id String @id\n posts Post[]\n}\n'
                   'model Post {\n id String @id\n userId String?\n'
                   ' user User? @relation(fields: [userId], references: [id])\n}\n')
        self.write(str(diagrams.NOTIFICATIONS_SCHEMA), 'model Note {\n id String @id\n}\n')
        self.git('init', '-q')
        self.commit()
        self.page = diagrams.PAGES / '01-system.md'
        self.write(str(self.page), PAGE.format(commit=self.head()))
        self.build()
        self.commit()

    def write(self, name, text):
        file = self.root / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text)

    def git(self, *args):
        return subprocess.run(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', *args],
                              cwd=self.root, check=True, capture_output=True, text=True).stdout

    def commit(self):
        self.git('add', '-A')
        self.git('commit', '-qm', 'x')

    def head(self):
        return self.git('rev-parse', 'HEAD').strip()

    def build(self):
        for name, text in diagrams.generated(self.root).items():
            self.write(str(diagrams.PAGES / name), text)

    def test_clean_repository(self):
        self.assertEqual(diagrams.find_problems(self.root), [])
        self.assertEqual(diagrams.find_stale(self.root), [])

    def test_only_the_diagram_with_a_changed_source_is_stale(self):
        self.write('src/queues/b.ts', 'new')
        self.commit()
        stale = diagrams.find_stale(self.root)
        self.assertEqual([s['diagram'] for s in stale], ['Queues'])
        self.assertEqual(stale[0]['changed'], ['src/queues/b.ts'])

    def test_a_changed_test_file_is_ignored(self):
        self.write('src/queues/a.unit-spec.ts', 'new')
        self.commit()
        self.assertEqual(diagrams.find_stale(self.root), [])

    def test_verify_clears_the_list(self):
        self.write('src/edge.conf', 'two')
        self.commit()
        diagrams.set_verified(self.root, [self.page.name])
        self.assertEqual(diagrams.find_stale(self.root), [])

    def test_a_removed_source_is_a_problem(self):
        (self.root / 'src/edge.conf').unlink()
        self.assertTrue(any('src/edge.conf does not exist' in p
                            for p in diagrams.find_problems(self.root)))

    def test_a_schema_change_needs_a_build(self):
        schema = self.root / diagrams.NOTIFICATIONS_SCHEMA
        schema.write_text('model Note {\n id String @id\n text String\n}\n')
        self.assertTrue(any('erd.md: out of date' in p for p in diagrams.find_problems(self.root)))
        self.build()
        self.assertEqual(diagrams.find_problems(self.root), [])

    def test_relations_and_keys(self):
        erd = (self.root / diagrams.PAGES / 'erd.md').read_text()
        self.assertIn('User |o--o{ Post : "userId"', erd)
        self.assertIn('String userId FK "nullable"', erd)


if __name__ == '__main__':
    unittest.main()
