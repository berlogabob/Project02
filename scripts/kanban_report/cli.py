from __future__ import annotations

import argparse

from . import step_01_init, step_02_calendar, step_03_fetch
from . import step_04_shape, step_05_render, step_06_compile, step_07_tidy


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate weekly Typst report from GitHub kanban issues"
    )
    parser.add_argument("--week", "-w", type=int, default=None)
    parser.add_argument("--output", "-o", type=str, default=None)
    args = parser.parse_args()

    config = step_01_init.run(step_01_init.from_env())
    week = step_02_calendar.run(config, args.week)

    print(f"Generating weekly report for week {week}")
    completed, incomplete, future, all_open = step_03_fetch.run(config, week)
    print(f"completed={len(completed)} incomplete={len(incomplete)} future={len(future)}")

    state = step_04_shape.run(config, week, completed, incomplete, future, all_open)
    typ_path = step_05_render.run(config, state, args.output)
    pdf_path = step_06_compile.run(config, typ_path)
    step_07_tidy.run(config, typ_path, pdf_path)
    print(f"Generated {pdf_path}")

