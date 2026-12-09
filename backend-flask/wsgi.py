"""WSGI file for hosts such as PythonAnywhere:  from wsgi import application"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
os.chdir(HERE)

from app import app as application  # noqa: E402,F401
