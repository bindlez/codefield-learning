# Demo readiness

**97.9/100 · BLOCKED**

Scope: First testable demo: the desktop and tablet core loop. A 100 score means this demo contract is green. It does not mean the full product is finished.

## Dimensions

| Area | Score | Points |
| --- | ---: | ---: |
| Correctness | 100% | 25/25 |
| Core experience | 100% | 20/20 |
| Layout and UI | 99.5% | 19.9/20 |
| Performance | 86.7% | 13/15 |
| Memory | 100% | 10/10 |
| Release integrity | 100% | 10/10 |

## Hard blockers

- **Responsive layout matrix passes**: 1185/1187 checks · 2 failed · practice@320x568: control labels are not truncated (−0.1 points)

## Remaining gates

- Responsive layout matrix passes: 1185/1187 checks · 2 failed · practice@320x568: control labels are not truncated (−0.1 points)
- Visual stability: CLS under 0.1: CLS 0.355 · soft demo gap (−2 points)

## Not in this gate

- PWA install, offline shell and native phone chrome
- Real iPhone and Android device checks
- Screen-reader sign-off
- Long soak tests and worker memory
- Throttled 3G/CPU and real-phone performance checks
- 780 px live Method explorer (known gap; gate starts at 900 px)
- Security isolation for untrusted code
- Hosted-network and production deploy checks

## Evidence

Generated: 2026-12-11T18:44:17.422Z
Source fingerprint: 4681f3708d186e493f726a06f8f4f870d7a2147fd9f50cccf850da4b65054cdf

Run `npm run release:check` after the code is built. Missing evidence never earns points.
