"""Field definitions for everything the admin dashboard can edit.

The frontend has a matching copy in frontend/src/admin/fields.js.
"""

TOPICS = ["Job opportunity", "Project collaboration", "Open source", "Something else"]

PROFILE_FIELDS = {
    "name": {"label": "Full name", "required": "Enter your full name.", "max": 80},
    "short_name": {"label": "Short name", "required": "Enter the name to show in the greeting.", "max": 40},
    "handle": {"label": "Terminal username", "required": "Enter a terminal username.", "max": 24, "format": "handle"},
    "role": {"label": "Role", "required": "Enter your role.", "max": 80},
    "headline": {"label": "Headline", "required": "Enter a headline.", "max": 120},
    "headline_accent": {"label": "Headline accent", "max": 80},
    "tagline": {"label": "Intro line", "max": 300},
    "email": {"label": "Email", "required": "Enter your email address.", "max": 120, "format": "email"},
    "github_url": {"label": "GitHub link", "max": 200, "format": "url"},
    "linkedin_url": {"label": "LinkedIn link", "max": 200, "format": "url"},
    "location": {"label": "Location", "max": 80},
    "contact_intro": {"label": "Contact intro", "max": 300},
    "open_to_work": {"label": "Open to new opportunities", "type": "bool"},
}

COLLECTIONS = {
    "experience": {
        "fields": {
            "company": {"label": "Company", "required": "Enter the company name.", "max": 120},
            "role": {"label": "Role", "required": "Enter your role.", "max": 120},
            "employment_type": {"label": "Type", "max": 40},
            "location": {"label": "Location", "max": 120},
            "start": {"label": "Start", "required": "Enter when you started, like 2022.", "max": 20},
            "end": {"label": "End", "max": 20},
            "description": {"label": "Description", "max": 1000},
            "highlights": {"label": "Highlights", "type": "list", "item": "highlight", "max": 300, "max_items": 8},
            "tags": {"label": "Skills", "type": "list", "item": "skill", "max": 40, "max_items": 12},
        },
    },
    "projects": {
        "fields": {
            "title": {"label": "Project name", "required": "Enter the project name.", "max": 120},
            "description": {"label": "Description", "required": "Describe the project in one line.", "max": 300},
            "url": {"label": "Project link", "max": 300, "format": "url"},
            "tags": {"label": "Technologies", "type": "list", "item": "technology", "max": 40, "max_items": 10},
        },
    },
    "education": {
        "fields": {
            "institution": {"label": "Institution", "required": "Enter the school or university.", "max": 160},
            "qualification": {"label": "Qualification", "required": "Enter the degree or qualification.", "max": 160},
            "start": {"label": "Start", "required": "Enter when you started, like 2018.", "max": 20},
            "end": {"label": "End", "max": 20},
            "description": {"label": "Description", "max": 600},
            "tags": {"label": "Subjects", "type": "list", "item": "subject", "max": 40, "max_items": 10},
        },
    },
}

MESSAGE_FIELDS = {
    "name": {"label": "Name", "required": "Enter your name.", "max": 100},
    "email": {"label": "Email", "required": "Enter an email address like name@example.com.", "max": 160, "format": "email"},
    "topic": {"label": "Topic", "required": "Choose what your message is about.", "choices": TOPICS},
    "message": {"label": "Message", "required": "Write a message of at least 10 characters.", "max": 5000, "min": 10},
}
