"""Run M29 Field Contracts and the complete inherited M28 regression suite."""
from __future__ import annotations
import argparse, hashlib, json, os, re, subprocess, sys
from pathlib import Path
from verify_m28 import CHECKS as M28_CHECKS, is_gdscript_cache_shutdown as _inherited_cache_shutdown

BASELINE='0f26bb9db5971a49a3245e4e72ff412eaccf922d'
_CHECKS=[
    ('contracts-test','[Primalbound World] M29 CONTRACT PASS:',90),
    ('contracts-reload','[Primalbound World] M29 PERSISTENCE PASS: separate process',60),
    ('contracts-clock','[Primalbound World] M29 CLOCK PASS:',60),
    ('contracts-ui','[Primalbound World] M29 UI PASS:',180),
]+M28_CHECKS
CHECKS=[]
_seen_checks:set[str]=set()
for _check in _CHECKS:
    if _check[0] not in _seen_checks:
        CHECKS.append(_check)
        _seen_checks.add(_check[0])

def is_gdscript_cache_shutdown(name:str,output:str)->bool:
    if _inherited_cache_shutdown(name,output):return True
    markers={'contracts-ui':'[Primalbound World] M29 UI PASS:','genetics-ui':'[Primalbound World] M24 UI PASS:'}
    if name not in markers or markers[name] not in output:return False
    errors=[line for line in output.splitlines() if line.startswith('ERROR:')]
    if len(errors)!=1:return False
    match=re.fullmatch(r'ERROR: (\d+) resources still in use at exit\.',errors[0])
    if not match:return False
    resources=[line for line in output.splitlines() if line.startswith('Resource still in use: ')]
    if len(resources)!=int(match.group(1)) or not resources:return False
    if any(not re.fullmatch(r'Resource still in use: res://scripts/[A-Za-z0-9_./-]+\.gd \(GDScript\)',line) for line in resources):return False
    leaked=[line for line in output.splitlines() if line.startswith('Leaked instance: ')]
    types=[re.match(r'Leaked instance: ([^:]+):',line).group(1) for line in leaked if re.match(r'Leaked instance: ([^:]+):',line)]
    if len(types)!=len(leaked) or types.count('GDScript')!=int(match.group(1)) or types.count('GDScriptNativeClass')!=3 or len(types)!=int(match.group(1))+3:return False
    warnings=[line for line in output.splitlines() if re.fullmatch(r'WARNING: \d+ ObjectDB instances were leaked at exit(?: \(run with `--verbose` for details\)\.)?',line)]
    if len(warnings)!=1 or int(re.search(r'WARNING: (\d+)',warnings[0]).group(1))!=len(leaked):return False
    return not any('SCRIPT ERROR:' in line or 'FAIL:' in line for line in output.splitlines())

def main():
    if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8',errors='replace')
    parser=argparse.ArgumentParser()
    parser.add_argument('--godot',required=True)
    parser.add_argument('--packaged',action='store_true')
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    report=root/'reports'/('windows' if args.packaged else 'source')
    report.mkdir(parents=True,exist_ok=True)
    profile=root/'build'/('test-profile-windows' if args.packaged else 'test-profile-source')
    profile.mkdir(parents=True,exist_ok=True)
    env=dict(os.environ,APPDATA=str(profile),LOCALAPPDATA=str(profile),XDG_DATA_HOME=str(profile),XDG_CONFIG_HOME=str(profile),GODOT_SILENCE_ROOT_WARNING='1')
    commands=[(name,(['--verbose'] if name in ('nursery-ui','genetics-ui','contracts-ui') else [])+['--fixed-fps','60','--','--'+name],marker,timeout) for name,marker,timeout in CHECKS]
    if not args.packaged:commands.insert(0,('import',['--editor','--quit'],'',300))
    for name,flags,marker,timeout in commands:
        command=[args.godot,'--headless']+([] if args.packaged else ['--path',str(root)])+flags
        try:result=subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout,text=True,encoding='utf-8',errors='replace')
        except subprocess.TimeoutExpired as exc:
            output=exc.stdout or ''
            if isinstance(output,bytes):output=output.decode('utf-8','replace')
            (report/(name+'.log')).write_text(output,encoding='utf-8')
            print(output,flush=True);print(f'FAIL {name}: timed out after {timeout}s',flush=True);return 1
        except OSError as exc:print(f'FAIL {name}: {exc}',flush=True);return 1
        if name in ('nursery-ui','genetics-ui','contracts-ui') and result.returncode==3221225477 and marker in result.stdout and 'SCRIPT ERROR:' not in result.stdout and 'FAIL:' not in result.stdout:
            for attempt in range(1,4):
                (report/(name+f'.shutdown-retry-{attempt}.log')).write_text(result.stdout,encoding='utf-8')
                try:retry=subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout,text=True,encoding='utf-8',errors='replace')
                except subprocess.TimeoutExpired as exc:
                    output=exc.stdout or ''
                    if isinstance(output,bytes):output=output.decode('utf-8','replace')
                    (report/(name+'.log')).write_text(result.stdout+'\nRETRY TIMED OUT:\n'+output,encoding='utf-8')
                    print(f'FAIL {name}: retry {attempt} timed out after {timeout}s',flush=True);return 1
                result=retry
                if result.returncode==0 and marker in result.stdout and 'SCRIPT ERROR:' not in result.stdout and 'FAIL:' not in result.stdout:
                    print(f'PASS {name} / clean retry {attempt} after inherited Windows shutdown crash',flush=True)
                    break
                if result.returncode!=3221225477 or marker not in result.stdout or 'SCRIPT ERROR:' in result.stdout or 'FAIL:' in result.stdout or not is_gdscript_cache_shutdown(name,result.stdout):
                    break
        (report/(name+'.log')).write_text(result.stdout,encoding='utf-8')
        shutdown_cache=is_gdscript_cache_shutdown(name,result.stdout)
        errors=[line for line in result.stdout.splitlines() if line.startswith('ERROR:')]
        failed=any(value in result.stdout for value in ['SCRIPT ERROR:','FAIL:']) or (bool(errors) and not shutdown_cache)
        if (marker and marker not in result.stdout) or failed or result.returncode:
            print(result.stdout,flush=True)
            if result.returncode:print(f'FAIL {name}: process exit code {result.returncode}',flush=True)
            print('FAIL '+name,flush=True);return 1
        if shutdown_cache:print(f'PASS {name} / only inherited Godot GDScript class-cache resources retained at shutdown',flush=True)
        print('\n'.join(line for line in result.stdout.splitlines() if '[Primalbound World]' in line) or 'PASS import',flush=True)
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    executable=Path(args.godot)
    meta={'commit':commit,'baseline':BASELINE,'modes':[entry[0] for entry in CHECKS],'packaged':args.packaged,'executable_sha256':hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None}
    (report/'verification.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf-8')
    print('M29 verification complete',flush=True)
    return 0

if __name__=='__main__':sys.exit(main())
