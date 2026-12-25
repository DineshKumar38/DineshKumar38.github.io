# Dineshkumar's portfolio

A personal portfolio with a built-in admin dashboard.

- **Website** (`/`): home with a 3D terminal, work experience, projects, education and a contact form. Light and dark themes.
- **Admin dashboard** (`/admin`): log in to edit your profile, experience, projects and education, and read messages from the contact form. Changes show up on the site immediately, with no code edits or redeploys.

| Part | Tech |
| --- | --- |
| Frontend | React 19, Vite, three.js |
| Backend | Python 3.10+, Flask, SQLite |
| Deploy | Docker (one container serves the site and the API) |

## Run it on your computer

You need **Python 3.10+** and **Node.js 18+**.

**1. Start the backend** (terminal 1)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                 # then open .env and set ADMIN_PASSWORD
python wsgi.py                       # API on http://127.0.0.1:5000
```

The first run creates `backend/data/portfolio.db` with starter content.

**2. Start the frontend** (terminal 2)

```bash
cd frontend
npm install
npm run dev                          # site on http://localhost:5173
```

Open http://localhost:5173 for the site and http://localhost:5173/admin for the dashboard. Vite forwards `/api` requests to the backend.

## Update your content

1. Go to `/admin` and log in with your `ADMIN_PASSWORD`.
2. **Profile**: name, headline, intro line, email, GitHub, LinkedIn and location. The *terminal username* is what the 3D terminal types for `whoami`.
3. **Experience / Projects / Education**: add, edit, delete and reorder entries. New entries go to the top. Leave *End* empty for a current role, and it gets the "Current" badge.
4. **Messages**: everything sent through the contact form, with reply, mark read and delete.

Logins last 12 hours and end when you close the tab.

## Deploy on a Linux server with Docker

```bash
cp backend/.env.example backend/.env
# Set ADMIN_PASSWORD and SECRET_KEY in backend/.env:
#   python3 -c "import secrets; print(secrets.token_hex(32))"
docker compose up -d --build
```

The site runs on port 8000. Your content lives in the `portfolio-data` Docker volume, so it survives rebuilds.

**Back up** the database any time:

```bash
docker compose cp portfolio:/data/portfolio.db ./portfolio-backup.db
```

### HTTPS with nginx (recommended)

Put nginx in front and get a free certificate from Let's Encrypt (`sudo certbot --nginx`). A minimal site config:

```nginx
server {
    server_name yourdomain.com;
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

When nginx is in front, add `TRUST_PROXY=1` to `backend/.env`, so rate limits see real visitor IPs.

### Without Docker

```bash
cd frontend && npm install && npm run build      # creates frontend/dist
cd ../backend && pip install -r requirements.txt
gunicorn --workers 2 --threads 4 --bind 127.0.0.1:8000 wsgi:app
```

Flask serves `frontend/dist` automatically. Run gunicorn under systemd to keep it running.

## Project layout

```
backend/
  app/
    __init__.py       app setup, error handling, serves the built site
    specs.py          every editable field and its limits
    validation.py     checks incoming data against specs.py
    store.py          database reads and writes
    routes_public.py  /api/content and /api/messages
    routes_admin.py   /api/admin/* (login required)
    seed.py           starter content for a new database
  tests/test_api.py   python -m unittest discover -s tests -v
  wsgi.py
frontend/
  src/
    site/             the public website (TerminalScene.jsx is the 3D terminal)
    admin/            the dashboard (fields.js defines the forms)
    styles/base.css   colour tokens for light and dark themes
```

**Adding a new field** (for example a project image link): add it to `backend/app/specs.py`, add it to the matching form in `frontend/src/admin/fields.js`, then show it in the site component.

**Changing colours**: edit the variables at the top of `frontend/src/styles/base.css`. The light theme is first, the dark theme is below it.

## Security notes

- Admin login is off until `ADMIN_PASSWORD` is set (at least 8 characters).
- Login attempts and contact messages are rate limited per IP.
- Links you save must start with `http://` or `https://`, so content can't inject scripts.
- The contact form has a hidden spam trap that quietly drops bot submissions.
- Rate limits are kept in memory for each worker, which is fine for a personal site.
