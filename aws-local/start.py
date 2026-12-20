"""Run AWS Chalice's own local server, without AWS credentials or Docker."""
from pathlib import Path
import os
import sys
from chalice.cli import main

os.chdir(Path(__file__).resolve().parent)
sys.argv = ['chalice', 'local', '--host', '127.0.0.1', '--port', '8766', '--no-autoreload']
main()
