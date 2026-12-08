#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Expr {
    Number(i32),
    Neg(Box<Expr>),
    Add(Box<Expr>, Box<Expr>),
    Sub(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
    Div(Box<Expr>, Box<Expr>),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ParseError {
    pub column: usize,
}

struct Parser {
    chars: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Self {
            chars: input.chars().collect(),
            position: 0,
        }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek().is_some_and(|character| character.is_whitespace()) {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> Result<Expr, ParseError> {
        let mut value = self.term()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('+') => {
                    self.position += 1;
                    value = Expr::Add(Box::new(value), Box::new(self.term()?));
                }
                Some('-') => {
                    self.position += 1;
                    value = Expr::Sub(Box::new(value), Box::new(self.term()?));
                }
                _ => return Ok(value),
            }
        }
    }

    fn term(&mut self) -> Result<Expr, ParseError> {
        let mut value = self.factor()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('*') => {
                    self.position += 1;
                    value = Expr::Mul(Box::new(value), Box::new(self.factor()?));
                }
                Some('/') => {
                    self.position += 1;
                    value = Expr::Div(Box::new(value), Box::new(self.factor()?));
                }
                _ => return Ok(value),
            }
        }
    }

    fn factor(&mut self) -> Result<Expr, ParseError> {
        self.skip_spaces();
        match self.peek() {
            Some('-') => {
                self.position += 1;
                Ok(Expr::Neg(Box::new(self.factor()?)))
            }
            Some('(') => {
                self.position += 1;
                let value = self.expression()?;
                self.skip_spaces();
                if self.peek() == Some(')') {
                    self.position += 1;
                    Ok(value)
                } else {
                    Err(ParseError {
                        column: self.position,
                    })
                }
            }
            Some(character) if character.is_ascii_digit() => {
                let mut number: i32 = 0;
                while let Some(character) = self.peek() {
                    if let Some(digit) = character.to_digit(10) {
                        number = number
                            .checked_mul(10)
                            .and_then(|value| value.checked_add(digit as i32))
                            .ok_or(ParseError { column: self.position })?;
                        self.position += 1;
                    } else {
                        break;
                    }
                }
                Ok(Expr::Number(number))
            }
            _ => Err(ParseError {
                column: self.position,
            }),
        }
    }

    fn finish(mut self) -> Result<Expr, ParseError> {
        let value = self.expression()?;
        self.skip_spaces();
        if self.position == self.chars.len() {
            Ok(value)
        } else {
            Err(ParseError {
                column: self.position,
            })
        }
    }
}

pub fn parse(input: &str) -> Result<Expr, ParseError> {
    Parser::new(input).finish()
}

pub fn evaluate(expr: &Expr) -> i32 {
    match expr {
        Expr::Number(value) => *value,
        Expr::Neg(value) => -evaluate(value),
        Expr::Add(left, right) => evaluate(left) + evaluate(right),
        Expr::Sub(left, right) => evaluate(left) - evaluate(right),
        Expr::Mul(left, right) => evaluate(left) * evaluate(right),
        Expr::Div(left, right) => {
            let divisor = evaluate(right);
            if divisor == 0 {
                0
            } else {
                evaluate(left) / divisor
            }
        }
    }
}

pub fn eval_str(input: &str) -> Result<i32, ParseError> {
    parse(input).map(|expr| evaluate(&expr))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn precedence_and_parentheses() {
        assert_eq!(eval_str("2 + 3 * 4"), Ok(14));
        assert_eq!(eval_str("(2 + 3) * 4"), Ok(20));
        assert_eq!(eval_str("-(3 + 4)"), Ok(-7));
    }

    #[test]
    fn reports_the_failing_column() {
        assert_eq!(eval_str("1 +"), Err(ParseError { column: 3 }));
        assert_eq!(eval_str("4 @ 5"), Err(ParseError { column: 2 }));
        assert_eq!(eval_str(""), Err(ParseError { column: 0 }));
    }

    #[test]
    fn division_by_zero_is_defined_as_zero() {
        assert_eq!(eval_str("8 / 0"), Ok(0));
    }

    #[test]
    fn a_literal_too_large_for_i32_is_a_parse_error() {
        assert!(eval_str("999999999999999999999").is_err());
    }
}
