# ISM Prayer Network

Design and build a world-class, ultra-modern, fully responsive web platform inspired by pn.voche.eu (ISM Ministers Prayer Network).

The new platform must retain ALL existing features and workflows, including:

User registration and login

Prayer request submission and viewing

Prayer groups (creation, joining, management)

Prayer room (live or scheduled sessions)

Prayer points (categorised)

Testimony submission and display

Multilingual support

Admin dashboard

Contact system

Now elevate it to a premium global SaaS-level design with:

Modern minimalist UI

Soft-glass card components

Micro-animations and smooth transitions

Fully responsive mobile-first layout

Dark and light mode toggle

Real-time elements where appropriate

Global interactive prayer map

Role-based user dashboard

Filterable prayer requests

Private and public prayer groups

Video testimony capability

Notification system

Optimized performance and SEO-ready structure

The design must feel global, spiritual, elegant, and technologically advanced.
It must be scalable and modular, with clean reusable components.

Include:

Landing page

Authenticated dashboard

Admin dashboard

All user flows fully functional

Clean backend structure ready for expansion

Make it visually stunning, smooth, and intuitive.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ismprayernetwork.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5e7f8ce1-10e2-4e6f-95fe-d0085a39403c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Prayer group video

Group video calls use Daily.co through the Supabase `daily-room` Edge Function. The
Daily API key must be configured as a server secret; it must never be placed in
the frontend environment or committed to the repository:

```sh
supabase secrets set DAILY_API_KEY=<new-daily-api-key> --project-ref <supabase-project-ref>
supabase functions deploy daily-room --project-ref <supabase-project-ref> --no-verify-jwt
```

The call requests camera access and starts with video enabled. Participants can
turn it off with the camera button after joining.
