from __future__ import annotations

from pathlib import Path

from . import legacy_weekly_report as legacy
from .step_01_init import ReportConfig, trace
from .step_04_shape import ReportState


def run(config: ReportConfig, state: ReportState, output_path: str | None) -> str:
    output = output_path or f"{config.reports_dir}/week-{state.week}-report.typ"
    legacy.REPO = config.repo
    legacy.PROJECT_START_DATE = config.project_start_date
    legacy.PROJECT_OWNER = config.project_owner
    legacy.PROJECT_NUMBER = config.project_number
    legacy.QWEN_MODEL = config.qwen_model
    content = legacy.generate_typst_report(
        week_num=state.week,
        completed=state.completed,
        incomplete=state.incomplete,
        future=state.future,
        all_open=state.all_open,
        output_path=output,
    )
    trace(
        config,
        "05StepFiveRender",
        {
            "output": output,
            "bytes": Path(output).stat().st_size if Path(output).exists() else len(content),
        },
    )
    return output
