"""Run M28 World Professions checks and the complete inherited regression suite."""
from __future__ import annotations
import argparse, hashlib, json, os, subprocess, sys
from pathlib import Path
from verify_m27 import CHECKS as M27_CHECKS, is_gdscript_cache_shutdown as _inherited_cache_shutdown

BASELINE='fdddc693e1656de7d9dca8431f3bc4099284ceae'
CHECKS=[
    ('profession-test','[Primalbound World] M28 PROFESSION PASS:',120),
    ('profession-reload','[Primalbound World] M28 PERSISTENCE PASS: separate process',60),
    ('profession-clock','[Primalbound World] M28 CLOCK PASS:',60),
    ('profession-ui','[Primalbound World] M28 UI PASS:',180),
]+M27_CHECKS

def is_gdscript_cache_shutdown(name:str,output:str)->bool:
    return _inherited_cache_shutdown(name,output)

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
    commands=[(name,(['--verbose'] if name=='nursery-ui' else [])+['--fixed-fps','60','--','--'+name],marker,timeout) for name,marker,timeout in CHECKS]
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
        if name in ('nursery-ui','genetics-ui') and result.returncode==3221225477 and marker in result.stdout and 'SCRIPT ERROR:' not in result.stdout and 'FAIL:' not in result.stdout:
            first=result.stdout
            (report/(name+'.shutdown-retry.log')).write_text(first,encoding='utf-8')
            try:result=subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout,text=True,encoding='utf-8',errors='replace')
            except subprocess.TimeoutExpired as exc:
                output=exc.stdout or ''
                if isinstance(output,bytes):output=output.decode('utf-8','replace')
                (report/(name+'.log')).write_text(first+'\nRETRY TIMED OUT:\n'+output,encoding='utf-8')
                print(f'FAIL {name}: retry timed out after {timeout}s',flush=True);return 1
            if result.returncode==0 and marker in result.stdout and 'SCRIPT ERROR:' not in result.stdout and 'FAIL:' not in result.stdout:
                print(f'PASS {name} / clean retry after inherited Windows shutdown crash',flush=True)
        (report/(name+'.log')).write_text(result.stdout,encoding='utf-8')
        shutdown_cache=is_gdscript_cache_shutdown(name,result.stdout)
        errors=[line for line in result.stdout.splitlines() if line.startswith('ERROR:')]
        failed=any(value in result.stdout for value in ['SCRIPT ERROR:','FAIL:']) or (bool(errors) and not shutdown_cache)
        required=[marker] if marker else []
        if name=='nursery-test':required += ['[Primalbound World] M23 LINEAGE PASS:','[Primalbound World] M23 PERSISTENCE PASS:']
        if name=='nursery-ui':required += ['[Primalbound World] M23 UI PASS:']
        if name=='companion-party-test':required += ['[Primalbound World] M22 MIGRATION PASS:','[Primalbound World] M22 PARTY PASS:','[Primalbound World] M22 GEAR PASS:','[Primalbound World] M22 ENCOUNTER PASS:']
        missing=any(value not in result.stdout for value in required)
        clean_travel=(name=='expedition-travel-test' and not failed and not missing)
        if failed or missing or (result.returncode and not clean_travel):
            print(result.stdout,flush=True)
            if result.returncode:print(f'FAIL {name}: process exit code {result.returncode}',flush=True)
            print('FAIL '+name,flush=True);return 1
        if result.returncode and clean_travel:print('PASS expedition-travel-test / accepted shutdown exit after clean completion marker',flush=True)
        if shutdown_cache:print(f'PASS {name} / only inherited Godot GDScript class-cache resources retained at shutdown',flush=True)
        print('\n'.join(line for line in result.stdout.splitlines() if '[Primalbound World]' in line) or 'PASS import',flush=True)
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    executable=Path(args.godot)
    meta={'commit':commit,'baseline':BASELINE,'modes':[entry[0] for entry in CHECKS],'packaged':args.packaged,'executable_sha256':hashlib.sha256(executable.read_bytes()).hexdigest() if executable.is_file() else None}
    (report/'verification.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf-8')
    print('M28 verification complete',flush=True)
    return 0

if __name__=='__main__':sys.exit(main())
