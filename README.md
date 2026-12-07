# Presentation Timer Pro

A dual-view **speaker & stage countdown timer** web application built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **shadcn/ui**—designed for events, hackathons, and conferences with separate **Presenter** and **Audience** views.

---

## Features

- **Presenter Control View** (`src/pages/Presenter.tsx`): Configure talk durations, start/pause/reset timers, and manage live stage cues.
- **Audience / Stage Display** (`src/pages/Audience.tsx`): Clean, high-contrast full-screen countdown display for speakers and audiences.
- **Modern Component Architecture**: Built with Radix UI / shadcn/ui primitives, Lucide icons, and Tailwind CSS.

---

## Tech Stack

- **Framework**: React + TypeScript + Vite
- **UI & Styling**: Tailwind CSS, shadcn/ui (Radix UI), Lucide icons

---

## How to Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

---

## What I Built & Learned

- Designed a synchronized multi-page timer interface separating presenter controls from the public stage display.
- Built reusable, accessible timer components (`src/components/timer/`) with TypeScript and Tailwind CSS.

---

## License

MIT License — see [LICENSE](LICENSE).
