use crate::expr;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Output {
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
}

impl Output {
    fn success(stdout: String) -> Self {
        Self {
            stdout,
            stderr: String::new(),
            exit_code: 0,
        }
    }

    fn failure(stderr: String, exit_code: i32) -> Self {
        Self {
            stdout: String::new(),
            stderr,
            exit_code,
        }
    }
}

pub fn usage() -> &'static str {
    "usage: expr [--json] <expression>\n"
}

pub fn run(args: &[String]) -> Output {
    if args.iter().any(|argument| argument == "--help") {
        return Output::success(usage().to_string());
    }
    if args.iter().any(|argument| argument == "--version") {
        return Output::success("expr 1.0.0\n".to_string());
    }

    let mut json = false;
    let mut expression: Option<String> = None;
    for argument in args {
        match argument.as_str() {
            "--json" => json = true,
            other if other.starts_with("--") => {
                return Output::failure(format!("error: unknown option {}\n", other), 2);
            }
            other => {
                if expression.is_some() {
                    return Output::failure("error: expected one expression\n".to_string(), 2);
                }
                expression = Some(other.to_string());
            }
        }
    }

    let Some(expression) = expression else {
        return Output::failure("error: expected an expression\n".to_string(), 2);
    };

    match expr::eval_str(&expression) {
        Ok(value) if json => Output::success(format!("{{\"value\":{}}}\n", value)),
        Ok(value) => Output::success(format!("{}\n", value)),
        Err(error) => Output::failure(
            format!("error: parse error at column {}\n", error.column),
            1,
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(items: &[&str]) -> Vec<String> {
        items.iter().map(|item| item.to_string()).collect()
    }

    #[test]
    fn help_and_version_are_successes() {
        assert_eq!(run(&args(&["--help"])).stdout, usage());
        assert_eq!(run(&args(&["--version"])).stdout, "expr 1.0.0\n");
        assert_eq!(run(&args(&["--help"])).exit_code, 0);
    }

    #[test]
    fn evaluates_plain_and_json() {
        assert_eq!(run(&args(&["2 + 3 * 4"])).stdout, "14\n");
        assert_eq!(run(&args(&["--json", "2 + 3 * 4"])).stdout, "{\"value\":14}\n");
    }

    #[test]
    fn separates_usage_and_parse_errors() {
        let usage_error = run(&args(&[]));
        assert_eq!(usage_error.stderr, "error: expected an expression\n");
        assert_eq!(usage_error.exit_code, 2);

        let parse_error = run(&args(&["1 +"]));
        assert_eq!(parse_error.stderr, "error: parse error at column 3\n");
        assert_eq!(parse_error.exit_code, 1);
    }
}
