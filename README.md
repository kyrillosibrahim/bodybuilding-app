# Bodybuilding App

A personal bodybuilding planner with a monthly workout calendar, exercise and supplement tracking, progress photos, and an AI coach powered by Google Gemini.

![Angular](https://img.shields.io/badge/Angular-21.2-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PrimeNG](https://img.shields.io/badge/PrimeNG-21.1-0F172A?style=flat-square)
![RxJS](https://img.shields.io/badge/RxJS-7.8-B7178C?style=flat-square&logo=reactivex&logoColor=white)
![Gemini](https://img.shields.io/badge/Google%20Gemini-2.5%20Flash-4285F4?style=flat-square&logo=googlegemini&logoColor=white)

## Features

- Onboarding flow that creates a profile; the rest of the app is guarded until a profile exists
- Monthly calendar view with a day detail page for each date (`/month`, `/day/:date`)
- Exercise library and supplement tracking pages
- Progress page with progress photos
- AI coach chat and AI-assisted meal suggestions and progress evaluation through the Gemini API
- Arabic labels and Arabic date formatting
- Local-first storage with IndexedDB (no backend required)
- Lazy-loaded standalone components and SPA redirects for Netlify

## Tech Stack

- Angular 21 (standalone components, lazy-loaded routes)
- PrimeNG 21 with `@primeuix/themes`
- TypeScript 5.9, RxJS 7.8
- IndexedDB for persistence
- Google Gemini API (`gemini-2.5-flash`)

## Getting Started

```bash
npm install
ng serve
```

Open `http://localhost:4200`.

## Configuration

AI features need a Gemini API key. Provide it in one of two ways:

- Paste your own key on the Profile page inside the app (stored locally in the browser), or
- Set `geminiApiKey` in `src/environments/environment.ts`.

Never commit a real key; any key placed in the frontend bundle can be extracted from the browser.

## Project Structure

```text
src/app/
  core/        ai (Gemini service), db (IndexedDB), guards, models
  features/    onboarding, shell, month, day-detail, exercises,
               supplements, progress, coach, profile
  shared/      components and pipes
```

## Author

**Kyrillos Ibrahim** - Front-End Developer (Angular)

- GitHub: [@kyrillosibrahim](https://github.com/kyrillosibrahim)
- LinkedIn: [Kyrillos Ibrahim](https://www.linkedin.com/in/kyrillos-ibrahim-259217255/)
