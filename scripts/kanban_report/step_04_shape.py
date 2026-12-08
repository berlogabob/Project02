from __future__ import annotations

from dataclasses import dataclass

from .step_01_init import ReportConfig, trace


@dataclass
class ReportState:
    week: int
    completed: list
    incomplete: list
    future: list
    all_open: list


def run(
    config: ReportConfig,
    week_num: int,
    completed: list,
    incomplete: list,
    future: list,
    all_open: list,
) -> ReportState:
    state = ReportState(week_num, completed, incomplete, future, all_open)
    total = len(completed) + len(incomplete)
    trace(
        config,
        "04StepFourShape",
        {
            "week": week_num,
            "total_this_week": total,
            "completion_pct": round(len(completed) / total * 100) if total else 0,
        },
    )
    return state

