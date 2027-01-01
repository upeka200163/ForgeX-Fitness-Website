<div align="center">

# 🔥 ForgeX Fitness

### Forge Your Best Self — a premium fitness platform with AI coaching, class scheduling and progress tracking

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://forge-x-fitness-website.vercel.app/)
[![CI](https://img.shields.io/github/actions/workflow/status/upeka200163/ForgeX-Fitness-Website/ci.yml?branch=main&style=for-the-badge&label=CI&logo=githubactions&logoColor=white)](https://github.com/upeka200163/ForgeX-Fitness-Website/actions)
[![Figma](https://img.shields.io/badge/Design-Figma-F24E1E?style=for-the-badge&logo=figma&logoColor=white)](https://www.figma.com/proto/48n3ngMXfR4CIYS1YkrCfh/Untitled?page-id=0%3A1&node-id=118-199&viewport=-1153%2C-136%2C0.86&t=0duhXXHyAbfHwmBA-1&scaling=min-zoom&content-scaling=fixed)

![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white)

[**Live Demo**](https://forge-x-fitness-website.vercel.app/) · [**Features**](#-features) · [**Getting Started**](#-getting-started) · [**Environment**](#-environment-variables) · [**Project Structure**](#-project-structure)

</div>

---

## 📖 Overview

**ForgeX Fitness** started as a high-end promotional website for a fitness center and has grown into a full single-page application. Visitors get a polished, animated landing page; registered members unlock a personal **dashboard** with XP, badges and a leaderboard, a **class calendar**, **guided workouts**, **progress charts**, a **fitness knowledge base**, an **AI workout & nutrition planner** and **ForgeBot**, an AI fitness coach.

Authentication and data storage are handled by **Supabase**, and AI features are powered by **Google Gemini**.

---

## ✨ Features

### 🌐 Public Website

| Section | Highlights |
| :--- | :--- |
| **Hero, Stats & Marquee** | Animated entrance, key numbers and a scrolling brand ticker |
| **About** | Brand story with team imagery |
| **Services** | Searchable and filterable training programs in a custom Swiper carousel |
| **Pricing** | Three membership plans (Starter, Elite, Premium) shared with the checkout; each button starts checkout with that plan selected |
| **FAQ** | Accessible accordion answering the most common questions about plans, payments, cancelling, classes and the AI Planner |
| **Trainers & Testimonials** | Trainer cards and a testimonial slider |
| **Contact** | Lead form built with `react-hook-form` with real-time validation and success feedback. *Explore* on a service card pre-selects that programme here |
| **Theme** | Complete Dark / Light mode across the landing page and the member area, switched with the toggle and persisted between visits |

### 🤖 AI Features

| Feature | Details |
| :--- | :--- |
| **AI Planner** (`/ai-planner`) | A 4-step wizard (*Personal Info → Your Goals → Training → Diet & Nutrition*) that asks for goals, fitness level, days per week, equipment, diet type and allergies, then generates a personalized plan with a **daily macro split**. The plan can be **printed or saved as PDF**, and wizard progress is remembered if you leave and return | The built-in smart planner tailors all three tabs (*Workout, Nutrition, Tips*) to the details entered: no repeated exercises, equipment-aware sessions with warm-up and cool-down, calories and macros from BMR, activity and the target weight and timeline (capped at a safe pace), portion sizes scaled to each meal, allergy-safe and diet-specific foods, and personalised tips |
| **ForgeBot** | Floating AI coach available to signed-in members. Answers common fitness questions offline when the AI is unavailable |
| **Resilient AI calls** | The Gemini service tries a chain of models (`gemini-2.0-flash` → `2.0-flash-lite` → `1.5-flash` → `1.5-flash-8b` → `1.5-pro`) with retry handling for rate limits and blocked responses |

### 🏋️ Member Area *(requires sign-in)*

| Page | What you get |
| :--- | :--- |
| **Dashboard** (`/dashboard`) | **Your Training Schedule** (your next sessions from the real class bookings, each with a Book / View booking / Waitlist button that opens the right day on the Classes page), XP and level system, **achievement badges** (*Rookie Lifter, Consistent King, Heavy Lifter, Goal Crusher, Sleep Master, Hydration Hero, Forge Legend*), top-5 **leaderboard** (real members shown alongside sample competitors), live workout sync toggle (*Start / End Workout*), training schedule and a live gym-traffic widget |
| **Classes** (`/classes`) | Weekly timetable (*HIIT Extreme, Core Power, Yoga Flow, Crossfit WOD*) with a week strip and a full month calendar, coach selection, **bookings that persist** with reminders, a waitlist for full classes and a *My Bookings* list. Supports deep links such as `/classes?date=2026-12-21&book=hiit` |
| **Workouts** (`/workouts`) | Library of routines (*Push Day, Pull Day, Leg Day, Core Crusher* and your own custom workouts) with search and category filters. Open **Details** to preview every exercise with sets, reps and rest, then **Start** a guided session: one set at a time, a rest countdown, finish early, and a summary. Saved sessions earn XP (levels every 100 XP), calories and a training streak and appear under *Recent Activity* |
| **Progress** (`/progress`) | **Weight Journey** area chart, **Body Fat Reduction** bar chart, a *Recent Activity* history from your saved workouts and a **Hydration** tracker (daily water goal, 7-day chart, streak) and a **Body Metrics** calculator (BMI, healthy weight range, BMR and daily calorie targets) |
| **Knowledge** (`/knowledge`) | Fitness knowledge base across *Nutrition, Training, Recovery and Lifestyle*, including foods to eat and to avoid |
| **Settings** (`/settings`) | Personal info, **Membership & Billing** (plan, payment method, billing history, change plan, cancel / resume), notification preferences and account danger-zone actions |

### 💳 Checkout & Membership

Joining is a guided 3-step flow: **Details → Plan → Payment**, followed by a receipt.

| Payment method | What happens |
| :--- | :--- |
| **Credit / Debit Card** | Live card preview, Visa / Mastercard / American Express detection, number formatting, Luhn check, expiry and security-code validation, promo codes (`FORGEX10`, `WELCOME20`) and an order summary. The membership is activated immediately |
| **Bank Transfer** | Copy-able bank details and a payment reference. The membership stays *Awaiting payment* until confirmed |
| **Pay at the Gym** | Reserve now and pay at reception. The membership stays *Awaiting payment* |

Members can open **Settings → Membership & Billing** to see their plan, change it, cancel or resume it and review their billing history, and the profile menu shows their plan status at a glance.

> [!IMPORTANT]
> The checkout is a **demo**: no payment gateway is connected and **nothing is charged**. Card details are only validated in the browser; the full number and security code are never stored (only the brand and last four digits). Use card `4242 4242 4242 4242` with any future date, or `4000 0000 0000 0002` to see a declined payment.
>
> To accept real payments, connect a provider such as Stripe or PayHere in `src/components/PaymentStep.jsx`, replace the placeholder bank details in `src/constants/payment.js` and set `DEMO_CHECKOUT` to `false`. Social links live in `src/constants/social.js`.

### ⚙️ Under the Hood

- 🔐 **Authentication**: email and password sign-up / sign-in via Supabase Auth, with protected routes
- 👤 **Profile menu**: avatar menu in the navbar and dashboard with plan status, level and XP, stats, shortcuts, theme switch and sign out
- ⚡ **Performance**: route-level code splitting (`React.lazy` + `Suspense`) and optimized WebP images
- ♿ **Accessibility**: labelled icon buttons and alt text on images
- 🔎 **SEO**: meta description, Open Graph and Twitter card tags
- 📱 **Responsive**: designed for mobile, tablet and desktop
- ✅ **CI**: every push and pull request runs lint and build on GitHub Actions

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | [React 19](https://react.dev/) + [React Router 7](https://reactrouter.com/) |
| **Build tool** | [Vite](https://vitejs.dev/) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) |
| **Animation** | [Framer Motion](https://www.framer.com/motion/) |
| **Charts** | [Recharts](https://recharts.org/) |
| **Carousel** | [Swiper](https://swiperjs.com/) |
| **Forms** | [React Hook Form](https://react-hook-form.com/) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Backend as a Service** | [Supabase](https://supabase.com/) (Auth + Postgres) |
| **AI** | [Google Gemini](https://ai.google.dev/) via `@google/generative-ai` |
| **Tooling** | ESLint 9, GitHub Actions |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) **20 or newer**
- npm (included with Node.js)
- *(Optional)* A free [Supabase](https://supabase.com/) project for real accounts and cloud data
- *(Optional)* A [Google Gemini API key](https://aistudio.google.com/app/apikey) for AI-generated plans

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/upeka200163/ForgeX-Fitness-Website.git
cd ForgeX-Fitness-Website

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env          # on Windows PowerShell: Copy-Item .env.example .env

# 4. Add your keys to .env, then start the dev server
npm run dev
```

Open the URL printed in the terminal (usually `http://localhost:5173`).

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create an optimized production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run theme:light` | Regenerate `src/light-theme.css` after adding colour classes to the member pages |

---

## 🔑 Environment Variables

Create a `.env` file in the project root (see [`.env.example`](.env.example)):

| Variable | Required for | Where to find it |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Sign-in, saved workouts, leaderboard | Supabase → Project Settings → API |
| `VITE_SUPABASE_ANON_KEY` | Sign-in, saved workouts, leaderboard | Supabase → Project Settings → API |
| `VITE_GEMINI_API_KEY` | AI Planner and ForgeBot | [Google AI Studio](https://aistudio.google.com/app/apikey) |

> [!WARNING]
> Variables starting with `VITE_` are **bundled into the browser build and visible to anyone**. Use a Gemini key with usage limits or restrictions, never a sensitive or billing-critical one. For a production deployment, move AI calls behind a server-side proxy (for example a serverless function).

> [!NOTE]
> **All three variables are optional.** Without them ForgeX runs in **demo mode**: sign-up, sign-in, workouts, progress and the leaderboard work using data stored in your browser only (not a secure backend), and the AI Planner uses a built-in rule-based planner instead of Gemini. Add the keys for real accounts, cloud storage and AI-generated plans.

### Supabase setup

The app uses **Supabase Auth** plus two tables:

| Table | Used for | Columns the app reads or writes |
| :--- | :--- | :--- |
| `profiles` | Member profile, XP, level, badges, leaderboard (one row per auth user, `id` = auth user id) | `id`, `full_name`, `points`, `level`, `badges`, `streak`, `workouts_completed`, `total_hours`, `calories_burned`, `current_weight`, `updated_at` |
| `workouts` | Saved workout history shown in Progress | `user_id`, `title`, `type`, `duration`, `calories`, `date` |

Enable **Row Level Security** on both tables and add policies so users can only read and write their own rows (the leaderboard needs read access to public profile fields).

---

## 📂 Project Structure

```text
ForgeX-Fitness-Website/
├── .github/workflows/ci.yml     # Lint + build on every push / PR
├── public/img/                  # Optimized WebP images and logo
├── src/
│   ├── components/              # Navbar, Hero, Services, Pricing, Trainers, Contact,
│   │                            # AiCoach (ForgeBot), Sidebar, TrafficTracker, ...
│   ├── context/                 # AuthContext (Supabase auth), ThemeContext (dark/light)
│   ├── lib/supabase.js          # Supabase client + configuration check
│   ├── pages/                   # LandingPage, Register, Dashboard, Classes, Workouts,
│   │                            # Progress, Settings, FitnessKnowledge, AiPlanner
│   ├── services/
│   │   ├── api.js               # Mock API for landing-page content
│   │   └── geminiService.js     # Gemini client with model fallback and retries
│   ├── App.jsx                  # Routes, lazy loading, protected routes
│   ├── main.jsx                 # App entry point
│   └── index.css                # Tailwind v4 theme (brand color #D3A523)
├── .env.example                 # Environment variable template
├── SECURITY.md                  # Security policy
├── eslint.config.js
├── vite.config.js
└── package.json
```

---

## 🧭 Routes

| Route | Access | Page |
| :--- | :--- | :--- |
| `/` | Public | Landing page |
| `/register` | Public | Sign up / sign in |
| `/ai-planner` | Public | AI workout & nutrition planner |
| `/dashboard` | 🔒 Members | Dashboard |
| `/classes` | 🔒 Members | Class schedule and calendar |
| `/workouts` | 🔒 Members | Guided workouts |
| `/progress` | 🔒 Members | Progress charts and history |
| `/knowledge` | 🔒 Members | Fitness knowledge base |
| `/settings` | 🔒 Members | Account settings |

Unauthenticated visitors who open a member route are redirected to `/register`.

---

## 🌍 Deployment

The project is deployed on **Vercel**. To deploy your own copy:

1. Import the repository into Vercel (framework preset: **Vite**).
2. Add the three environment variables above in *Project Settings → Environment Variables*.
3. Because the app is a single-page app with client-side routing, make sure deep links such as `/dashboard` fall back to `index.html` (Vercel's Vite preset handles this).

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository and create a branch: `git checkout -b feature/your-feature`
2. Make your changes and run `npm run lint` and `npm run build`
3. Commit with a clear message (for example `feat: add class reservations`)
4. Push and open a Pull Request. CI will run lint and build automatically

To report a security issue, please follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

---


<div align="center">

⭐ If you like this project, consider giving it a star!

*Developed with ❤️ for ForgeX Fitness.*

</div>
