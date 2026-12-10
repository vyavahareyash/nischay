# The coach replies in the Student's Language Mix; only Pseudocode and the Model Explanation stay English

The coach prompt said "Always reply in English" and ignored the Language Mix it received, while [ADR 0007](0007-language-is-a-parameter.md), the languages module and the Tamil test all said the coach replies in the Student's language. The `tone` rules in `languages.ts` were read nowhere.

Decision: follow ADR 0007. The persona is told the language's `name` and its optional `tone` rules.

- **In the Language Mix, Roman script:** Gap Questions, Hints and the Restatement.
- **Still English:** Pseudocode (it becomes code comments) and the Model Explanation (the Student practises saying it in interview English), and the fixed "share the problem" question, which the Session recognises by its exact text.
- English remains a Language Mix of its own ("simple Indian English").

## Consequences

- No unused language parameters are left in the coach.
- A test checks the persona carries each language's name and tone rules.

The Roman-script part of this decision is superseded by [ADR 0014](0014-native-script-speech-display-script.md): the coach writes native script and Roman letters are a display conversion.
