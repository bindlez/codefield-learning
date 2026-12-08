use std::io::Write;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let output = expr_capstone::cli::run(&args);
    print!("{}", output.stdout);
    eprint!("{}", output.stderr);
    let _ = std::io::stdout().flush();
    std::process::exit(output.exit_code);
}
