"""Build the exact Lambda deployment bundle from the verified frontend."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import sys

root = Path(__file__).resolve().parent.parent
dist = root / 'dist'
if not (dist / 'index.html').is_file():
    sys.exit('Build the frontend with npm ci and npm run build first.')
output = root / 'infra' / 'lambda-package.zip'
with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
    for filename in ['core.py', 'aws_handler.py']:
        archive.write(root / 'backend' / filename, filename)
    for file in sorted(dist.rglob('*')):
        if file.is_file():
            archive.write(file, 'site/' + file.relative_to(dist).as_posix())
print(hashlib.sha256(output.read_bytes()).hexdigest())
