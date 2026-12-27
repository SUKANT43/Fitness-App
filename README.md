<div align="center">

<img src="./frontend/assets/icon.png" alt="PulseFit Logo" width="110" />

# PulseFit

**Your personal full-stack TypeScript fitness, challenge, and nutrition companion — built to run either online (Express + MongoDB + Cloudinary) or 100% offline (SQLite).**

![TypeScript](https://img.shields.io/badge/TypeScript-100%25-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-Expo_SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-NativeWind_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-Backend-111827?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Cloud_Mode-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Offline_Mode-003B57?style=for-the-badge&logo=sqlite&logoColor=white)

<br />

<img src="./docs/assets/banner.png" alt="PulseFit App Showcase Banner" width="100%" />

</div>

---

## Table of Contents

- [Features](#features)
- [Dual-Mode Architecture (`web` vs `local`)](#dual-mode-architecture-web-vs-local)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Environment Configuration](#environment-configuration)
- [Quick Start](#quick-start)
- [Building the Android APK](#building-the-android-apk)
- [REST API Reference](#rest-api-reference)
- [Security Highlights](#security-highlights)

---

## Features

### Exercises Library (Up to 5 Photos & Grouped Chart)
- Preset muscle groups: **Chest**, **Biceps**, **Triceps**, **Shoulder**, **Forearms**, **Core**, **Lat**, **Abs**, **Back**, **Legs**, and **Cardio** — plus custom groups.
- Tag each exercise with its **workout kind** (`Strength`, `Hypertrophy`, `Cardio`, `HIIT`, `Bodyweight`, `Powerlifting`, `Mobility`, `Endurance`, or custom).
- Attach **0 to 5 images per exercise** (Gallery or Camera) stored on Cloudinary in `web` mode or on-device in `local` mode.
- Interactive **Exercise Type Chart** and dynamic **group-by filter chips** built from your created exercises, with full **CRUD**.

### Challenges, Home Combo Box & Timeline Player
- **Home Active Challenge Combo Box**: switch which challenge drives the entire Home dashboard (hero banner, attendance tiles, Progress Timeline Player, Completion Ring, and Weight Progress chart), persisted across restarts.
- Create named challenges using an interactive **Calendar Range Picker** (`startDate → endDate`), accent color, workout kind, starting weight, and **aimed weight**.
- Color-coded **Attendance Calendar**:
  - **Present** (Emerald)
  - **Absent** (Rose)
  - **Rest** (Amber)
  - **Unlogged** (Neutral)
- **Challenge Completion Ring & Aimed Weight Progress Bar** (SVG radial chart with Present / Absent / Rest / Remaining counts and streak badge).
- **Aimed vs. Daily Weight Trend Chart** (SVG line + gradient area chart with dashed target line and live goal delta).
- **Progress Timeline Player** (Challenges & their daily log photos only, available on both **Home** and **Challenge Detail** in `web` & `local` modes):
  - Ordered strictly by each photo's exact `addedAt` date & time
  - **Play / Pause**, **Prev / Next**, touch-draggable **Slider scrubber**
  - Speed control from **`0.1×` to `10×`** (`0.1×`, `0.5×`, `1×`, `2×`…`10×`)
  - Live frame metadata (`Added <Date • Time>`, log date, status badge, weight, note)
  - **Download / Export Video to Gallery** button with 3 filters:
    - **Speed / Time selection (`0.1×` – `10×`)**: exported video plays at the exact selected speed (e.g. `10×` = 0.1s/photo, `1×` = 1s/photo, `0.1×` = 10s/photo)
    - **Calendar date range filter** — defaults from **Day 1 (`startDate`) to finished date (`endDate`)** of the challenge, automatically skipping any days in between with no photos (`All`, `Last 7`, or custom dates selectable anytime)
    - **Individual image selection** checklist (`Select all` / `Clear all`)
    - Renders H.264 **MP4** on the backend via **`ffmpeg-static`** in `web` mode (saved straight to Gallery/Photos via `expo-media-library`), renders **WebM** in-browser via Canvas + `MediaRecorder` in both modes, and saves selected ordered photos to a dedicated Gallery album in offline `local` mobile mode.

### Image & Video Viewers (Native Pinch-In / Pinch-Out Zoom)
- Tap **any** photo across Exercises, Nutrition/Recipes, multi-image pickers, or the Challenge Timeline Player to open a full-screen zoom viewer.
- Tap **any** video in Daily Logs (`0 to 2` workout videos per day, works in both `web` Cloudinary & `local` SQLite modes) to play it full-screen with **`expo-video`** controls AND zoom in/out.
- Powered by **`react-native-gesture-handler`** + **`react-native-reanimated`** (`GestureHandlerRootView` inside `<Modal>`) for smooth 60fps two-finger **pinch-in & pinch-out**, single-finger **pan** while zoomed, **double-tap zoom** (`1× ↔ 2.5×`), and **`+` / `−` / `%` reset** controls (`100%–400%`) on **Android, iOS, and Web**.

### Daily Logs (Full CRUD + Multi-Photo & Videos + Live Nutrition)
- Log **Present / Absent / Rest**, daily **weight**, notes, **0 to 4 daily progress photos**, and **0 to 2 daily workout videos** per day (each stamped with exact `addedAt` DateTime).
- Dynamic **Workout Focus** chips (`Chest`, `Abs`, `Biceps`, etc.) and **multi-select group filter** for **Exercises Done** (including **Select all shown / Clear shown**).
- Automatically displays that exact date's **Daily Nutrition summary** (total calories, protein, fiber, and meal names) pulled straight from your Nutrition logs — with a stack-pushed **+ Log Food / Edit in Nutrition** screen (`NutritionDetail`) so pressing Back returns directly to that Challenge's Daily Log.
- Full **Create / Read / Update / Delete** for daily logs.

### Nutrition & Constant Saved Recipes Library
- Track daily meals by **name**, **meal type** (`Breakfast`, `Lunch`, `Dinner`, `Snack`), **quantity** (`g` or `ml`), **calories**, **protein**, and **fiber** against customizable daily macro goals.
- Add per-ingredient breakdowns (**ingredient name, quantity, kcal**) with a one-tap **Use sum** helper for total calories.
- Upload **0 to 4 recipe images** per food entry or saved recipe.
- **Saved Recipes Library**: create your go-to meals once and log them to any date in one tap with a **servings multiplier** (`0.5×`, `1×`, `1.5×`, `2×`, or custom) and live macro preview.
- Toggle **"Also save to Saved Recipes"** when logging any new custom food.

### Theme, Security & Auth
- **Light & Dark Theme** powered by NativeWind v4 (Tailwind CSS), persisted across restarts with a quick toggle on auth, dashboard, and profile screens.
- **Separate Device App Lock & Fingerprint**: optional PIN/password (SHA-256 hashed via `expo-crypto`) + **Fingerprint / Face ID** (`expo-local-authentication`) stored strictly in isolated device storage (`expo-secure-store`) — completely separate from login auth and never sent to the server. Rendered as a non-destructive overlay so locking never wipes navigation, forms, or picked images, and temporarily suppressed while OS Gallery/Camera/biometric prompts are open.
- **Stack / Linked-List Back Navigation**: `backBehavior="history"` on bottom tabs and stack-pushed `NutritionDetail` route so Back returns naturally through your navigation history.
- **Full Email OTP Flows** (`web` mode via **Nodemailer**):
  - **Create Account** with confirm password + 6-digit email OTP verification (`PendingRegistration` TTL collection).
  - **Forgot Password** with 6-digit email OTP reset.
  - **Delete Account** with 6-digit email OTP confirmation + **full hard delete** of all MongoDB collections and Cloudinary images.

---

## Dual-Mode Architecture (`web` vs `local`)

Switch the entire app between **Cloud API** and **Offline SQLite** using a single variable in `frontend/.env`:

```env
EXPO_PUBLIC_DATA_MODE=web    # Express + MongoDB + Cloudinary + Nodemailer OTP
EXPO_PUBLIC_DATA_MODE=local  # 100% offline SQLite (expo-sqlite) — skips login screen
```

```mermaid
flowchart LR
  UI["React Native UI (Expo + NativeWind)"] --> SVC["Typed Service Layer"]
  SVC -->|"EXPO_PUBLIC_DATA_MODE=web"| API["Express 5 + TypeScript API"]
  SVC -->|"EXPO_PUBLIC_DATA_MODE=local"| DB_LOCAL["On-Device SQLite (pulsefit_local.db)"]
  API --> MONGO["MongoDB (Mongoose)"]
  API --> CLOUD["Cloudinary (Images)"]
  API --> MAIL["Nodemailer (SMTP OTP)"]
  UI -.->|"Isolated Keystore/Keychain"| LOCK["App Lock + Fingerprint (expo-secure-store)"]
```

| Capability | `web` Mode | `local` Mode |
| --- | --- | --- |
| Auth / Login screen | Required (JWT + Email OTP) | Skipped automatically (`Athlete` profile) |
| Database | MongoDB (`mongoose`) | SQLite (`expo-sqlite`) |
| Images | Cloudinary (0–5 exercise, 0–4 daily/food) | Local device URIs |
| Forgot Password / Delete Account OTP | Nodemailer Gmail SMTP | N/A (offline) |
| App Lock + Fingerprint | Supported (on-device) | Supported (on-device) |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React Native `0.88`, Expo SDK `58`, TypeScript `strict`, NativeWind v4 (Tailwind CSS), React Navigation, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-svg`, `expo-video`, `expo-media-library`, `expo-file-system`, `expo-linear-gradient`, `expo-image-picker`, `expo-sqlite`, `expo-secure-store`, `expo-local-authentication`, `expo-crypto`, Axios |
| **Backend** | Express `5`, TypeScript `strict`, Mongoose (`MongoDB`), Nodemailer (`SMTP`), Cloudinary, Multer, JWT, `bcryptjs`, Zod, Helmet, CORS, Morgan, `tsx` |

---

## Project Structure

```text
Fitness-App/
├── docs/
│   └── assets/
│       └── banner.png                  # README showcase banner
├── backend/                            # Express 5 + TypeScript REST API
│   ├── src/
│   │   ├── config/                     # env, db, cloudinary, mailer
│   │   ├── controllers/                # auth, exercise, challenge, dailyLog, food, recipe
│   │   ├── middlewares/                # auth (JWT), upload (Multer), error handler
│   │   ├── models/                     # User, PendingRegistration, Exercise, Challenge, DailyLog, FoodLog, Recipe
│   │   ├── routes/                     # /api/auth, /exercises, /challenges, /daily-logs, /foods, /recipes
│   │   ├── services/                   # cloudinary.service, mail.service, video.service (FFmpeg MP4 export)
│   │   ├── types/                      # Express Request augmentation
│   │   ├── utils/                      # date, httpError
│   │   ├── app.ts
│   │   └── server.ts                   # Binds 0.0.0.0 for LAN/device testing
│   ├── .env                            # Local secrets (gitignored)
│   ├── .env.sample                     # Safe template
│   └── tsconfig.json
├── frontend/                           # React Native (Expo SDK 58) + TypeScript
│   ├── assets/                         # icon.png, android-icon-foreground.png, splash-icon.png, favicon.png
│   ├── src/
│   │   ├── components/                 # Charts, calendars, ImageViewerModal, VideoViewerModal, PhotoTimelinePlayer, VideoExportModal, pickers
│   │   ├── constants/                  # env (web/local flag), fitness presets
│   │   ├── context/                    # ThemeContext, AuthContext, AppLockContext
│   │   ├── local/                      # SQLite schema & local repositories (db, auth, exercise, challenge, food)
│   │   ├── navigation/                 # RootNavigator (stack + history tabs) & typed param lists
│   │   ├── screens/                    # Auth, AppLock, Dashboard, Exercises, Challenges, Nutrition, Profile
│   │   ├── services/                   # Dual-mode routers (Express API or SQLite)
│   │   ├── types/                      # Shared TypeScript interfaces
│   │   └── utils/                      # storage, appLock.storage, date, image helpers
│   ├── .env                            # Local frontend config (gitignored)
│   ├── .env.sample                     # Safe template
│   ├── app.json                        # PulseFit branding, package com.sukant.pulsefit, plugins
│   ├── eas.json                        # local-apk & web-apk build profiles
│   ├── tailwind.config.js
│   ├── global.css
│   └── App.tsx
└── .gitignore                          # Ignores .env while keeping .env.sample tracked
```

---

## Environment Configuration

### Backend (`backend/.env` — copy from `backend/.env.sample`)

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | API server port | `5000` |
| `NODE_ENV` | Runtime mode | `development` |
| `CLIENT_URL` | Frontend origin (optional) | `http://localhost:8081` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/fitness_app` |
| `JWT_SECRET` | Secret used to sign JWTs | `<long-random-string>` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `SMTP_HOST` | SMTP host for Nodemailer | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_SECURE` | TLS mode (`true` for 465) | `false` |
| `SMTP_USER` | Email sender account | `your_email@gmail.com` |
| `SMTP_PASS` | Gmail App Password | `<16-char-app-password>` |
| `EMAIL_FROM` | From display header | `Fitness App <your_email@gmail.com>` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `your_api_key` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your_api_secret` |

### Frontend (`frontend/.env` — copy from `frontend/.env.sample`)

| Variable | Description | Example |
| --- | --- | --- |
| `EXPO_PUBLIC_DATA_MODE` | `web` (Cloud API) or `local` (Offline SQLite) | `local` or `web` |
| `EXPO_PUBLIC_API_URL` | Backend URL for `web` mode (use PC LAN IP on a phone) | `http://192.168.1.10:5000/api` |

---

## Quick Start

### 1. Run in Local Offline Mode (`SQLite`, no backend needed)

```powershell
cd frontend
# Ensure frontend/.env has EXPO_PUBLIC_DATA_MODE=local
npm install
npx expo start -c
```

Scan the QR code with **Expo Go** — login is skipped automatically and all data persists inside SQLite on your device.

### 2. Run in Web Mode (`Express + MongoDB + Cloudinary + Nodemailer`)

```powershell
# Terminal 1 — ensure MongoDB is running on localhost:27017
cd backend
npm install
npm run dev

# Terminal 2 — ensure frontend/.env has EXPO_PUBLIC_DATA_MODE=web and your PC's LAN IP
cd frontend
npm install
npx expo start -c
```

### Type Checks & Backend Build

```powershell
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix frontend run typecheck
```

---

## Building the Android APK

[eas.json](./frontend/eas.json) includes ready-to-use APK profiles:

- **`local-apk`** — standalone offline SQLite APK (`EXPO_PUBLIC_DATA_MODE=local`)
- **`web-apk`** — cloud-connected APK (`EXPO_PUBLIC_DATA_MODE=web`)

### Option A: Cloud Build via EAS (no Android Studio required)

**Offline SQLite build (`local-apk`):**

```powershell
cd C:\Users\ilakiya\Desktop\Fitness-App\Fitness-App\frontend
npx eas-cli login
npx eas-cli build --platform android --profile local-apk
```

**Cloud API build (`web-apk`):**

```powershell
cd C:\Users\ilakiya\Desktop\Fitness-App\Fitness-App\frontend
npx eas-cli login
npx eas-cli build --platform android --profile web-apk
```

When it finishes, EAS gives you a **direct `.apk` download link** (and QR code) so you can download it and send/install it on your phone.

### Option B: Local Gradle Build on Windows

```powershell
cd C:\Users\ilakiya\Desktop\Fitness-App\Fitness-App\frontend
$env:EXPO_PUBLIC_DATA_MODE = "local"
npx expo prebuild --platform android --no-install --clean

cd android
$env:JAVA_HOME = "C:\Program Files\Android\openjdk\jdk-21.0.8"
$env:ANDROID_HOME = "C:\Users\ilakiya\AppData\Local\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
.\gradlew.bat assembleRelease --no-daemon

Copy-Item -Force "app\build\outputs\apk\release\app-release.apk" "C:\Users\ilakiya\Desktop\Project-Build\PulseFit-local.apk"
```

Output path:
```text
C:\Users\ilakiya\Desktop\Project-Build\PulseFit-local.apk
```

---

## REST API Reference

All routes except `/api/health` and public `/api/auth/*` endpoints require `Authorization: Bearer <jwt>`.

| Group | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| **Health** | `GET` | `/api/health` | Server health check |
| **Auth** | `POST` | `/api/auth/register/send-otp` | Validate sign-up & email 6-digit OTP |
| | `POST` | `/api/auth/register/verify` | Verify OTP & create account + JWT |
| | `POST` | `/api/auth/login` | Sign in with email & password |
| | `POST` | `/api/auth/forgot-password` | Email 6-digit password reset OTP |
| | `POST` | `/api/auth/verify-reset-otp` | Verify reset OTP |
| | `POST` | `/api/auth/reset-password` | Reset password with valid OTP |
| | `GET` | `/api/auth/me` | Fetch current user & macro goals |
| | `PATCH` | `/api/auth/profile` | Update profile, goals & avatar (`avatar`) |
| | `POST` | `/api/auth/delete-account/send-otp` | Email 6-digit account deletion OTP |
| | `DELETE` | `/api/auth/delete-account` | Verify OTP & hard delete all data + images |
| **Exercises** | `GET` | `/api/exercises` | List exercises (`?muscleGroup=&workoutKind=`) |
| | `GET` | `/api/exercises/stats` | Grouped chart counts |
| | `POST` | `/api/exercises` | Create exercise (`images[]`, max 5) |
| | `PATCH` | `/api/exercises/:id` | Update exercise (`keepImageUrls`, `images[]`) |
| | `DELETE` | `/api/exercises/:id` | Delete exercise & Cloudinary images |
| **Challenges** | `GET` | `/api/challenges` | List challenges with computed stats |
| | `GET` | `/api/challenges/:id` | Challenge detail, logs, chart series & gallery |
| | `POST` | `/api/challenges` | Create challenge |
| | `PATCH` | `/api/challenges/:id` | Update challenge |
| | `DELETE` | `/api/challenges/:id` | Delete challenge, logs & Cloudinary photos |
| | `POST` | `/api/challenges/:id/export-video` | Render filtered timeline MP4 (`speedRate`, `startDate`, `endDate`, `selectedUrls`) |
| **Daily Logs** | `GET` | `/api/daily-logs/challenge/:challengeId` | List logs for a challenge |
| | `PUT` | `/api/daily-logs/challenge/:challengeId/:date` | Upsert daily log (`photos[]`, max 4) |
| | `DELETE` | `/api/daily-logs/:id` | Delete daily log & Cloudinary photos |
| **Foods** | `GET` | `/api/foods?date=YYYY-MM-DD` | Daily food entries + macro totals |
| | `POST` | `/api/foods` | Log food (`ingredients`, `images[]`, max 4) |
| | `PATCH` | `/api/foods/:id` | Update food entry (`keepImageUrls`, `images[]`) |
| | `DELETE` | `/api/foods/:id` | Delete food entry & owned Cloudinary images |
| **Recipes** | `GET` | `/api/recipes` | List constant saved recipes |
| | `POST` | `/api/recipes` | Create saved recipe (`images[]`, max 4) |
| | `PATCH` | `/api/recipes/:id` | Update saved recipe |
| | `DELETE` | `/api/recipes/:id` | Delete saved recipe & Cloudinary images |
| | `POST` | `/api/recipes/:id/log` | Log saved recipe to a date with `servings` |

---

## Security Highlights

- All `.env` files are strictly gitignored; only `.env.sample` templates are tracked.
- Account passwords are hashed with `bcryptjs` (backend) and SHA-256 via `expo-crypto` (local mode).
- All email OTPs (register, forgot password, delete account) are 6-digit `crypto.randomInt` codes stored **SHA-256 hashed** with a **15-minute expiry** (MongoDB TTL cleanup for pending sign-ups).
- Device **App Lock** password & biometric toggle live solely inside `expo-secure-store` under dedicated keys with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
- Copying a **Saved Recipe** into a daily `FoodLog` stores an empty `publicId`, so deleting a daily log never deletes the master recipe photo from Cloudinary.
- Confirming **Delete Account** performs a full hard delete across every MongoDB collection and removes every Cloudinary image owned by that user.
