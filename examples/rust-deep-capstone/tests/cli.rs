use std::process::Command;

fn expr() -> Command {
    Command::new(env!("CARGO_BIN_EXE_expr"))
}

#[test]
fn help_goes_to_stdout_with_exit_zero() {
    let output = expr().arg("--help").output().expect("run expr");
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(String::from_utf8_lossy(&output.stdout), "usage: expr [--json] <expression>\n");
    assert!(output.stderr.is_empty());
}

#[test]
fn parse_error_goes_to_stderr_with_exit_one() {
    let output = expr().arg("1 +").output().expect("run expr");
    assert_eq!(output.status.code(), Some(1));
    assert!(output.stdout.is_empty());
    assert_eq!(
        String::from_utf8_lossy(&output.stderr),
        "error: parse error at column 3\n"
    );
}

#[test]
fn json_result_is_stdout_with_exit_zero() {
    let output = expr()
        .args(["--json", "2 + 3 * 4"])
        .output()
        .expect("run expr");
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(String::from_utf8_lossy(&output.stdout), "{\"value\":14}\n");
    assert!(output.stderr.is_empty());
}
