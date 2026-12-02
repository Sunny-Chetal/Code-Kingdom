import psycopg
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy.engine import make_url
from psycopg.rows import dict_row
from pwdlib import PasswordHash
from kingdom_catalog import validate_building, building_types, building_prices

# Documentation references: Psycopg connections, parameters, and transactions:
# https://www.psycopg.org/psycopg3/docs/basic/usage.html
# Psycopg row factories: https://www.psycopg.org/psycopg3/docs/api/rows.html
# Feature reference: shared PostgreSQL persistence for accounts and game progress.
# Uses 127.0.0.1 (avoids IPv6 timeout) and matches the project's Docker credentials
PROJECT_ROOT = Path(__file__).resolve().parents[2]
# Reference: (https://github.com/theskumar/python-dotenv)
load_dotenv(PROJECT_ROOT / "backend" / ".env")

# Reference: (https://docs.python.org/3/library/os.html#os.getenv)
DB_URI = (
    make_url(os.environ["DATABASE_URL"])
    .set(drivername="postgresql")
    .render_as_string(hide_password=False)
)

hasher = PasswordHash.recommended()

# PostgreSQL schema and constraint reference:
# https://www.postgresql.org/docs/current/ddl-constraints.html
# Feature reference: initialize account and stats tables without replacing existing data.
def init_db():
    with psycopg.connect(DB_URI) as conn:
        conn.execute("CREATE SCHEMA IF NOT EXISTS users;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users.login(
                username VARCHAR(255) PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(50) NOT NULL DEFAULT 'Student'
            );
        """)
        conn.execute("""
            ALTER TABLE users.login
                ADD COLUMN IF NOT EXISTS role VARCHAR(50) NOT NULL DEFAULT 'Student';
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users.stats(
                username VARCHAR(255) PRIMARY KEY,
                gold INT DEFAULT 0,
                gems INT DEFAULT 0,
                wood INT DEFAULT 0,
                buildings VARCHAR(40)[] DEFAULT '{}',
                minigames VARCHAR(40)[] DEFAULT '{}',
                tutorials VARCHAR(40)[] NOT NULL DEFAULT '{}',
                FOREIGN KEY (username) REFERENCES users.login(username)
            );
        """)
        # Adds replay progress to databases created before tutorial completion and minigame completion was added.
        conn.execute("""
            ALTER TABLE users.stats
                ADD COLUMN IF NOT EXISTS tutorials VARCHAR(40)[] NOT NULL DEFAULT '{}';
        """)

        conn.execute("""
                    ALTER TABLE users.stats
                        ADD COLUMN IF NOT EXISTS minigames VARCHAR(40)[] NOT NULL DEFAULT '{}';
                """)
        conn.execute("""
                    ALTER TABLE users.stats
                        ADD COLUMN IF NOT EXISTS gold INTEGER NOT NULL DEFAULT 0,
                        ADD COLUMN IF NOT EXISTS gems INTEGER NOT NULL DEFAULT 0,
                        ADD COLUMN IF NOT EXISTS wood INTEGER NOT NULL DEFAULT 0,
                        ADD COLUMN IF NOT EXISTS buildings VARCHAR(40)[] NOT NULL DEFAULT '{}';
                    """)

# Feature reference: account registration and login lookups; credentials are stored as hashes.
def get_user_by_username(username: str):
    with psycopg.connect(DB_URI, row_factory=dict_row) as conn:
        user = conn.execute(
            "SELECT * FROM users.login WHERE username = %s",
            (username,)
        ).fetchone()
        if user and not user.get("role"):
            user["role"] = "Student"
        return user

def create_user(username: str, password: str, email: str) -> bool:
    try:
        with psycopg.connect(DB_URI) as conn:
            conn.execute(
                "INSERT INTO users.login (username, email, password) VALUES (%s, %s, %s)",
                (username, email, hasher.hash(password))
            )
            conn.execute(
                "INSERT INTO users.stats (username) VALUES (%s) ON CONFLICT DO NOTHING",
                (username,)
            )
        return True
    except psycopg.errors.UniqueViolation:
        return False

# Feature reference: save and retrieve per-user tutorial and minigame completion progress.
def get_completed_tutorial_ids(username: str) -> list[str]:
    with psycopg.connect(DB_URI) as conn:
        row = conn.execute(
            "SELECT COALESCE(tutorials, ARRAY[]::VARCHAR(40)[]) FROM users.stats WHERE username = %s",
            (username,)
        ).fetchone()
        return row[0] if row else []

def get_completed_minigame_ids(username: str) -> list[str]:
    with psycopg.connect(DB_URI) as conn:
        row = conn.execute(
            "SELECT COALESCE(minigames, ARRAY[]::VARCHAR(40)[]) FROM users.stats WHERE username = %s",
            (username,)
        ).fetchone()
        return row[0] if row else []

def mark_minigame_completed(username: str, minigame_id: str) -> list[str]:
    with psycopg.connect(DB_URI) as conn:
        row = conn.execute(
            """
            -- Reference: (https://www.postgresql.org/docs/current/sql-insert.html)
            INSERT INTO users.stats AS existing_stats (username, minigames) 
            VALUES (%s, ARRAY[%s]::VARCHAR(40)[])
            ON CONFLICT (username) DO UPDATE
            SET minigames = CASE
                WHEN EXCLUDED.minigames[1] = ANY(COALESCE(existing_stats.minigames, ARRAY[]::VARCHAR(40)[]))
                    THEN COALESCE(existing_stats.minigames, ARRAY[]::VARCHAR(40)[])
                ELSE array_append(COALESCE(existing_stats.minigames, ARRAY[]::VARCHAR(40)[]), EXCLUDED.minigames[1])
            END
            RETURNING COALESCE(minigames, ARRAY[]::VARCHAR(40)[])
            """,
            (username, minigame_id)
        ).fetchone()
        return row[0] if row else []


#Reference: Learned how to stop a reward from being given twice (locking the student's row) from the PostgreSQL docs (https://www.postgresql.org/docs/current/explicit-locking.html)
#Reference: Learned how database transactions work from the Psycopg docs (https://www.psycopg.org/psycopg3/docs/basic/transactions.html);
# Gold must match DIFFICULTY_REWARDS in backend/services/core/models.py (shown on the admin page).
CHALLENGE_REWARDS = {
    "easy": {"gold": 25, "wood": 10, "gems": 0},
    "medium": {"gold": 50, "wood": 20, "gems": 0},
    "hard": {"gold": 100, "wood": 40, "gems": 1},
}

def get_challenge_reward(conn, minigame_id: str) -> dict | None:  # Looks up the reward for a challenge by its slug.
    # The coding_questions table belongs to the core service, so it may not exist yet on a fresh database.
    table = conn.execute("SELECT to_regclass('public.coding_questions')").fetchone()[0]
    if table is None:
        return None
    row = conn.execute("SELECT difficulty FROM coding_questions WHERE slug = %s", (minigame_id,)).fetchone()
    return CHALLENGE_REWARDS.get(row[0]) if row else None

def complete_minigame(username: str, minigame_id: str) -> dict:
    # Saves a passed challenge and adds its reward to the student's balances, but only the first time.
    with psycopg.connect(DB_URI) as conn:
        conn.execute("INSERT INTO users.stats (username) VALUES (%s) ON CONFLICT (username) DO NOTHING", (username,))
        # FOR UPDATE locks the student's row, so two quick submissions cannot both be rewarded.
        completed_ids = conn.execute(
            "SELECT COALESCE(minigames, ARRAY[]::VARCHAR(40)[]) FROM users.stats WHERE username = %s FOR UPDATE",
            (username,)
        ).fetchone()[0]

        reward = None
        if minigame_id not in completed_ids:
            reward = get_challenge_reward(conn, minigame_id)
            earned = reward or {"gold": 0, "wood": 0, "gems": 0}  # Unknown challenges are saved without a reward.
            conn.execute(
                """
                UPDATE users.stats
                SET minigames = array_append(COALESCE(minigames, ARRAY[]::VARCHAR(40)[]), %s),
                    gold = gold + %s, wood = wood + %s, gems = gems + %s
                WHERE username = %s
                """,
                (minigame_id, earned["gold"], earned["wood"], earned["gems"], username)
            )

        row = conn.execute(
            "SELECT minigames, gold, gems, wood FROM users.stats WHERE username = %s", (username,)
        ).fetchone()
        return {
            "completed_minigame_ids": row[0],
            "reward": reward,  # None when nothing was earned, for example on a replay.
            "resources": {"gold": row[1], "gems": row[2], "wood": row[3]},
        }

def mark_tutorial_completed(username: str, tutorial_id: str) -> list[str]:
    # Updates the account's completion array without adding duplicate tutorial IDs.
    with psycopg.connect(DB_URI) as conn:
        row = conn.execute(
            """
            INSERT INTO users.stats AS existing_stats (username, tutorials)
            VALUES (%s, ARRAY[%s]::VARCHAR(40)[])
            ON CONFLICT (username) DO UPDATE
            SET tutorials = CASE
                WHEN EXCLUDED.tutorials[1] = ANY(COALESCE(existing_stats.tutorials, ARRAY[]::VARCHAR(40)[]))
                    THEN COALESCE(existing_stats.tutorials, ARRAY[]::VARCHAR(40)[])
                ELSE array_append(COALESCE(existing_stats.tutorials, ARRAY[]::VARCHAR(40)[]), EXCLUDED.tutorials[1])
            END
            RETURNING COALESCE(tutorials, ARRAY[]::VARCHAR(40)[])
            """,
            (username, tutorial_id)
        ).fetchone()
        return row[0] if row else []

# Feature reference: validate a submitted password against the stored hash.
# Password-hashing API reference: https://frankie567.github.io/pwdlib/
def verify_password(user, password: str) -> bool:
    if not user or not user.get("password"):
        return False
    return hasher.verify(password, user["password"])

# Feature reference: find and update account credentials during password recovery.
def get_user_by_email(email: str):
    with psycopg.connect(DB_URI, row_factory=dict_row) as conn:
        user = conn.execute(
            "SELECT * FROM users.login WHERE email = %s",
            (email,)
        ).fetchone()
        if user and not user.get("role"):
            user["role"] = "Student"
        return user

def update_user_password(username: str, new_password: str) -> bool:
    try:
        with psycopg.connect(DB_URI) as conn:
            conn.execute(
                "UPDATE users.login SET password = %s WHERE username = %s",
                (hasher.hash(new_password), username)
            )
        return True
    except Exception as e:
        print(f"Error updating password for {username}: {e}")
        return False

# Reference: Existing code within the file
def get_kingdom_state(username: str) -> dict[str, dict[str, int] | list[str]]:
    with psycopg.connect(DB_URI, row_factory=dict_row) as conn:
        #Get correct user from the table and check if they exist using username
        user = conn.execute(
            "SELECT username FROM users.login WHERE username = %s",
            (username,)
        ).fetchone()
        if not user:
            raise LookupError(f"User {username} not found")

        #Either create the user's stats if they have none or do nothing in the Stats table
        conn.execute(
            "INSERT INTO users.stats (username) VALUES (%s) ON CONFLICT DO NOTHING",
            (username,)
        )

        #Get resources and saved building identifiers from the same stats row
        state = conn.execute(
            "SELECT gold, gems, wood, COALESCE(buildings, ARRAY[]::VARCHAR(40)[]) AS buildings "
            "FROM users.stats WHERE username = %s",
            (username,)
        ).fetchone()

        if state is None:
            raise RuntimeError(f"Kingdom state for user {username} not found")

        return {
            "resources": {"gold": state["gold"], "gems": state["gems"], "wood": state["wood"]},
            "buildings": state["buildings"],
        }

def save_kingdom_state(username: str, gold: int, gems: int, wood: int, buildings: list[str]) -> dict[str, dict[str, int] | list[str]]:
    if not (type(gold) is int and type(gems) is int and type(wood) is int):
        raise ValueError("Kingdom Resources Are Invalid Types")

    if not (0 <= gold <= 2147483647):
        raise ValueError("Gold Is Out Of Range")

    if not (0 <= gems <= 2147483647):
        raise ValueError("Gems Is Out Of Range")

    if not (0 <= wood <= 2147483647):
        raise ValueError("Wood Is Out Of Range")

    building_validity = validate_building(buildings)

    if building_validity is False:
        raise ValueError("Only One Building Of Each Type Can Be Saved")

    with psycopg.connect(DB_URI, row_factory=dict_row) as conn:
        user = conn.execute(
            "SELECT username FROM users.login WHERE username = %s",
            (username,)
        ).fetchone()
        if not user:
            raise LookupError(f"User {username} not found")

        conn.execute(
            "INSERT INTO users.stats (username) VALUES (%s) ON CONFLICT DO NOTHING",
            (username,)
        )

        #Save resources and current buildings together, leaving other progress unchanged
        state = conn.execute(
            "UPDATE users.stats SET gold = %s, gems = %s, wood = %s, buildings = %s "
            "WHERE username = %s RETURNING gold, gems, wood, buildings",
            (gold, gems, wood, buildings, username)
        ).fetchone()

        if state is None:
            raise RuntimeError(f"Kingdom state for user {username} could not be saved")

        result = {
            "resources": {"gold": state["gold"], "gems": state["gems"], "wood": state["wood"]},
            "buildings": state["buildings"],
        }

    return result


# Feature reference: validate building purchases and persist their costs and upgrades.
class PurchaseError(Exception):
    #A purchase the student is not allowed to make, with a message to show them
    pass

class InsufficientResourcesError(PurchaseError):
    #The student can't afford the building; missing says how much more of each resource they need
    def __init__(self, message: str, missing: dict[str, int]):
        super().__init__(message)
        self.missing = missing

def purchase_building(username: str, building_id: str) -> dict[str, dict[str, int] | list[str]]:
    #Buy a building version for the student if they have enough resources
    if building_id not in building_prices:
        raise PurchaseError(f"Unknown building {building_id}")

    building_type = building_types[building_id]
    level_one_id = building_type.lower() + "I"
    price = building_prices[building_id]
    #Readable name for messages, e.g. "libraryIIa" becomes "Library IIa"
    label = building_type + " " + building_id[len(building_type):]

    with psycopg.connect(DB_URI, row_factory=dict_row) as conn:
        user = conn.execute(
            "SELECT username FROM users.login WHERE username = %s",
            (username,)
        ).fetchone()
        if not user:
            raise LookupError(f"User {username} not found")

        conn.execute(
            "INSERT INTO users.stats (username) VALUES (%s) ON CONFLICT DO NOTHING",
            (username,)
        )

        #FOR UPDATE locks the student's row, so two quick purchases can't both spend the same resources
        state = conn.execute(
            "SELECT gold, gems, wood, COALESCE(buildings, ARRAY[]::VARCHAR(40)[]) AS buildings "
            "FROM users.stats WHERE username = %s FOR UPDATE",
            (username,)
        ).fetchone()

        #Find the version of this building the student already has, if any
        owned = state["buildings"]
        current = next((building for building in owned if building_types.get(building) == building_type), None)

        if current == building_id:
            raise PurchaseError(f"You already own {label}.")
        if building_id == level_one_id and current is not None:
            raise PurchaseError(f"You already have a {building_type}.")
        if building_id != level_one_id and current is None:
            raise PurchaseError(f"Build {building_type} I before upgrading it.")
        if building_id != level_one_id and current != level_one_id:
            raise PurchaseError(f"Your {building_type} is already upgraded.")

        #Check the balance before buying; nothing is changed if the student can't afford it
        missing = {resource: price[resource] - state[resource] for resource in price if state[resource] < price[resource]}
        if missing:
            raise InsufficientResourcesError(f"Not enough resources to buy {label}.", missing)

        #Replace the old version of this building with the new one and subtract the cost
        new_buildings = [building for building in owned if building != current] + [building_id]
        state = conn.execute(
            "UPDATE users.stats SET buildings = %s, gold = gold - %s, gems = gems - %s, wood = wood - %s "
            "WHERE username = %s RETURNING gold, gems, wood, buildings",
            (new_buildings, price["gold"], price["gems"], price["wood"], username)
        ).fetchone()

        return {
            "resources": {"gold": state["gold"], "gems": state["gems"], "wood": state["wood"]},
            "buildings": state["buildings"],
        }
