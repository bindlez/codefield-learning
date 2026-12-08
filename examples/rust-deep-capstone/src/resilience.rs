use std::time::{Duration, Instant};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TokenBucket {
    tokens: u32,
    capacity: u32,
}

impl TokenBucket {
    pub fn new(capacity: u32) -> Self {
        Self {
            tokens: capacity,
            capacity,
        }
    }

    pub fn allow(&mut self) -> bool {
        if self.tokens == 0 {
            false
        } else {
            self.tokens -= 1;
            true
        }
    }

    pub fn refill(&mut self, amount: u32) {
        self.tokens = self.tokens.saturating_add(amount).min(self.capacity);
    }

    pub fn tokens(&self) -> u32 {
        self.tokens
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Deadline {
    start: Instant,
    budget: Duration,
}

impl Deadline {
    pub fn new(budget: Duration) -> Self {
        Self {
            start: Instant::now(),
            budget,
        }
    }

    pub fn expired(&self) -> bool {
        self.start.elapsed() >= self.budget
    }

    pub fn remaining(&self) -> Duration {
        self.budget.saturating_sub(self.start.elapsed())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RetryPolicy {
    pub attempts: u32,
    pub base_delay: Duration,
}

impl RetryPolicy {
    pub fn new(attempts: u32, base_delay: Duration) -> Self {
        Self {
            attempts: attempts.max(1),
            base_delay,
        }
    }

    pub fn delay_for(&self, attempt: u32) -> Duration {
        let exponent = attempt.min(10);
        self.base_delay
            .saturating_mul(1u32 << exponent)
            .min(Duration::from_secs(30))
    }

    pub fn run<T, E>(
        &self,
        mut operation: impl FnMut(u32) -> Result<T, E>,
    ) -> Result<T, E> {
        let mut last_error = None;
        for attempt in 0..self.attempts {
            match operation(attempt) {
                Ok(value) => return Ok(value),
                Err(error) => last_error = Some(error),
            }
        }
        Err(last_error.expect("attempts is at least one"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn token_bucket_spends_and_clamps_refill() {
        let mut bucket = TokenBucket::new(2);
        assert!(bucket.allow());
        assert!(bucket.allow());
        assert!(!bucket.allow());
        bucket.refill(u32::MAX);
        assert_eq!(bucket.tokens(), 2);
    }

    #[test]
    fn retry_stops_after_the_bound() {
        let policy = RetryPolicy::new(3, Duration::from_millis(1));
        let mut calls = 0;
        let result: Result<(), &str> = policy.run(|_| {
            calls += 1;
            Err("still failing")
        });
        assert_eq!(result, Err("still failing"));
        assert_eq!(calls, 3);
    }

    #[test]
    fn deadline_reports_expiry() {
        let deadline = Deadline::new(Duration::from_millis(0));
        assert!(deadline.expired());
        assert_eq!(deadline.remaining(), Duration::ZERO);
    }
}
