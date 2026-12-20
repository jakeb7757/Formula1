"""Smoke tests for the f1-etl CLI."""

from click.testing import CliRunner

from f1_etl.cli import main


def test_cli_help_lists_all_subcommands() -> None:
    runner = CliRunner()
    res = runner.invoke(main, ["--help"])
    assert res.exit_code == 0
    for cmd in (
        "migrate",
        "download-f1db",
        "sync-f1db",
        "build-rollups",
        "sync-all",
        "sync-session",
        "sync-season-fastf1",
        "verify",
    ):
        assert cmd in res.output
        sub_res = runner.invoke(main, [cmd, "--help"])
        assert sub_res.exit_code == 0
