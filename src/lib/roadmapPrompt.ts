export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export type Level = (typeof LEVELS)[number];

/** A prompt for any AI chat. Its answer is in the format the importer reads. */
export function roadmapPrompt(subject: string, level: Level): string {
  const topic = subject.trim() || '[your subject]';
  return `Build me a complete study roadmap for ${topic}. My level is ${level.toLowerCase()}, and I want to understand it well enough to use it for real and explain it to someone else.

Reply with one markdown code block and nothing else, in exactly this format:

# ${topic}

> **Priority:** High\\
> **Goal:** One sentence on what I will be able to do at the end.

## 1. First section name

### Topics to Learn

- [ ] One topic
- [ ] Another topic

### Practical Exercises

- [ ] One hands-on exercise

## Interview Readiness

- [ ] Explain one key idea in my own words

## Completion Criteria

- [ ] I can do one specific thing without notes

Rules:
- Put the sections in the order I should learn them, from the basics to advanced. Use 6 to 10 numbered sections.
- Give each section 5 to 10 topics and 3 to 6 exercises.
- Make each topic small enough to study in one day, and keep it to one line.
- Start every item with "- [ ] ". Do not use tables, nested lists or any other headings.
- Leave out "Interview Readiness" if this is not a subject people are interviewed on.
- Cover what is current and commonly used, and leave out outdated material.`;
}
