import uuid
import psycopg
# Reference: Learned how to write these tests from the pytest docs (https://docs.pytest.org)
import db

# =========================================================
# Challenge Rewards (CK-32) and No Repeat Rewards (CK-33)
# =========================================================

def make_student():
    username = f"user_{uuid.uuid4().hex[:6]}"
    assert db.create_user(username, "SecretPassword1", f"{username}@example.com") is True
    return username

def make_question(difficulty):
    # Adds a coding question the same way the admin page would store it.
    slug = f"test-reward-{uuid.uuid4().hex[:6]}"
    with psycopg.connect(db.DB_URI) as conn:
        conn.execute(
            """
            INSERT INTO coding_questions (slug, title, description, starter_code, checks, difficulty)
            VALUES (%s, 'Reward Test', 'Print hello.', '', '{"output": "hello"}', %s)
            """,
            (slug, difficulty)
        )
    return slug

def test_first_completion_awards_the_reward():  # CK-32
    username = make_student()
    slug = make_question("medium")

    result = db.complete_minigame(username, slug)

    assert result["reward"] == {"gold": 50, "wood": 20, "gems": 0}
    assert result["resources"] == {"gold": 50, "gems": 0, "wood": 20}
    assert slug in result["completed_minigame_ids"]

def test_reward_matches_difficulty():  # CK-32
    username = make_student()
    db.complete_minigame(username, make_question("easy"))
    result = db.complete_minigame(username, make_question("hard"))

    assert result["reward"] == {"gold": 100, "wood": 40, "gems": 1}
    assert result["resources"] == {"gold": 125, "gems": 1, "wood": 50}

def test_replaying_a_challenge_gives_no_reward():  # CK-33
    username = make_student()
    slug = make_question("easy")
    db.complete_minigame(username, slug)

    replay = db.complete_minigame(username, slug)

    assert replay["reward"] is None
    assert replay["resources"] == {"gold": 25, "gems": 0, "wood": 10}  # Unchanged after the replay.
    assert replay["completed_minigame_ids"].count(slug) == 1  # Not saved twice.

def test_unknown_challenge_is_saved_without_a_reward():  # CK-32
    username = make_student()

    result = db.complete_minigame(username, "not-a-real-challenge")

    assert result["reward"] is None
    assert result["resources"] == {"gold": 0, "gems": 0, "wood": 0}
    assert "not-a-real-challenge" in result["completed_minigame_ids"]
