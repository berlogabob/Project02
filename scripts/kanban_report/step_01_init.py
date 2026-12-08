from __future__ import annotations

import json
import os
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path


@dataclass
class ReportConfig:
    repo: str = "berlogabob/Project02"
    project_owner: str = "berlogabob"
    project_number: int = 7
    project_start: str = "2026-03-02"
    reports_dir: str = "reports"
    trace_dir: str = "reports/.trace"
    qwen_model: str = "qwen3.5:2b"

    @property
    def project_start_date(self) -> datetime:
        return datetime.fromisoformat(self.project_start)


def from_env() -> ReportConfig:
    return ReportConfig(
        repo=os.environ.get("KANBAN_REPO", ReportConfig.repo),
        project_owner=os.environ.get("KANBAN_PROJECT_OWNER", ReportConfig.project_owner),
        project_number=int(os.environ.get("KANBAN_PROJECT_NUMBER", ReportConfig.project_number)),
        project_start=os.environ.get("KANBAN_PROJECT_START", ReportConfig.project_start),
        reports_dir=os.environ.get("KANBAN_REPORTS_DIR", ReportConfig.reports_dir),
        trace_dir=os.environ.get("KANBAN_TRACE_DIR", ReportConfig.trace_dir),
        qwen_model=os.environ.get("KANBAN_QWEN_MODEL", ReportConfig.qwen_model),
    )


def ensure_dirs(config: ReportConfig) -> None:
    Path(config.reports_dir).mkdir(parents=True, exist_ok=True)
    Path(config.trace_dir).mkdir(parents=True, exist_ok=True)


def trace(config: ReportConfig, step: str, data: dict) -> None:
    ensure_dirs(config)
    path = Path(config.trace_dir) / f"{step}.json"
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def run(config: ReportConfig) -> ReportConfig:
    ensure_dirs(config)
    trace(config, "01StepOneInit", asdict(config))
    return config

