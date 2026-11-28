# Gemini free tier, one structured call per step

All coaching runs on the Gemini API free tier, with the model name in `GEMINI_MODEL` because free-tier model lists change often. Each session makes as few calls as possible: one `understand` call returns the Restatement, Gap Question, Pseudocode and Model Explanation together, and one `score` call per Attempt. This keeps a demo inside free-tier rate limits, at the cost of generating a Model Explanation that is thrown away whenever the Approach turns out to have a gap.
