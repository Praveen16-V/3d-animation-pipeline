# Script & Narration Sheet: Episode 30 · The guardrail that turns into a ribbon

The owner approves this before any look work or animation. Draft of 13 Dec 2026, built on the confirmed hook.

## 0. Hook

**Confirmed by the owner:** Hook 1 (visual failure), 13 Dec 2026, by tapping "Hook 1: steel ribbon appears" on the decision card.

| Option | Type | Spoken line (and English meaning) | Frame 0 | By 3 s |
|---|---|---|---|---|
| 1 (chosen) | Visual failure | “கார் மோதுனதும்… இந்த இரும்பு எப்படி ரிப்பன் மாதிரி வெளிய வருது?” (“When the car hits… how does this iron come out like a ribbon?”) | Bumper already touching the impact head on a daylight test track. A flat steel strip curls sideways into the foreground. | Metallic crunch, cut to a wide view showing the strip coming out of the head at the end of the rail. |
| 2 | Question | “ரோட்டோரத் தடுப்போட முனையில இந்தப் பெட்டி எதுக்கு?…” | Glide along the rail to the box, car approaching. | Bumper hits the head. Strip appears around 4–5 s. |
| 3 | Strange action | “கார் இந்த இரும்பை உடைக்கல… தட்டையா அழுத்தி வெளிய தள்ளுது!” | Head and gold dot on a ridge. | Head slides over the dot, flat strip begins. |

## 1. Topic and plan
- **Channel:** Ulagam Arivom 3D
- **Topic and why now:** Backlog item "New concepts for director review", proposed for Episode 30. Angle check scored 9 of 10 (see `hook-options.md`). Test: the barrier looks like a wall, but the end terminal works by turning steel into a strip.
- **Format and length:** 9:16 Short, 30 fps, about 46–50 s at the reference pace (final timing locked from `timing.json` after the voice is built).
- **Ending:** Repeat the opening bumper angle to show the finished strip, restore opaque materials, recap line, then subscribe click and bell synced to the voice.
- **Closing note on scope:** On screen "Head-on hit" in a small caption. This shows one energy-absorbing extruding terminal under a head-on impact. Angled hits can behave differently, and the video must not promise a safe stop.

