.PHONY: run test lint check

run:
	PORT=8060 bash start.sh

lint:
	python3 -m py_compile app/main.py app/engine.py app/hands.py

test:
	PYTHONPATH=. .venv/bin/pytest -v

check: lint test
