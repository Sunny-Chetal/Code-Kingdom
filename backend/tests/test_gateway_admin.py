# Tests that only administrators can create, edit, or delete coding questions through the gateway.
# The login and core services are replaced with stand-ins, so these tests need neither running.
from fastapi.testclient import TestClient

from gateway import main as gateway

client = TestClient(gateway.app)

QUESTION = {
    "slug": "test-admin-only",
    "title": "Admin Only",
    "description": "Create a variable named gold with a value of 100, then print it.",
    "starter_code": "",
    "checks": {"variables": {"gold": 100}, "output": "100"},
    "difficulty": "easy",
}


def sign_in_as(monkeypatch, role):  # Makes the gateway believe the cookie belongs to a user with this role.
    async def fake_user(cookie):
        return {"username": "tester", "role": role}
    monkeypatch.setattr(gateway, "get_signed_in_user", fake_user)


def record_core_calls(monkeypatch):  # Replaces the core service and remembers what reached it.
    calls = []

    async def fake_forward(method, path, payload=None):
        calls.append((method, path))
        return {"id": 1, **(payload or {})}
    monkeypatch.setattr(gateway, "forward_to_core", fake_forward)
    return calls


def test_signed_out_users_cannot_change_questions(monkeypatch):  # CK-10
    calls = record_core_calls(monkeypatch)
    assert client.post("/api/coding-questions", json=QUESTION).status_code == 401
    assert client.delete("/api/coding-questions/1").status_code == 401
    assert calls == []  # Nothing reached the core service.


def test_students_cannot_change_questions(monkeypatch):  # CK-10
    sign_in_as(monkeypatch, "Student")
    calls = record_core_calls(monkeypatch)
    client.cookies.set("session", "student-cookie")
    assert client.post("/api/coding-questions", json=QUESTION).status_code == 403
    assert client.patch("/api/coding-questions/1", json={"title": "New"}).status_code == 403
    assert client.delete("/api/coding-questions/1").status_code == 403
    assert calls == []
    client.cookies.clear()


def test_admins_can_change_questions(monkeypatch):  # CK-10
    sign_in_as(monkeypatch, "Admin")
    calls = record_core_calls(monkeypatch)
    client.cookies.set("session", "admin-cookie")
    assert client.post("/api/coding-questions", json=QUESTION).status_code == 201
    assert client.patch("/api/coding-questions/1", json={"title": "New"}).status_code == 200
    assert client.delete("/api/coding-questions/1").status_code == 204
    assert [method for method, path in calls] == ["POST", "PATCH", "DELETE"]
    client.cookies.clear()


def test_anyone_can_still_read_questions(monkeypatch):  # CK-10: the game needs to list questions for students.
    calls = record_core_calls(monkeypatch)
    assert client.get("/api/coding-questions").status_code == 200
    assert calls == [("GET", "/coding-questions")]
