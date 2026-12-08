from __future__ import annotations

from datetime import datetime, timedelta

from .step_01_init import ReportConfig, trace


def current_week(config: ReportConfig) -> int:
    delta = datetime.now() - config.project_start_date
    return (delta.days // 7) + 1


def week_range(config: ReportConfig, week_num: int) -> tuple[datetime, datetime]:
    week_start = config.project_start_date + timedelta(weeks=week_num - 1)
    return week_start, week_start + timedelta(days=6)


def run(config: ReportConfig, week_num: int | None) -> int:
    resolved = week_num or current_week(config)
    start, end = week_range(config, resolved)
    trace(
        config,
        "02StepTwoCalendar",
        {
            "week": resolved,
            "start": start.date().isoformat(),
            "end": end.date().isoformat(),
        },
    )
    return resolved

