# MotiveX

**Everyone has a story. One has a deadly secret.**

MotiveX is a full-stack interactive murder-mystery interrogation game built around an **AI Suspect Personality & Behaviour System** and a **Personality-Based AI Response Engine**.

## Demo Video

- Click **Watch Demo** in the top navigation bar of the app, or view [public/demo/motivex-demo.webm](public/demo/motivex-demo.webm) directly.
- Re-record the walkthrough anytime with `npm run record:demo`.

## Implemented Suspect Personality Archetypes

Case: **The Last Toast at Ravenswood** (Victim: Julian Mercer)

1. **The Nervous Suspect (`NERVOUS`) — Toby Lin**
   - Hesitates frequently (`"I—look, I don't know..."`, `"Why are you asking me this?"`), panics around finances/the east wing, and accidentally slips up under pressure while hiding an unrelated personal secret.
2. **The Arrogant Suspect (`ARROGANT`) — Victor Hale**
   - Speaks with clipped confidence, challenges the detective's assumptions, refuses personal financial questions without proof, and shifts suspicion onto others.
3. **The Emotional Suspect (`EMOTIONAL`) — Nadia Vance**
   - Expresses raw grief, hurt, and anger when discussing Julian; defends family ties fiercely and struggles to maintain composure when confronted with personal reminders.
4. **The Manipulative Suspect (`MANIPULATIVE`) — Marcus Sterling**
   - Delivers lawyerly, calculated narratives designed to steer suspicion toward others while masking his own misconduct behind plausible explanations.
5. **The Innocent but Secretive Suspect (`INNOCENT_SECRETIVE`) — Elena Rostova**
   - Completely innocent of the murder, initially lies about her alibi to protect a private past, withdraws under hostility, and gradually opens up when treated with empathy—unlocking decisive eyewitness testimony.
6. **The Intelligent Murderer (`INTELLIGENT_MURDERER`) — Dr. Clara Thorne**
   - Maintains a calm, composed alibi and clinical demeanor throughout ordinary questioning, subtly redirects blame onto volatile guests, grows sharper when contradicted, and only confesses when confronted with undeniable corroborating evidence.

## Dynamic Behaviour & Prompt Engine

- **Tone & Topic Analysis** (`src/server/engine/toneAnalyzer.ts`): Classifies detective messages (`polite`, `empathetic`, `neutral`, `suspicious`, `confrontational`) and extracts case topics.
- **Emotional & Secret State Machine** (`src/server/engine/stateEngine.ts`): Tracks `composure`, `trust`, `defensiveness`, `stress`, `mood`, conversation streaks, secret unlock triggers, walk-outs (`conversationEnded`), and undeniable-proof confessions.
- **Individualized System Prompt Builder** (`src/server/engine/promptBuilder.ts`): Injects each character's identity, archetype rules, emotional state, strict knowledge boundaries (`knows` vs `doesNotKnow`), hidden/revealed secrets, memory highlights, and presented evidence.
- **Dual AI Execution (`src/server/engine/responseEngine.ts`)**:
  - **Gemini Mode** (`src/server/engine/geminiClient.ts`): Uses the Gemini `generateContent` API when `GEMINI_API_KEY` is configured in `.env`.
  - **Local Simulation Mode** (`src/server/engine/localSimulator.ts`): Works immediately out of the box without any API key, using archetype-specific human dialogue, memory tracking, and evidence reactions.

## Running MotiveX

```bash
# Install dependencies
npm install

# Optional: configure Gemini API key in .env
copy .env.example .env

# Run both backend API (port 3001) and Vite React UI (port 5173)
npm run dev

# Run tests
npm test

# Typecheck and build production bundle
npm run build
```
