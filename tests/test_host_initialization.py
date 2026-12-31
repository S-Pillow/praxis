import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from scripts import host_initialization as h
from scripts import framework_delivery as d

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/'framework/references'
K=dict(selected=True,role='direct',baseline='12',chapter21='inactive')

class StartupTests(unittest.TestCase):
    def build(self,p=P,**kw):
        return h.build(p,**(K|kw))
    def test_exact_bytes(self):
        text,meta=self.build()
        raw=(P/'canonical.md').read_bytes(); lines=raw.splitlines(keepends=True)
        self.assertEqual(hashlib.sha256(raw).hexdigest(),d.CANONICAL_SHA)
        plan=d.make_plan(d.Projection.load(P),'prerequisites',baseline='12',chapter21='inactive')
        expected=b''.join(plan.output(i) for i in range(1,len(plan.pages)+1))
        b2=b''.join(lines[1309:1334]); self.assertIn(b2,text)
        self.assertEqual(text.split(b'BEGIN STARTUP CANONICAL TEXT\n',1)[1].split(b'END STARTUP CANONICAL TEXT ',1)[0],expected+d.segment(lines,1310,1334))
        # Independently validate every RANGE interior against canonical source, not just markers.
        import re
        spans=list(re.finditer(rb'(?m)^RANGE (\d+)-(\d+) bytes=(\d+) sha256=([0-9a-f]{64})\n',text))
        observed=[]
        for m in spans:
            a,b,n=map(int,m.groups()[:3]); data=text[m.end():m.end()+n]
            self.assertEqual(data,b''.join(lines[a-1:b])); self.assertEqual(hashlib.sha256(data).hexdigest().encode(),m[4]); observed.extend(range(a,b+1))
        self.assertEqual(observed,[i for a,b in meta['ranges'] for i in range(a,b+1)])
        self.assertEqual(meta['body_sha256'], 'e56124c885bb68aac202fea8c758163e81d444a5246f869e4da6a96d79b88406')
        self.assertEqual(meta['plan_id'], '418c8a405cbb7b7d8c7afcde1157117533ba61b9831974662d9156483b38f3e8')
        self.assertIn((285,302), meta['ranges'])
        self.assertFalse(meta['actual_host_delivery_verified']); self.assertFalse(meta['authority_or_attention_established'])
    def test_recovery_guidance_precedes_canonical_body(self):
        text, _ = self.build()
        header = text.split(b'BEGIN STARTUP CANONICAL TEXT\n', 1)[0]
        for phrase in (b'one page per model-visible tool response', b'never batch pages',
                       b'before reading the PCR or observing the target',
                       b'recover the specific incomplete or missing page',
                       b'Do not use locally regenerated output'):
            self.assertIn(phrase, header)
        self.assertIn(b'If required text remains unavailable, stop.', header)

    def test_part1_locator_covers_all_rows_and_headings(self):
        packet, meta = self.build()
        locator = h.part1_locator(d.Projection.load(P))
        self.assertIn(locator, packet)
        self.assertEqual(d.sha(locator), meta['locator_sha256'])
        self.assertEqual(len(locator), meta['locator_bytes'])
        canonical = (P/'canonical.md').read_text(encoding='utf-8').splitlines()
        import re
        expected = [i for i in range(59, 590)
                    if canonical[i-1].strip() and
                    not re.fullmatch(r'[|:\- ]+', canonical[i-1].strip())]
        observed = [int(line.split(': ', 1)[0]) for line in locator.decode().splitlines()]
        self.assertEqual(observed, expected)
        for label in ('355: Negative-action verification',
                      '357: Cheap representative verification',
                      '369: Registered verification limitation'):
            self.assertIn(label, locator.decode())
        self.assertIn(b'navigation only; not canonical rule text', packet)
        self.assertLess(len(locator), 20000)

    def test_locator_is_not_canonical_frame_or_authority(self):
        packet, meta = self.build()
        body = packet.split(b'BEGIN STARTUP CANONICAL TEXT\n', 1)[1]
        self.assertNotIn(b'BEGIN PART 1 LOCATOR', body)
        self.assertFalse(meta['authority_or_attention_established'])
        self.assertIn(b'screen all Section 7 rows', packet)

    def test_default_cap_rejected(self):
        with self.assertRaises(ValueError): self.build(budget=32768,reserve=0)
    def test_boundary(self):
        text,_=self.build(); self.assertEqual(self.build(budget=len(text)+16384)[0],text)
        with self.assertRaises(ValueError): self.build(budget=len(text)+16383)
    def test_no_unselected_or_builder(self):
        self.assertIsNone(self.build(p=Path('missing'),selected=False)); self.assertIsNone(self.build(p=Path('missing'),role='builder'))
    def test_prompt_agent(self):
        text,meta=self.build(role='prompt-agent',chapter21='active'); self.assertIn(b'reader role: prompt-agent',text); self.assertIn((1120,1139),meta['ranges'])
    def test_unknown(self):
        _,m=self.build(baseline='unknown',chapter21='unknown'); self.assertIn((590,613),m['ranges']); self.assertIn((614,639),m['ranges']); self.assertIn((1120,1139),m['ranges'])
    def test_partition_fallback(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/'projection'; shutil.copytree(P,p); f=p/'core/sections-5-10.md'; f.write_bytes(f.read_bytes()[:-20]); text,m=self.build(p)
            self.assertEqual(m['mode'],'canonical-fallback-partition-unavailable'); self.assertIn((59,589),m['ranges']); self.assertIn((1310,1334),m['ranges']); self.assertLessEqual(len(text)+16384,262144)
    def test_index_fallback(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/'projection'; shutil.copytree(P,p); (p/'manifest.json').unlink(); _,m=self.build(p,baseline='unknown',chapter21='unknown'); self.assertEqual(m['mode'],'canonical-fallback-index-unavailable')
    def test_identity_fails(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/'projection'; shutil.copytree(P,p); f=p/'canonical.md'; f.write_bytes(f.read_bytes()+b'x')
            with self.assertRaises(ValueError): self.build(p)
            f.unlink()
            with self.assertRaises(OSError): self.build(p)
    def test_repeat_deterministic_not_a_receipt(self):
        self.assertEqual(self.build(),self.build())
    def test_cli_output_and_block(self):
        cmd=[sys.executable,'-I','-S','-B',str(ROOT/'scripts/host_initialization.py'),'--projection',str(P),'--selected','--role','direct','--baseline','12','--chapter21','inactive']
        # -I removes script dir from import path; run as trusted module via -B instead.
        cmd.remove('-I'); r=subprocess.run(cmd,capture_output=True); self.assertEqual(r.returncode,0,r.stderr); self.assertEqual(r.stdout,self.build()[0]); r=subprocess.run(cmd+['--budget','32768'],capture_output=True); self.assertEqual(r.returncode,2); self.assertEqual(r.stdout,b'')

    def test_stage_new_directory_only(self):
        packet,meta=self.build()
        with tempfile.TemporaryDirectory() as t:
            out=Path(t)/'startup'
            h.stage(out,packet,meta)
            self.assertEqual((out/'AGENTS.md').read_bytes(),packet)
            self.assertEqual((out/'.codex/config.toml').read_bytes(),b'project_doc_max_bytes = 262144\n')
            self.assertEqual(json.loads((out/'startup-expected.json').read_bytes())['packet_sha256'],meta['packet_sha256'])
            with self.assertRaises(FileExistsError): h.stage(out,b'wrong',meta)
            self.assertEqual((out/'AGENTS.md').read_bytes(),packet)

    def test_stage_cli_default_projection_and_exclusion(self):
        with tempfile.TemporaryDirectory() as t:
            out=Path(t)/'startup'
            cmd=[sys.executable,'-B',str(ROOT/'scripts/host_initialization.py'),'--baseline','12','--chapter21','inactive','--out',str(out)]
            for flags in (['--role','direct'],['--selected','--role','builder']):
                r=subprocess.run(cmd+flags,capture_output=True,cwd=t)
                self.assertEqual(r.returncode,0,r.stderr); self.assertFalse(out.exists())
            r=subprocess.run(cmd+['--selected','--role','direct'],capture_output=True,cwd=t)
            self.assertEqual(r.returncode,0,r.stderr)
            self.assertEqual((out/'AGENTS.md').read_bytes(),self.build()[0])
            r=subprocess.run(cmd+['--selected','--role','direct'],capture_output=True,cwd=t)
            self.assertEqual(r.returncode,2,r.stderr)
            self.assertEqual((out/'AGENTS.md').read_bytes(),self.build()[0])

if __name__=='__main__': unittest.main(verbosity=2)