### Facts and numbers (sourced)
| Claim | Source | Status |
|---|---|---|
| In a head-on hit the impact head slides down the rail, flattens ("extrudes") it and moves it away from the vehicle, absorbing impact energy | [FHWA Guardrail 101](https://highways.fhwa.dot.gov/safety/rwd/reduce-crash-severity/guardrail-101) | Verified |
| Angled hits can partly extrude the rail and "gate" out of the way, so behaviour differs | Same FHWA page; [TTI ET-Plus history](https://tti.tamu.edu/wp-content/uploads/2014/12/ET-Plus-Development-and-Testing12-17-2014.pdf) | Verified |
| Crash tests use 100 km/h (62 mph); the TTI test used a 4,400 lb pickup head-on at 62 mph | FHWA; TTI | Verified. Use chip "100 km/h". Do not show a mass unless you want it (4,400 lb is about 2,000 kg). |
| Head has an extruder throat, impact plate and guide channels; the strip is bent away from the vehicle | TTI; [US patent 5,078,366](https://patents.google.com/patent/US5078366) | Verified for the part names and exit direction |
| Steel gauge, strip width after flattening, head travel distance, ribbon length | None found | **Not verified.** The model and chips will not state them. If you want a number chip, I need a manufacturer test report. |
| Whether this terminal is common on Tamil Nadu roads | None checked | **Not verified.** Narration says "இந்த வகைத் தடுப்பு" ("this type of barrier") and never "every road rail". |

## 2. Script

| # | Time (est.) | Spoken line | Meaning in English | What we see | Caption / chip |
|---|---|---|---|---|---|
| 1 | 0–4 | கார் மோதுனதும்… இந்த இரும்பு எப்படி ரிப்பன் மாதிரி வெளிய வருது? | When the car hits… how does this iron come out like a ribbon? | Bumper contact, flat strip curls into the foreground, crunch, cut to a wide view of the head and rail. | Key word highlighted |
| 2 | 4–9 | ஒரு செகண்ட், பின்னாடி போவோம். ரோட்டோரம் இந்த இரும்புத் தடுப்பைப் பாத்திருப்பீங்க. | One second, let us go back. You have seen this iron barrier by the roadside. | Rewind the strip back into the head. Slow glide along the corrugated rail toward the car. | Captions only |
| 3 | 9–14 | இந்த வகைத் தடுப்போட முனையில, பெட்டி மாதிரி ஒண்ணு இருக்கும். இது Impact head. | At the end of this type of barrier there is a box-like thing. This is the Impact head. | Orbit the terminal, outline the head in gold, small gold dot on one ridge of the rail beside it. | Label: Impact head (leader line and ring) |
| 4 | 14–20 | கார் நேரா மோதும்போது, இந்த Impact head தண்டவாளத்துல ரயில் போற மாதிரி, தடுப்பு மேலேயே நகரும். | When a car hits head-on, this Impact head moves along the barrier like a train on rails. | Camera locked to a roadside post. Bumper pushes the head along the rail. The dot stays with the steel until the head reaches it. | Chip: 100 km/h. Small caption: Head-on hit |
| 5 | 20–27 | இப்ப அந்த மஞ்சள் புள்ளியைப் பாருங்க. அலை அலையா இருந்த இந்த W-beam தகடு, இது Extruder throat உள்ள போனதும் தட்டையா மாறுது. | Now look at that yellow dot. This wavy W-beam sheet turns flat once it goes into this Extruder throat. | Cyan X-ray cutaway. Follow the marked patch through the moving head. Show the W-shaped cross-section flattening into a strip. | Labels: W-beam, Extruder throat |
| 6 | 27–31 | அப்புறம், காரோட பாதையை விட்டு பக்கவாட்டுல வளைஞ்சு வெளிய வருது! | Then it bends sideways, away from the car's path, and comes out. | Overhead. The same gold dot appears on the flat strip beside the car. Match the opening frame. | none |
| 7 | 31–38 | இவ்வளவு இரும்பை வளைக்க சக்தி வேணும்ல? அது எங்கிருந்து வருது? ஓடுற காரோட வேகத்துல இருந்துதான்! அதனால காரோட வேகம் குறையுது. | Bending this much iron needs energy, right? Where does it come from? From the moving car's speed! So the car slows down. | Brief beat on the question. Track the car against evenly spaced road marks as it slows. The strip grows longer as the head advances. | No stopping distance shown. Only the road marks pass more slowly |
| 8 | 38–43 | இப்ப நீங்க இந்த இரும்புத் தடுப்பு எப்படி காரோட வேகத்தைக் குறைக்குதுன்னு ஜீரோல இருந்து பாத்துட்டீங்க! | Now you have seen from zero how this iron barrier slows the car down! | Restore opaque materials, pull back along the flattened strip, return to the bumper angle. | none |
| 9 | 43–48 | இன்னும் இதுமாதிரி தெரிஞ்சுக்க, உலகம் அறிவோம் சேனலை சப்ஸ்கிரைப் பண்ணுங்க! | To learn more like this, subscribe to Ulagam Arivom! | Continuous orbit. Red subscribe button clicks, changes state, bell rings, synced to the recording. | SUBSCRIBE card |

Changes from the backlog draft, so you can check them: line 3 now says "இது Impact head" (part name after "இது", like episode 022). Line 5 names W-beam and Extruder throat (patent and TTI wording). Line 7 says "ஓடுற காரோட வேகத்துல இருந்து" (from the speed of the running car). The recap and subscribe are split in two as in episode 29. About 112 words, so roughly 46–50 s at 2.5 words per second.

## 3. Narration style
- **Voice:** Gemini TTS `ta-in-assistant-3` through the shared voice engine, settings from `channels/ulagamarivom/voice-settings.json`.
- **Tone:** Calm, warm teacher, brisk and clear. Never slow or dramatic.
- **Language style:** Spoken Tamil (pechu tamizh). English stays for part names after "இது": Impact head, W-beam, Extruder throat.
- **Speed:** About 2.5 words per second, tempo 1.2, loudness −14.5 LUFS.
- **Reference episode:** 022 (train). Same tool and settings, one flowing line per step, next line starts about 0.2 s after the last word, no fixed time slots. Animation is timed to the recorded voice.
- **Sample:** Not generated yet. The voice engine runs on your PC (it needs your TTS key), so I can build it there as soon as you approve the wording, and you can hear it before any look work.

## 4. Other choices
- **Captions:** One word at a time, low in the safe area (centred around y 1419), one highlighted key word, kept clear of the emerging strip.
- **Music and sound effects:** Same calm bed as episode 22 and 28. Metallic crunch at the opening bump, a continuous metal-draw sound while the strip is pulled through the throat, rubber tyre and road sound, light click and bell for subscribe.
- **On-screen brand:** YouTube @UlagamArivom3D and Instagram @ulagamarivom badges top left. Facebook export swaps to Instagram and Facebook @ulagamarivom.
- **Title (YT/IG):** கார் மோதுனதும் இரும்புத் தடுப்பு எப்படி ரிப்பன் மாதிரி மாறுது?
- **Thumbnail idea:** Flat steel strip curling out of the head, text: ரிப்பன் ஆன இரும்பு?
- **Pinned comment (draft, posted about 3 minutes after upload):** இந்த மாதிரி இரும்புத் தடுப்பு முனையில பெட்டியை உங்க ஊர் ரோட்டுல பாத்திருக்கீங்களா? எந்த ரோடு? கீழ சொல்லுங்க!

## Owner approval
- [x] Hook (Hook 1, 13 Dec 2026)
- [ ] Script
- [ ] Narration style
- [ ] Other choices
