# EventHub: Event Management & Registration Platform

It is a website where an organization can create an event, build a nice public page for it, and let people sign up for free. The organizer then sees who registered, searches through them, and downloads the list as a spreadsheet.

**Live app:** https://event-management-platform-five-alpha.vercel.app/                                                      
**Backend (API):** https://event-management-platform-1-6eqe.onrender.com/api/health                                                
**Code:** https://github.com/sam12125/event-management-platform                                                                                  
**Demo video:** `Pending`

> The free server goes to sleep when nobody uses it. The very first page load can take up to about 50 seconds. After that it is fast.

---

## Tech stack, and why I picked each part

| Part | What I used | Why |
|---|---|---|
| Frontend | React (Vite), React Router, Tailwind CSS, React Hook Form | Fast to build, easy to make responsive, great for forms |
| Backend | Node.js + Express | Simple, popular, and I can use JavaScript everywhere |
| Database | **MongoDB** (Atlas free tier) | Event pages and forms are flexible: each event has different sections and fields. MongoDB stores that kind of data naturally |
| Login | Passwords hashed with bcrypt, session in an httpOnly cookie (JWT) | Passwords are never stored as plain text, and scripts in the browser cannot read the cookie |
| Checks | Zod on the server, plus checks in the browser | Every input is validated twice |
| Images | Cloudinary (local folder when developing) | Free hosting servers erase local files, Cloudinary keeps them |
| Emails | Nodemailer with Mailtrap (sandbox) | Safe testing. The assignment allows a sandbox |
| Hosting | Render (backend) + Vercel (frontend) | Free tiers |

---

## How to run it on your own computer

You need: **Node.js 20 or newer**, **Git**, and a free **MongoDB Atlas** database.

**1. Get the code**
```bash
git clone https://github.com/sam12125/event-management-platform.git
cd event-management-platform
```

**2. Set up the backend**
```bash
cd server
npm install
```
Create a file named `.env` inside `server/` and copy the keys from `.env.example`:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development

SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_mailtrap_username
SMTP_PASS=your_mailtrap_password
MAIL_FROM="EventHub <no-reply@eventhub.test>"

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Start the backend:
```bash
npm run dev
```
You should see `MongoDB connected` and `Server on 5000`.

**3. Set up the frontend** (open a second terminal)
```bash
cd client
npm install
npm run dev
```
Open **http://localhost:5173**. The frontend forwards `/api` calls to the backend automatically.

---

## Test credentials - Organization
Email - test01@gmail.com                                                                                                                                                                    
Password - 11111111

---

## What is finished, and what is not
Finished (all 9 core modules)                                                                                                                                                                                       
- Organization sign-up, login, logout, own dashboard, with logo upload                                                                                                                           
- Organization dashboard with stats, upcoming/past events, recent registrations                                                                                                                                               
- Event creation with banner and logo                                                                                                                                                                                          
- Landing page builder: 7 sections, add/remove/hide/reorder, colours, fonts, preview                                                                                                                                                  
- Dynamic registration form builder: 9 field types, required/optional, custom options, validation                                                                                                                                         
- Ticket categories, seats, event limit, registration dates, remaining seats, automatic stop                                                                                                                                           
- Publish, unpublish, close, and a readable public link                                                                                                                                                                               
- Participant registration, unique ID, confirmation page, confirmation email                                                                                                                                                      
- Event management: stats, participant list, search, filters, CSV export, edit, cancel, delete                                                           

## Project layout

```
event-management/
├── client/                 React app
│   └── src/
│       ├── pages/          Login, Signup, Dashboard, CreateEvent, EventDetail,
│       │                   Participants, PublicEvent
│       ├── components/     PageBuilder, FormBuilder, TicketEditor, PublishPanel,
│       │                   EventActions, LandingPage, FormPreview, Layout
│       ├── context/        AuthContext (who is logged in)
│       └── lib/            Section definitions
└── server/                 Express API
    ├── models/             Organization, Event, Registration
    ├── controllers/        The logic for each feature
    ├── routes/             URL to controller mapping
    ├── middleware/         Login check, image upload
    ├── utils/              Field rules, email sending, image storage
    └── server.js
```

---

## Main API routes (for developers)

| Method | URL | Who | What it does |
|---|---|---|---|
| POST | `/api/auth/signup`, `/login`, `/logout` | anyone | Account access |
| GET | `/api/auth/me` | logged in | Current organization |
| GET/POST | `/api/events` | logged in | List and create events |
| GET/PUT/DELETE | `/api/events/:id` | owner | View, edit, delete |
| PUT | `/api/events/:id/tickets` | owner | Tickets and registration window |
| PUT | `/api/events/:id/form` | owner | Registration form |
| PUT | `/api/events/:id/page` | owner | Landing page content and theme |
| PUT | `/api/events/:id/status` | owner | Publish, unpublish, close |
| POST | `/api/events/:id/cancel` | owner | Cancel the event |
| GET | `/api/events/:id/stats` | owner | Per-event numbers |
| GET | `/api/events/:id/registrations` | owner | Search and filter participants |
| GET | `/api/events/:id/registrations/export` | owner | CSV download |
| GET | `/api/public/events/:slug` | anyone | Public event page data |
| POST | `/api/public/events/:slug/register` | anyone | Register for an event |

---

## Deployment

- **Backend on Render:** root directory `server`, build `npm install`, start `npm start`. All keys are added in Render's Environment settings.
- **Frontend on Vercel:** root directory `client`. A `vercel.json` forwards `/api` calls to the backend, so the login cookie stays on one domain and works in every browser.
- **Database:** MongoDB Atlas. The live app uses its own database (`eventplatform_prod`), separate from my development data.

---

Built by **Saiyam Vaid**. Thank you for reviewing my work.
