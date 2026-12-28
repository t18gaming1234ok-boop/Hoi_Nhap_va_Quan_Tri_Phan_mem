---
name: voice-assistant
description: Build zero-overlap, low-latency Vietnamese voice control and TTS playback systems using Single-Channel Audio Mutex (generation tokens), Echo Guard, curated popular voices (Edge Neural HoaiMy/NamMinh + fast MP3 fallback), and debounced WebSocket narration. Use whenever adding, debugging, or testing speech recognition, TTS playback, or voice overlap issues in web apps.
---

# Voice Assistant & Zero-Overlap Vietnamese TTS Skill

Reference patterns synthesized from popular open-source GitHub voice projects:
- `rany2/edge-tts` (`vi-VN-HoaiMyNeural`, `vi-VN-NamMinhNeural`)
- `captjt/skill-tts` (multi-backend TTS routing & caching)
- `livekit/agent-skills` (real-time conversational turn-taking & echo guard)
- `pnnbao97/VieNeu-TTS` (Vietnamese prosody normalization & local-first option)

## 1. Mandatory Single-Channel Audio Mutex (Zero Overlap Rule)
Every web voice engine **MUST** enforce strict single-channel playback using a monotonic generation token (`playGen`):

1. **Increment `playGen` on every `stop()` and every new `urgent` utterance.**
2. **Track every created `HTMLAudioElement`** in an `activeAudios: Set<HTMLAudioElement>`. On `stop()`: pause, clear `src`, and empty the set; also call `window.speechSynthesis.cancel()`.
3. **Check `gen !== this.playGen` after EVERY `await`** (`fetch`, `res.blob()`, `audio.play()`). If stale, discard immediately and **NEVER** fall back to `window.speechSynthesis`.
4. **AbortError Guard:** When an older `fetch` aborts because a newer `urgent` command interrupted it, `gen !== this.playGen` is already true — bail out silently instead of checking `this.speaking`.
5. **Bounded Normal Queue:** For background narration (e.g., WebSocket department reports), keep **at most 1 pending utterance** (latest replaces stale pending item) and debounce rapid event bursts (`>= 450ms`).
6. **Autoplay Unlock Isolation:** If a boot greeting arms a one-time `pointerdown`/`keydown` listener, cancel that listener immediately when the user clicks any voice control button or when any `speak()` call runs, so the greeting never collides with the clicked command.

## 2. Echo Guard (No Self-Listening Loop)
- Always pause/abort `SpeechRecognition` the instant TTS starts speaking (`speaking === true`).
- Only auto-resume `SpeechRecognition` after TTS ends when `continuousListen === true`.

## 3. Curated 4 Popular Vietnamese Voices
Keep the picker focused on **4 distinct, recognizable voices (2 Female + 2 Male)**:
1. `hoaimy-luxury` — **Hoài My** (`vi-VN-HoaiMyNeural`, Female, executive clear, #1 popular)
2. `khanhlinh-fast` — **Khánh Linh** (`vi-VN-HoaiMyNeural`, Female, bright energetic, fast)
3. `namminh-exec` — **Nam Minh** (`vi-VN-NamMinhNeural`, Male, warm authoritative, #2 popular)
4. `hoangnam-news` — **Hoàng Nam** (`vi-VN-NamMinhNeural`, Male, crisp announcer pace)

Use a 2-tier backend with RAM LRU + disk cache and a circuit breaker on Edge Read Aloud WSS so dropped turns (`no turn.end received`) fall back instantaneously (`~160ms`) to fast Vietnamese MP3 without delaying the user.

## 4. Mandatory Verification Checklist
- Rapidly trigger 4 consecutive `urgent` voice previews/commands ~250ms apart.
- Confirm:
  - Only the **last** utterance plays to completion.
  - `window.speechSynthesis.speaking === false` whenever MP3 audio is playing.
  - **0** overlapping `<audio>` elements and **0** console/WebGL errors.
