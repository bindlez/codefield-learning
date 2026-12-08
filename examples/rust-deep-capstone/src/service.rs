use crate::expr;
use crate::resilience::TokenBucket;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Request {
    pub method: String,
    pub path: String,
    pub body: String,
}

impl Request {
    pub fn new(method: &str, path: &str, body: &str) -> Self {
        Self {
            method: method.to_string(),
            path: path.to_string(),
            body: body.to_string(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Response {
    pub status: u16,
    pub body: String,
}

pub struct Service {
    bucket: TokenBucket,
}

impl Service {
    pub fn new(limit: u32) -> Self {
        Self {
            bucket: TokenBucket::new(limit),
        }
    }

    pub fn refill(&mut self, amount: u32) {
        self.bucket.refill(amount);
    }

    pub fn handle(&mut self, request: &Request) -> Response {
        let known = matches!(request.path.as_str(), "/health" | "/evaluate");
        if !known {
            return Response {
                status: 404,
                body: "not found".to_string(),
            };
        }
        if request.path == "/health" {
            if request.method != "GET" {
                return Response {
                    status: 405,
                    body: "method not allowed".to_string(),
                };
            }
            return Response {
                status: 200,
                body: "ok".to_string(),
            };
        }
        if request.method != "POST" {
            return Response {
                status: 405,
                body: "method not allowed".to_string(),
            };
        }
        if !self.bucket.allow() {
            return Response {
                status: 429,
                body: "rate limited".to_string(),
            };
        }
        match expr::eval_str(&request.body) {
            Ok(value) => Response {
                status: 200,
                body: value.to_string(),
            },
            Err(error) => Response {
                status: 400,
                body: format!("error@{}", error.column),
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn routes_health_and_unknown_paths() {
        let mut service = Service::new(1);
        let health = service.handle(&Request::new("GET", "/health", ""));
        assert_eq!(health, Response { status: 200, body: "ok".to_string() });
        let missing = service.handle(&Request::new("GET", "/missing", ""));
        assert_eq!(missing.status, 404);
    }

    #[test]
    fn method_errors_come_before_the_limit() {
        let mut service = Service::new(0);
        let response = service.handle(&Request::new("GET", "/evaluate", "1 + 1"));
        assert_eq!(response.status, 405);
    }

    #[test]
    fn evaluates_and_then_limits() {
        let mut service = Service::new(1);
        let first = service.handle(&Request::new("POST", "/evaluate", "2 + 3 * 4"));
        assert_eq!(first, Response { status: 200, body: "14".to_string() });
        let second = service.handle(&Request::new("POST", "/evaluate", "1 + 1"));
        assert_eq!(second.status, 429);
        service.refill(1);
        assert_eq!(service.handle(&Request::new("POST", "/evaluate", "1 + 1")).status, 200);
    }

    #[test]
    fn reports_a_parse_column() {
        let mut service = Service::new(2);
        let response = service.handle(&Request::new("POST", "/evaluate", "1 +"));
        assert_eq!(response, Response { status: 400, body: "error@3".to_string() });
    }
}
