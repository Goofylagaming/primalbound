"""Run M24 genetics, persistence, audio, hybrid and every inherited regression."""
from __future__ import annotations
import argparse, hashlib, json, os, subprocess, sys
from pathlib import Path
from verify_m23 import CHECKS as M23_CHECKS, is_gdscript_cache_shutdown

BASELINE='eab60a2b297c66678d526a63a6c364743bb07803'
CHECKS=[
    ('genetics-test','[Primalbound World] M24 GENETICS PASS:',60),
    ('genetics-reload','[Primalbound World] M24 PERSISTENCE PASS: separate process',60),
    ('genetics-clock','[Primalbound World] M24 CLOCK PASS: separate process',60),
    ('genetics-ui','[Primalbound World] M24 UI PASS:',120),
    ('hybrid-abilities-test','[Primalbound World] M24 HYBRIDS PASS:',60),
]+M23_CHECKS

def main():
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
        if shutdown_cache:print('PASS nursery-ui / only Godot GDScript class-cache resources were retained at process shutdown',flush=True)
        print('\n'.join(line for line in result.stdout.splitlines() if '[Primalbound World]' in line) or 'PASS import',flush=True)
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    executable=Path(args.godot)
    metadata={'commit':commit,'baseline':BASELINE,'modes':[entry[0] for entry in CHECKS],'packaged':args.packaged,'executable_sha256':hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None}
    (report/'verification.json').write_text(json.dumps(metadata,indent=2)+'\n',encoding='utf-8')
    print('M24 verification complete',flush=True)
    return 0

if __name__=='__main__':sys.exit(main())
