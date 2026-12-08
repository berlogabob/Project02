from __future__ import annotations

from pathlib import Path

from .step_01_init import ReportConfig, trace


def run(config: ReportConfig, typ_path: str, pdf_path: str) -> None:
    trace(
        config,
        "07StepSevenTidy",
        {
            "typ": typ_path,
            "pdf": pdf_path,
            "typ_exists": Path(typ_path).exists(),
            "pdf_exists": Path(pdf_path).exists(),
            "trace_dir": config.trace_dir,
        },
    )

