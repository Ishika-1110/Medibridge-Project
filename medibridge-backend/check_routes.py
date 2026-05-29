import sys
import os

from app import create_app
app = create_app()

with open('routes.txt', 'w') as f:
    for rule in app.url_map.iter_rules():
        if "/ratings" in str(rule) or "/admin" in str(rule):
            f.write(f"{rule} -> {rule.endpoint}\n")
