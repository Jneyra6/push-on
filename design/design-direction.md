# Push On design direction (from ChatGPT, acting as digital designer)

Conversation: https://chatgpt.com/c/6b1b8431-214c-83ea-9564-2dea4ecbe6cc (2026-12-11)
Mockups: 01-body.png, 02-feed-log-me.png. Treat them as visual references, not exact measurements.

**Mood:** dark performance meets personal progress: athletic, competitive and motivating, without visual noise.
The muscle map is the hero.

## Palette
| Role | Hex |
|---|---|
| Background | #0B1220 |
| Cards | #172438 |
| Elevated surfaces | #223249 |
| Primary orange | #F97316 |
| Lightning yellow | #FACC15 |
| Main text | #F8FAFC |
| Secondary text | #94A3B8 |

Type: Inter. Bold headings, tabular numerals for scores.

## Level colors (always shown with the level name, never color alone)
Untrained #64748B · Rookie #38BDF8 · Builder #22C55E · Solid #A3D977 · Strong #FACC15 ·
Powerhouse #FB923C · Peak #F472B6

Badges: rounded compact pills with the level name and a small lightning mark. Crew #1 gets a gold crown;
other places get neutral numbered badges.

## Layout
- Body: header card (crown badge, level and score, crew place); avatar chips with "+ Crew"; large front/back
  figure; the selected muscle gets an orange outline and a floating detail card connected by a line;
  Muscle Breakdown with bars and "View All"; Best Lifts row (Bench, Squat, Deadlift).
- Bottom nav: Body, Feed, a large orange center +, Log, Me.
- Feed: "This Week Leaderboard" card (crown and numbered places, level pills, workout counts), then Crew Feed
  cards (avatar, time ago, workout name with level pill, lifts aligned right, notes).
- Log: Cancel / Log Workout header; name field with lb/kg toggle; exercise cards with a level pill and
  numbered set rows (Reps, Weight); orange-outline "+ Add Set" and "+ Add Exercise"; big orange gradient
  Save Workout button.
- Me: large avatar, name, bodyweight, Strength Standards dropdown; three stat tiles (streak with flame,
  this week, total); My Groups with the invite code box and orange Share button; Workout History with
  date chips and level pills.

## Developer handoff notes (from the designer)
1. Build the muscle figure from individual SVG paths, not one flattened illustration.
2. Every muscle group gets its own tap target and selected state.
3. Muscle scores and colors come from data.
4. The detail card follows the selected muscle.
5. The bottom nav stays fixed while content scrolls.
6. In the final app, map all seven levels to the agreed palette and show the level name with every score.
