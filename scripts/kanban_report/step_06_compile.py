from __future__ import annotations

import subprocess
from pathlib import Path

from .step_01_init import ReportConfig, trace


def run(config: ReportConfig, typ_path: str) -> str:
    pdf_path = typ_path.replace(".typ", ".pdf")
    result = subprocess.run(
        ["typst", "compile", "--root", ".", typ_path, pdf_path],
        capture_output=True,
        text=True,
    )
    ok = result.returncode == 0 and Path(pdf_path).exists()
    trace(
        config,
        "06StepSixCompile",
        {
            "typ": typ_path,
            "pdf": pdf_path,
            "ok": ok,
            "stdout": result.stdout[-2000:],
            "stderr": result.stderr[-2000:],
        },
    )
    if not ok:
        raise SystemExit(
            "PDF compilation failed. See "
            f"{config.trace_dir}/06StepSixCompile.json"
        )
    return pdf_path

