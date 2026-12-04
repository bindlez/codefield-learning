# Gemini live validation · December 4, 2026

Gemini was verified through the actual Codefield browser interface using a user-supplied test credential. The credential is not included in source, configuration files, or this report.

The moving `gemini-flash-latest` alias timed out during connection verification. `gemini-2.5-flash-lite` appeared in discovery but returned HTTP 404 on generation. `gemini-3.5-flash-lite` completed verification and all three workflow tests.

## Observed workflows

1. Ruby explanation: the tutor described `word.chars.tally`, returned the actual `{"h" => 1, "e" => 1, "l" => 2, "o" => 1}` result, and explained the repeated letter correctly.
2. Runtime debugging: the editor executed `numbers = []; numbers.sum / numbers.length` and produced a real `ZeroDivisionError`. The tutor identified division by zero on line 2. An initial answer suggested changing the input, so the shared debugging policy was improved. The retest preserved the empty array and suggested checking for it before dividing, while discussing undefined average behavior.
3. LeetCode hint: for #58, an attempt returning `s.length` failed all three available examples. The tutor used the actual 27-versus-4 mismatch to prompt investigation of trailing spaces and the final word. It did not provide code or a full solution.

## Integration changes

- New Gemini connections prefer the explicit model verified here when discovery includes it, followed by other stable text models. Aliases and previews remain selectable; special-purpose transcription, image, and computer-use models are filtered out.
- Requests bound output length, and supported models honor the reasoning toggle. Verification uses a shorter deadline and a small response budget.
- Provider errors distinguish quota, unavailable-model, and authentication failures. Echoed key values are redacted before displaying provider diagnostics.
- Automated tests cover model ranking, filtering, output limits, reasoning settings, cancellation, error redaction, and empty token-limited responses. All 13 focused AI/context tests passed.

Model availability and quota remain provider-controlled. These were bounded live tests, not a guarantee of every future model answer.

The published GitHub Pages site deployed successfully and all 78 checked local route/asset targets were healthy. A separate direct-Gemini attempt from the published origin failed to fetch in this browser. The cause was not established; the same credential and model continued to generate correct replies from the local 8766 app. The network diagnostic now describes remote Gemini connectivity instead of incorrectly recommending a local model server. All 514 tests passed before this diagnostic adjustment; its additional focused regression test also passed.

Implementation references: [Gemini generation API](https://aistudio.google.com/api-reference/generate-content) and [thinking settings](https://aistudio.google.com/docs/thinking).
