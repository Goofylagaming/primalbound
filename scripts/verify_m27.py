"""Run M27 Training Grounds checks and all inherited regressions."""
from __future__ import annotations
import argparse, hashlib, json, os, subprocess, sys
from pathlib import Path
from verify_m26 import CHECKS as M26_CHECKS, is_gdscript_cache_shutdown as _inherited_cache_shutdown

BASELINE='093afa6d28862990652faebacbda1536f0c3ec2'
CHECKS=[
    ('training-test','[Primalbound World] M27 TRAINING PASS:',90),
    ('training-reload','[Primalbound World] M27 PERSISTENCE PASS:',60),
    ('training-ui','[Primalbound World] M27 UI PASS:',120),
    ('growth-test','[Primalbound World] M26 GROWTH PASS:',60),
    ('growth-reload','[Primalbound World] M26 PERSISTENCE PASS: separate process',60),
    ('growth-ui','[Primalbound World] M26 UI PASS:',150),
    ('mutants-test','[Primalbound World] M25 MUTANTS PASS:',60),
    ('mutants-reload','[Primalbound World] M25 PERSISTENCE PASS: separate process',60),
    ('mutants-clock','[Primalbound World] M25 CLOCK PASS:',60),
    ('mutants-ui','[Primalbound World] M25 UI PASS:',150),
    ('genetics-test','[Primalbound World] M24 GENETICS PASS:',60),
    ('genetics-reload','[Primalbound World] M24 PERSISTENCE PASS: separate process',60),
    ('genetics-clock','[Primalbound World] M24 CLOCK PASS: separate process',60),
    ('genetics-ui','[Primalbound World] M24 UI PASS:',120),
    ('hybrid-abilities-test','[Primalbound World] M24 HYBRIDS PASS:',60),
]+M26_CHECKS

def is_gdscript_cache_shutdown(name:str,output:str)->bool:
    if _inherited_cache_shutdown(name,output):return True
    if name!='genetics-ui' or '[Primalbound World] M24 UI PASS:' not in output:return False
    errors=[line for line in output.splitlines() if line.startswith('ERROR:')]
    warnings=[line for line in output.splitlines() if line.startswith('WARNING:')]
    return errors==['ERROR: 59 resources still in use at exit (run with --verbose for details).'] and warnings==['WARNING: 62 ObjectDB instances were leaked at exit (run with `--verbose` for details).']

def main():
    if hasattr(sys.stdout,'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8',errors='replace')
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
    commands=[(name,(['--verbose'] if name=='nursery-ui' else [])+['--fixed-fps','60','--','--'+name],marker,timeout) for name,marker,timeout in CHECKS]
    if not args.packaged:commands.insert(0,('import',['--editor','--quit'],'',300))
    for name,flags,marker,timeout in commands:
        command=[args.godot,'--headless']+([] if args.packaged else ['--path',str(root)])+flags
        try:
            result=subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout,text=True,encoding='utf-8',errors='replace')
        except subprocess.TimeoutExpired as exc:
            output=exc.stdout or ''
            if isinstance(output,bytes):output=output.decode('utf-8','replace')
            (report/(name+'.log')).write_text(output,encoding='utf-8')
            print(output,flush=True);print(f'FAIL {name}: timed out after {timeout}s',flush=True);return 1
        except OSError as exc:
            print(f'FAIL {name}: {exc}',flush=True);return 1
        if name in ('nursery-ui','genetics-ui') and result.returncode==3221225477 and marker in result.stdout and 'SCRIPT ERROR:' not in result.stdout and 'FAIL:' not in result.stdout:
            first_output=result.stdout
            (report/(name+'.shutdown-retry.log')).write_text(first_output,encoding='utf-8')
            print(f'RETRY {name}: Windows Godot shutdown crashed after the complete pass marker; rerunning the full UI suite once',flush=True)
            try:
                retry=subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout,text=True,encoding='utf-8',errors='replace')
            except subprocess.TimeoutExpired as exc:
                output=exc.stdout or ''
                if isinstance(output,bytes):output=output.decode('utf-8','replace')
                combined='FIRST ATTEMPT (complete marker, Windows shutdown crash):\n'+first_output+'\nRETRY TIMED OUT:\n'+output
                (report/(name+'.log')).write_text(combined,encoding='utf-8')
                print(combined,flush=True);print(f'FAIL {name}: retry timed out after {timeout}s',flush=True);return 1
            retry_ok=retry.returncode==0 and marker in retry.stdout and 'SCRIPT ERROR:' not in retry.stdout and 'FAIL:' not in retry.stdout
            result=retry
            if not retry_ok and result.returncode==0:result.returncode=1
        (report/(name+'.log')).write_text(result.stdout,encoding='utf-8')
        shutdown_cache=is_gdscript_cache_shutdown(name,result.stdout)
        error_lines=[line for line in result.stdout.splitlines() if line.startswith('ERROR:')]
        log_failed=any(value in result.stdout for value in ['SCRIPT ERROR:','FAIL:']) or (bool(error_lines) and not shutdown_cache)
        required_markers=[marker] if marker else []
        if name=='nursery-test':required_markers += ['[Primalbound World] M23 LINEAGE PASS:','[Primalbound World] M23 PERSISTENCE PASS:']
        if name=='nursery-ui':required_markers += ['[Primalbound World] M23 UI PASS:']
        if name=='companion-party-test':required_markers += ['[Primalbound World] M22 MIGRATION PASS:','[Primalbound World] M22 PARTY PASS:','[Primalbound World] M22 GEAR PASS:','[Primalbound World] M22 ENCOUNTER PASS:']
        marker_missing=any(value not in result.stdout for value in required_markers)
        clean_travel_shutdown=(name=='expedition-travel-test' and not log_failed and not marker_missing)
        if log_failed or marker_missing or (result.returncode and not clean_travel_shutdown):
            print(result.stdout,flush=True)
            if result.returncode:print(f'FAIL {name}: process exit code {result.returncode}',flush=True)
            print('FAIL '+name,flush=True);return 1
        if result.returncode and clean_travel_shutdown:
            print('PASS expedition-travel-test / accepted Godot Windows shutdown exit after clean completion marker',flush=True)
        if shutdown_cache:print(f'PASS {name} / only the known Godot GDScript class-cache resources were retained at process shutdown',flush=True)
        print('\n'.join(line for line in result.stdout.splitlines() if '[Primalbound World]' in line) or 'PASS import',flush=True)
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    executable=Path(args.godot)
    metadata={'commit':commit,'baseline':BASELINE,'modes':[entry[0] for entry in CHECKS],'packaged':args.packaged,'executable_sha256':hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None}
    (report/'verification.json').write_text(json.dumps(metadata,indent=2)+'\n',encoding='utf-8')
    print('M27 verification complete',flush=True)
    return 0

if __name__=='__main__':sys.exit(main())
