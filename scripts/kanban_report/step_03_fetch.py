from __future__ import annotations

from . import legacy_weekly_report as legacy
from .step_01_init import ReportConfig, trace


def run(config: ReportConfig, week_num: int) -> tuple[list, list, list, list]:
    legacy.REPO = config.repo
    legacy.PROJECT_START_DATE = config.project_start_date
    legacy.PROJECT_OWNER = config.project_owner
    legacy.PROJECT_NUMBER = config.project_number
    legacy.QWEN_MODEL = config.qwen_model
    completed, incomplete, future = legacy.get_issues_by_week(week_num)
    all_open = legacy.get_all_open_issues()
    trace(
        config,
        "03StepThreeFetch",
        {
            "completed": len(completed),
            "incomplete": len(incomplete),
            "future": len(future),
            "all_open": len(all_open),
        },
    )
    return completed, incomplete, future, all_open
