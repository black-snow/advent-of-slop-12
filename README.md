# League of Logos

Advent of AI Slop, day 12: *Philosophers fighting*. A pixel MOBA in one lane: you and a rival hero lead creep
waves of philosophers against sophists, towers fall, ancients burn.

- **Heroes**: Socrates (wizard), Nietzsche (melee leech), Kant (tank), Confucius (rogue), and a secret fifth,
  Mark Manson, unlocked by winning once with each of the four.
- **Controls**: the mouse moves and aims; click an enemy to lock it, otherwise the hero attacks the nearest.
  Q/W/E are abilities, unlocked at levels 2/4/6. Arrow keys pan the camera; anything else snaps back.
- **Rules**: destroy the enemy ancient. Fall behind your own creeps or towers and stay unhit for 8s and you
  heal back to full over 8s.

## Sources

No external data, pictures or sounds. Everything, pixel art and audio included, is generated in code.

## How it was made

- Model: Swift-Qwen4-35B-A3B-GGUF (IQ3_S), served through ukisai.
- Agent: omp.
- Tokens: not measured by the harness; no figure is claimed.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/
```