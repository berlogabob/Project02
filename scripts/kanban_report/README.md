# Kanban Report Pipeline

Reusable GitHub kanban tracker + report generator core.

## Step Files

1. `step_01_init.py` - config from env, output dirs, trace writer
2. `step_02_calendar.py` - project week calculation
3. `step_03_fetch.py` - GitHub issue fetch through `gh`
4. `step_04_shape.py` - small report state object and counts
5. `step_05_render.py` - Typst report render
6. `step_06_compile.py` - Typst PDF compile
7. `step_07_tidy.py` - final artifact trace

Each step writes `reports/.trace/NNStep*.json` so failures are traceable.

## Reuse In Another Repo

Set env vars instead of editing code:

```bash
export KANBAN_REPO="owner/repo"
export KANBAN_PROJECT_OWNER="owner"
export KANBAN_PROJECT_NUMBER="1"
export KANBAN_PROJECT_START="2026-03-02"
export KANBAN_REPORTS_DIR="reports"
export KANBAN_TRACE_DIR="reports/.trace"
python3 scripts/generate_weekly_report.py --week 1
```

The old generator lives in `legacy_weekly_report.py` to keep the existing
Typst layout stable while the reusable pipeline is split into small steps.
