#!/usr/bin/env python3
"""Compatibility entrypoint for the reusable kanban report pipeline."""

from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))

from kanban_report.cli import main


if __name__ == "__main__":
    main()
