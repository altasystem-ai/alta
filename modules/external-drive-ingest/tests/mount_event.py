#!/usr/bin/env python3
"""Offline launchd mount-event simulation; never loads a host LaunchAgent."""
import contextlib
import fcntl
import io
import os
from pathlib import Path
import plistlib
import runpy
import subprocess
import sys
import tempfile
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
m = runpy.run_path(str(ROOT / 'external-drive-ingest.sh'))
g = m['main'].__globals__
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp).resolve()   # macOS: TMPDIR is under /var, a symlink to /private/var (MountPoint is resolved)
    volumes = root / 'volumes'
    library = root / 'library'
    names = ['Card', 'Internal', 'Network', 'BackupRole', 'BackupMarker', 'BackupConfigured', 'Unknown']
    for name in names:
        (volumes / name).mkdir(parents=True)
        (volumes / name / 'photo.jpg').write_text(name)
    (volumes / 'BackupMarker' / 'Backups.backupdb').mkdir()
    (volumes / 'SystemLink').symlink_to('/')
    info = {name: dict(Internal=False, DeviceNode='/dev/disk9s1',
                      MountPoint=str(volumes / name)) for name in names}
    info['Internal']['Internal'] = True
    info['Network']['Network'] = True
    info['BackupRole']['APFSVolumeRole'] = ['Backup']
    original_stat = os.stat

    def volume_stat(path, *args, **kwargs):
        result = original_stat(path, *args, **kwargs)
        if Path(path).parent == volumes:
            fields = list(result)
            fields[2] += 1  # Simulate distinct devices without mounting anything.
            return os.stat_result(fields)
        return result

    def diskutil(argv, **kwargs):
        assert argv[:3] == ['/usr/sbin/diskutil', 'info', '-plist']
        if Path(argv[3]).name == 'Unknown':
            raise subprocess.CalledProcessError(1, argv)
        return plistlib.dumps(info[Path(argv[3]).name])

    def tmutil(argv, **kwargs):
        assert argv == ['/usr/bin/tmutil', 'destinationinfo', '-X']
        return subprocess.CompletedProcess(argv, 0, plistlib.dumps(
            {'Destinations': [{'MountPoint': str(volumes / 'BackupConfigured')}]}), b'')

    with patch.dict(os.environ, HOME=str(root / 'home'), EXTERNAL_DRIVE_VOLUMES=str(volumes),
                    ALTA_MEDIA_LIBRARY=str(library)), \
            patch.object(sys, 'argv', ['external-drive-ingest.sh', '--mount-event']), \
            patch('subprocess.check_output', side_effect=diskutil), \
            patch('subprocess.run', side_effect=tmutil), patch('os.stat', side_effect=volume_stat):
        assert m['main']() == 0
        assert [p.read_text() for p in library.iterdir()] == ['Card']
        assert m['main']() == 0
        assert len(list(library.iterdir())) == 1
        lockpath = root / 'home/.local/state/external-drive-ingest/import.lock'
        with lockpath.open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                assert m['main']() == 0
            assert 'already running' in output.getvalue()
        # A card plugged while another is copied: its own event leaves at the lock, the run that goes on takes it.
        real_copy = g['shutil'].copyfileobj

        def copy(inp, out):
            real_copy(inp, out)
            if not (volumes / 'Late').exists():
                info['Late'] = dict(info['Card'], MountPoint=str(volumes / 'Late'))
                (volumes / 'Late').mkdir()
                (volumes / 'Late' / 'photo.jpg').write_text('Late')
        with patch.object(g['shutil'], 'copyfileobj', copy):
            assert m['main']() == 0
        assert sorted(p.read_text() for p in library.iterdir()) == ['Card', 'Late']
        # Recovery after lock release, and fail-closed when backup metadata unavailable.
        assert m['main']() == 0
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, b'', b'Permission denied')):
            with contextlib.redirect_stderr(io.StringIO()):
                assert m['main']() == 1
        assert not m['eligible_volume'](Path('/'), [])
        with patch('os.stat', original_stat):
            assert not m['eligible_volume'](volumes / 'Card', [])
    # Execute the actual shell entry point with a harmless stand-in importer.
    entry = root / 'entry'
    entry.mkdir()
    (entry / 'external-drive-auto.sh').write_bytes((ROOT / 'external-drive-auto.sh').read_bytes())
    stub = entry / 'external-drive-ingest.sh'
    stub.write_text('#!/bin/sh\nprintf "%s\\n" "$@"\n')
    stub.chmod(0o755)
    result = subprocess.check_output(['/bin/sh', str(entry / 'external-drive-auto.sh'), '/Volumes/My Card'], text=True)
    assert result.splitlines() == ['--mount-event', '/Volumes/My Card']
    # where this platform keeps the rendered plist (~/Library/LaunchAgents on macOS; Linux: its systemd units' source)
    sys.path.insert(0, str(ROOT.parents[1] / 'engine' / 'lib'))
    import alta_platform
    installed = Path(alta_platform.user_services_dir()) / 'ai.altasystem.external-drive-ingest.plist'
    job = plistlib.loads(installed.read_bytes())
    assert job['StartOnMount'] is True
    assert job['ProgramArguments'] == [str(Path.home() / '.local/bin/external-drive-auto.sh')]
print('PASS simulated mount event: external only; system/internal/network/Time Machine/unknown skipped; repeat idempotent; concurrency lock/recovery; fail-closed; wrapper; rendered plist')
