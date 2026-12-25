"""Starter content, added only when the database is empty."""
import json
import time

PROFILE = {
    "name": "Dineshkumar Selvan",
    "short_name": "Dineshkumar",
    "handle": "dinesh",
    "role": "Linux engineer",
    "headline": "Linux engineer,",
    "headline_accent": "open source at heart",
    "tagline": "I build, automate and contribute to tools that others build on.",
    "email": "you@email.com",
    "github_url": "https://github.com/yourname",
    "linkedin_url": "https://www.linkedin.com/in/yourname",
    "location": "Your city, Country",
    "contact_intro": "Have a role, a project or a question about Linux? Send a message and I'll reply within a day.",
    "open_to_work": True,
}

ITEMS = {
    "experience": [
        {
            "company": "Company name", "role": "Linux engineer", "employment_type": "Full-time",
            "location": "City, Country", "start": "2022", "end": "",
            "description": "Replace with one or two lines about your team and what you own day to day.",
            "highlights": ["An automation you built and the time it saved",
                           "A reliability or performance improvement, ideally with a number"],
            "tags": ["Linux", "Bash", "Ansible", "Docker"],
        },
        {
            "company": "Company name", "role": "Systems intern", "employment_type": "Internship",
            "location": "City, Country", "start": "2021", "end": "2022",
            "description": "Replace with what you learned and contributed during this role.",
            "highlights": ["A key task or project you delivered"],
            "tags": ["Shell scripting", "Git", "Monitoring"],
        },
    ],
    "projects": [
        {"title": "Homelab platform", "description": "A self-hosted setup that runs my services on Linux.",
         "url": "", "tags": ["Linux", "Docker", "Ansible", "Git"]},
        {"title": "Dotfiles", "description": "My shell and editor setup, shared for anyone to use.",
         "url": "", "tags": ["Bash", "Zsh", "Vim", "Git"]},
        {"title": "Automation toolkit", "description": "Scripts that handle routine server tasks automatically.",
         "url": "", "tags": ["Python", "Bash", "Linux", "Cron"]},
    ],
    "education": [
        {"institution": "University name", "qualification": "B.S. in Computer Science", "start": "2018", "end": "2022",
         "description": "Focused on operating systems, networking and software engineering.",
         "tags": ["Operating systems", "Networking", "Data structures"]},
        {"institution": "School name", "qualification": "Higher secondary education", "start": "2016", "end": "2018",
         "description": "Built a strong foundation in mathematics and problem solving.",
         "tags": ["Mathematics", "Computer science"]},
    ],
}


def seed_if_empty(conn) -> None:
    has_profile = conn.execute("SELECT 1 FROM settings WHERE key = 'profile'").fetchone()
    has_items = conn.execute("SELECT 1 FROM items LIMIT 1").fetchone()
    if has_profile or has_items:
        return
    now = int(time.time())
    conn.execute("INSERT INTO settings (key, value) VALUES ('profile', ?)", (json.dumps(PROFILE),))
    for collection, entries in ITEMS.items():
        for position, data in enumerate(entries):
            conn.execute(
                "INSERT INTO items (collection, position, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                (collection, position, json.dumps(data), now, now),
            )
