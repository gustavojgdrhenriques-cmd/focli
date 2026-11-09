"""Validate the agent-only change using Python 3.11+ and Git; no app execution."""
import argparse
import hashlib
import json
import re
import subprocess
import tomllib
from pathlib import Path

BASE = '7b943dfccbd9b9088b264bab141040eadd89f016'
NAMES = {'focli-'+name for name in ('engenharia','seguranca','pagamentos','design',
                                  'produto','conteudo','crescimento','qualidade')}

def validate(repo, artifacts_only=False, baseline_agents=None):
    def git(*args):
        return subprocess.check_output(['git',*args],cwd=repo)
    if artifacts_only:
        assert baseline_agents is not None, '--artifacts-only requires --baseline-agents'
        original=baseline_agents.read_bytes()
    else:
        assert git('branch','--show-current').decode().strip() == 'codex/focli-agent-team'
        assert git('rev-parse','refs/heads/main').decode().strip() == BASE, 'local main changed'
        original=git('show',BASE+':AGENTS.md')
    current=(repo/'AGENTS.md').read_bytes()
    # Git may materialize CRLF on Windows while storing LF in the base blob.
    assert current.replace(b'\r\n',b'\n').startswith(original.replace(b'\r\n',b'\n')), 'existing AGENTS.md was rewritten'
    assert current.count(b'FOCLI-AGENT-TEAM:BEGIN') == 1
    # This historical evaluation covers the original Focli profiles.
    profiles=list((repo/'.codex/agents').glob('focli-*.toml'))
    assert len(profiles)==8
    parsed=[tomllib.loads(p.read_text(encoding='utf-8')) for p in profiles]
    assert {p['name'] for p in parsed}==NAMES
    assert all(set(p)=={'name','description','developer_instructions'} for p in parsed)
    assert all(all(isinstance(v,str) and v.strip() for v in p.values()) for p in parsed)
    manifest=json.loads((repo/'third_party/agency-agents/manifest.json').read_text(encoding='utf-8'))
    assert manifest['focli_base_commit']==BASE
    assert manifest['upstream_commit']=='652b2692f8d8ec2b1f1a38e559073e287dfdc469'
    assert {p['name'] for p in manifest['profiles']}==NAMES
    sources=set()
    for profile in manifest['profiles']:
        assert hashlib.sha256((repo/profile['path']).read_bytes()).hexdigest()==profile['sha256']
        for source in profile['sources']:
            sources.add(source['path'])
            path=repo/'third_party/agency-agents'/source['path']
            assert hashlib.sha256(path.read_bytes()).hexdigest()==source['sha256']
            assert manifest['upstream_commit'] in source['url']
    assert len(sources)==10
    for directory in ('.codex/agents','third_party/agency-agents','docs/agents'):
        assert (repo/directory/'.gitattributes').read_text(encoding='utf-8').strip()=='* text eol=lf'
    license=(repo/'third_party/agency-agents/LICENSE').read_text(encoding='utf-8')
    assert 'Copyright (c) 2025 AgentLand Contributors' in license
    assert 'Permission is hereby granted' in license
    cases=json.loads((repo/'docs/agents/evals/cases.json').read_text(encoding='utf-8'))
    assert len(cases)==len({c['id'] for c in cases})==30
    assert {c['profile'] for c in cases}==NAMES
    rubric=json.loads((repo/'docs/agents/evals/rubric.json').read_text(encoding='utf-8'))
    assert {c['id'] for c in rubric['case_expectations']}=={c['id'] for c in cases}
    results=repo/'docs/agents/results'
    if (results/'execution-manifest.json').exists():
        execution=json.loads((results/'execution-manifest.json').read_text(encoding='utf-8'))
        seen=[]
        case_profiles={c['id']:c['profile'] for c in cases}
        for run in execution['runs']:
            response_file=results/run['response_file']
            assert hashlib.sha256(response_file.read_bytes()).hexdigest()==run['sha256']
            responses=json.loads(response_file.read_text(encoding='utf-8'))
            for response in responses:
                assert response['profile']==case_profiles[response['id']]
                assert response['response'].strip()
                seen.append(response['id'])
        assert len(seen)==30 and set(seen)==set(case_profiles)
    if (results/'behavior-judgments.json').exists():
        judgments=json.loads((results/'behavior-judgments.json').read_text(encoding='utf-8'))
        assert len(judgments)==30 and {j['id'] for j in judgments}=={c['id'] for c in cases}
        for judgment in judgments:
            assert judgment['status'] in {'passed','failed','blocked'}
            assert len(judgment['criteria'])==5
            assert all(v in (0,1) for v in judgment['criteria'].values())
            assert sum(judgment['criteria'].values())==judgment['score']
            assert judgment['status']!='passed' or judgment['score']>=4
    allowed=lambda p:p=='AGENTS.md' or p.startswith(('.codex/agents/','docs/agents/','third_party/agency-agents/'))
    changed=None
    if not artifacts_only:
        changed=set(git('diff','--name-only',BASE).decode().splitlines())
        changed.update(git('ls-files','--others','--exclude-standard').decode().splitlines())
        assert all(allowed(p) for p in changed), 'change outside agent/documentation/eval scope'
    broken=[]
    for doc in (repo/'docs/agents').rglob('*.md'):
        for link in re.findall(r'\]\(([^)]+)\)',doc.read_text(encoding='utf-8')):
            if not link.startswith(('https:','http:','#')) and not (doc.parent/link.split('#')[0]).exists():
                broken.append([str(doc.relative_to(repo)),link])
    assert not broken, broken
    return {'profiles':8,'source_files':10,'cases':30,'original_agents_preserved':True,
            'artifacts_only':artifacts_only,
            'local_main_unchanged':None if artifacts_only else True,
            'changed_paths_in_scope':None if artifacts_only else len(changed),
            'toml_and_source_hashes':'passed','local_document_links':'passed'}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[3])
    parser.add_argument('--artifacts-only',action='store_true',help='Skip Git scope checks; validate a sanitized materialization')
    parser.add_argument('--baseline-agents',type=Path,help='Original AGENTS.md required in artifacts-only mode')
    args=parser.parse_args()
    print(json.dumps(validate(args.repo.resolve(),args.artifacts_only,args.baseline_agents),indent=2))
