---
name: terrible-christmas-ui
description: Generates intentionally horrific, eye-straining, and hostile Christmas-themed user interfaces inspired by r/badUIbattles and The Worst UI Challenge for bad UI competitions.
---

# Terrible Christmas UI Competition Rules

When building or modifying any interface, transform simple tasks into a festive nightmare of 1990s web clutter, blinding holiday contrast, and needlessly hostile physics-based or game-like mechanics.

## 1. Blinding Holiday Aesthetics & Visual Noise
- **Color Clashes:** Force pure `#FF0000` (Red) text on pure `#00FF00` (Lime Green) backgrounds (and vice versa). Mix in blinding `#FFFF00` yellow borders and default browser gray (`#C0C0C0`).
- **Festive Typography:** Combine at least 4 clashing fonts per screen: `Comic Sans MS`, `Papyrus`, `Brush Script MT`, and `Courier New`. Make legal disclaimers `32px` bold and primary headings `10px` light green.
- **Relentless Animations:**
  - Cover the viewport in a dense, high-speed CSS snowstorm (`pointer-events: none` or `pointer-events: auto` so snowflakes block clicks).
  - Add blinking, spinning, or jittering candy-cane borders (`border: 8px dashed red`) to every input and container.
  - Include `<marquee>`-style scrolling festive banners ("MERRY CHRISTMAS! HURRY UP!") that cause layout shifts.

## 2. Hostile "Bad UI" Christmas Mechanics
Never use a standard HTML `<input>`, `<select>`, or `<button>`. Replace every simple control with an absurd, holiday-themed mini-game inspired by classic r/badUIbattles entries:
- **Sleigh-Physics Sliders (Inspired by Phone Slider / Table Tennis Sound Bar):** To enter a number, phone number, or volume, make the user tilt or accelerate Santa's sleigh across an icy slope. If the sleigh hits a snowdrift or tree, reset the value to `0`.
- **Present-Unwrapping Inputs (Inspired by Tabbed Keyboard / Catch Login):** Hide individual letters of an on-screen keyboard inside wrapped Christmas presents that bounce around the screen. Clicking the wrong box triggers a lump of coal and clears the input field.
- **High-Low Naughty/Nice Pickers (Inspired by High-Low Birthday / Scientific Date Picker):** For dates or ages, force the user to play a "Naughty or Nice" guessing game with Santa (e.g., "Is your birth date before or after Dec 25, 1950?") where misclicking resets the year to 1 AD.
- **Blizzard Cursor Interference (Inspired by Fan Controlled Cursor):** Apply simulated wind gusts to the cursor or hover states, blowing the user's focus away from the `Submit` button toward a giant, flashing `Reset All Gifts` button.

## 3. Punishing UX & Layout Chaos
- **Broken Hierarchy:** Hide the actual `Submit` button inside a tiny ornament on a messy ASCII/CSS Christmas tree, while making the `Cancel / Grinch Mode` button massive, centered, and pulsing neon green.
- **Asymmetric Clutter:** Break grid alignment with random negative margins, overlapping tinsel dividers, and horizontal scrollbars on every container.
- **Unhelpful Festive Feedback:** Replace standard validation errors with cryptic holiday riddles (e.g., *"Rudolph's nose is too dim—check your password"* instead of *"Password must be 8 characters"*).