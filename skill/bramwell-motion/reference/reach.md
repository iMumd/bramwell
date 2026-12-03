# Reach — what helps a reel get shown, and how to post it

Load after the final render. Platforms change: re-check with a dated search (`reference/trends.md`) before relying on any number here.

## In the video (checked by `finish.mjs` or by eye)
- **Frame 0 is the poster.** The hook text is on screen at t = 0 (it may settle, not fade in). The grid cover = frame 0.
- **First 2 seconds decide the reach.** Speak the hook immediately; no logo, no "hi". Target: hook rate (3-s views ÷ impressions) above 30 %.
- **Captions burned in** (most people watch muted), inside the safe area, one phrase at a time.
- **Safe zones (1080×1920):** keep text and faces within x 72–930, y 220–1620. The bottom ~300 px and the right edge belong to Instagram's UI.
- **Pace:** a cut, a pop or a new line roughly every 1.5–2.5 s. `finish.mjs --speed 1.1` tightens a narrated reel without sounding rushed.
- **End right after the last word.** A reel that loops cleanly gets re-watched; a silent end card loses people.
- **Loudness:** −14 LUFS integrated, peak ≤ −1 dBTP (the mixer does this; `finish.mjs` measures it).
- **Length:** 15–35 s for most; satire can run to ~50 s if every beat has a new picture.

## The post
**Caption template:**
```
<the hook again, with one emoji>

💬 Comment <KEYWORD> and I'll send you the link.

<2–3 short lines: the problem, the fix, the payoff.>

<One honest question that invites a number or an opinion: "Editors, how long does 20 seconds of animation take you? 👇">

📩 Send this to a <person> friend.

#tag1 #tag2 #tag3 #tag4 #tag5      ← five, specific (e.g. #aianimation #claudecode #motiondesign #contentcreator #aitools)
```
- Shares and saves weigh more than likes: ask for a send to a specific kind of friend.
- A question that has an answer (a number, "yes/no") gets more comments than "thoughts?".

## Comment → DM automation (ManyChat or Instagram's own)
Give every reel its own keyword so you can tell which one converts.
- **Public replies (rotate 3):** "Sent! Check your DMs 📩" · "On its way, no editor needed 😉" · "Check your DMs, the link's waiting 🎬"
- **DM:** "Here you go 🎬 <Product>: <one-line promise>. <Free and open source.>" + a button ("Get <Product>") → the link with UTM tags: `?utm_source=instagram&utm_medium=<organic|paid>&utm_campaign=<reel-name>`.
- **Not following yet:** "Almost there! Follow me first, then tap below and the link is yours ✅" + button "I followed ✅".

## After posting
- Reply to every comment in the first hour; pin one comment with the CTA.
- Post new reels as **Trial Reels** first (shown to non-followers); share the winners to the grid and use them as ads.
- Trending audio, if used, sits under the voice at −24 dB or lower; never let it fight the narration.
- Paid boost: boost the *existing* post (Engagement → "On your ad") so comments trigger the automation. Judge after 48 h: hook rate, cost per comment, DMs, link clicks.
