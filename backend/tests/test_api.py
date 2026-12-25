"""Run with:  python -m unittest discover -s tests -v   (from the backend folder)"""
import tempfile
import unittest
from pathlib import Path

from app import create_app

PASSWORD = "correct-horse-battery"


class ApiTestCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        tmp = Path(self.tmp.name)
        (tmp / "dist").mkdir()
        (tmp / "dist" / "index.html").write_text("<html>site</html>")
        self.app = create_app({
            "DATABASE_PATH": str(tmp / "test.db"),
            "STATIC_DIR": str(tmp / "dist"),
            "ADMIN_PASSWORD": PASSWORD,
            "SECRET_KEY": "test-secret",
            "SECRET_KEY_GENERATED": False,
        })
        self.client = self.app.test_client()

    def tearDown(self):
        self.tmp.cleanup()

    def auth(self):
        res = self.client.post("/api/admin/login", json={"password": PASSWORD})
        self.assertEqual(res.status_code, 200)
        return {"Authorization": f"Bearer {res.get_json()['token']}"}

    # Public -------------------------------------------------------------

    def test_content_is_seeded(self):
        data = self.client.get("/api/content").get_json()
        self.assertEqual(data["profile"]["handle"], "dinesh")
        self.assertEqual(len(data["experience"]), 2)
        self.assertEqual(len(data["projects"]), 3)
        self.assertEqual(len(data["education"]), 2)

    def test_message_validation(self):
        res = self.client.post("/api/messages", json={"name": "", "email": "nope", "topic": "Spam", "message": "hi"})
        self.assertEqual(res.status_code, 422)
        self.assertEqual(set(res.get_json()["fields"]), {"name", "email", "topic", "message"})

    def test_message_saved_and_honeypot_ignored(self):
        good = {"name": "Ada", "email": "ada@example.com", "topic": "Open source", "message": "Hello there, nice site!"}
        self.assertEqual(self.client.post("/api/messages", json=good).status_code, 201)
        self.assertEqual(self.client.post("/api/messages", json={**good, "website": "spam.biz"}).status_code, 201)
        msgs = self.client.get("/api/admin/messages", headers=self.auth()).get_json()
        self.assertEqual(len(msgs), 1)
        self.assertFalse(msgs[0]["is_read"])

    def test_message_rate_limit(self):
        good = {"name": "Ada", "email": "ada@example.com", "topic": "Open source", "message": "Hello there, nice site!"}
        codes = [self.client.post("/api/messages", json=good).status_code for _ in range(6)]
        self.assertEqual(codes[:5], [201] * 5)
        self.assertEqual(codes[5], 429)

    # Auth ---------------------------------------------------------------

    def test_admin_requires_login(self):
        self.assertEqual(self.client.get("/api/admin/profile").status_code, 401)
        bad = {"Authorization": "Bearer not-a-real-token"}
        self.assertEqual(self.client.get("/api/admin/profile", headers=bad).status_code, 401)

    def test_wrong_password(self):
        res = self.client.post("/api/admin/login", json={"password": "wrong"})
        self.assertEqual(res.status_code, 401)

    def test_login_off_without_password(self):
        app = create_app({"DATABASE_PATH": str(Path(self.tmp.name) / "b.db"), "ADMIN_PASSWORD": "short"})
        res = app.test_client().post("/api/admin/login", json={"password": "short"})
        self.assertEqual(res.status_code, 503)

    # Admin content -------------------------------------------------------

    def test_profile_rejects_unsafe_links(self):
        h = self.auth()
        profile = self.client.get("/api/admin/profile", headers=h).get_json()
        profile["github_url"] = "javascript:alert(1)"
        res = self.client.put("/api/admin/profile", json=profile, headers=h)
        self.assertEqual(res.status_code, 422)
        self.assertIn("github_url", res.get_json()["fields"])
        profile["github_url"] = "https://github.com/dinesh"
        profile["short_name"] = "Dinesh"
        res = self.client.put("/api/admin/profile", json=profile, headers=h)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(self.client.get("/api/content").get_json()["profile"]["short_name"], "Dinesh")

    def test_project_crud_and_order(self):
        h = self.auth()
        res = self.client.post("/api/admin/projects", json={"title": ""}, headers=h)
        self.assertEqual(res.status_code, 422)
        res = self.client.post("/api/admin/projects", json={
            "title": "Kernel notes", "description": "Notes on building kernels.",
            "url": "https://example.com", "tags": ["C", " Linux ", ""]}, headers=h)
        self.assertEqual(res.status_code, 201)
        new = res.get_json()
        self.assertEqual(new["tags"], ["C", "Linux"])
        projects = self.client.get("/api/content").get_json()["projects"]
        self.assertEqual(projects[0]["title"], "Kernel notes")  # new items go to the top

        res = self.client.put(f"/api/admin/projects/{new['id']}", json={**new, "title": "Kernel build notes"}, headers=h)
        self.assertEqual(res.get_json()["title"], "Kernel build notes")

        ids = [p["id"] for p in projects]
        reordered = ids[1:] + ids[:1]
        res = self.client.put("/api/admin/projects/order", json={"ids": reordered}, headers=h)
        self.assertEqual([p["id"] for p in res.get_json()], reordered)
        res = self.client.put("/api/admin/projects/order", json={"ids": reordered[:-1]}, headers=h)
        self.assertEqual(res.status_code, 409)

        self.assertEqual(self.client.delete(f"/api/admin/projects/{new['id']}", headers=h).status_code, 200)
        self.assertEqual(self.client.delete(f"/api/admin/projects/{new['id']}", headers=h).status_code, 404)

    def test_unknown_collection(self):
        self.assertEqual(self.client.get("/api/admin/secrets", headers=self.auth()).status_code, 404)

    def test_message_read_and_delete(self):
        self.client.post("/api/messages", json={"name": "Ada", "email": "ada@example.com",
                                                 "topic": "Job opportunity", "message": "We have a role for you."})
        h = self.auth()
        msg = self.client.get("/api/admin/messages", headers=h).get_json()[0]
        res = self.client.patch(f"/api/admin/messages/{msg['id']}", json={"is_read": True}, headers=h)
        self.assertTrue(res.get_json()["is_read"])
        self.assertEqual(self.client.get("/api/admin/session", headers=h).get_json()["unread_messages"], 0)
        self.assertEqual(self.client.delete(f"/api/admin/messages/{msg['id']}", headers=h).status_code, 200)

    # Frontend serving ---------------------------------------------------

    def test_spa_fallback_and_api_404(self):
        for path in ("/", "/admin"):
            with self.client.get(path) as res:
                self.assertIn(b"site", res.data)
        res = self.client.get("/api/nothing-here")
        self.assertEqual(res.status_code, 404)
        self.assertEqual(res.get_json()["error"], "Not found.")
        with self.client.get("/..%2F..%2Fetc%2Fpasswd") as res:
            self.assertNotIn(b"root:", res.data)

if __name__ == "__main__":
    unittest.main()
