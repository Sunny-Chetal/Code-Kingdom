# Code Kingdom

## About the Project

Code Kingdom is a gamified programming education application created to help students learn the fundamentals of coding in a fun interactive way. Students learn concepts through completing tutorials and minigames.

By completing coding challenges, students earn resources and currency that they can use to build and expand their own virtual kingdom.


## Features

- **User Authentication:** Account registration, login, and saved progress.
- **Interactive Tutorials:** Learn programming concepts through guided lessons.
- **Coding Minigames:** Complete challenges to earn rewards.
- **Kingdom Management:** Build and upgrade a virtual kingdom using earned resources.
- **Progress Tracking:** Save learning achievements and kingdom progression across devices.
- **Administrator Controls:** Manage questions, difficulty ratings, and lesson progression.

*These features are planned and will be implemented throughout development.*

## Technology Stack

The following stack are proposed and may change as development progresses.

| Component              | Technology                     |
|------------------------|--------------------------------|
| Language               | Python                         |
| Frontend               | React, HTML, CSS, Tailwind CSS |
| Backend                | FastAPI                        |
| Database               | PostgreSQL, SQLAlchemy         |
| Game Framework         | Phaser 3                       |
| Tools                  | Git, GitHub, Jira              |
| Browser Python Runtime | Pyodide in a Web Browser       |



### Prerequisites

The following tools are required to run Code Kingdom locally:

- [ ] Git
- [ ] Node.js 24 and npm
- [ ] Python 3.12
- [ ] Docker Desktop with WSL2 enabled (Windows)
- [ ] Windows PowerShell
- [ ] PyCharm or another IDE (recommended)

Code Kingdom uses PostgreSQL 17 through Docker Compose, so a separate PostgreSQL installation is not required.

Ensure Docker Desktop is running before starting the application.



## Repository Structure

Planned organization:

- `frontend/` — React application and game interface
- `backend/` — Python API, application logic, and database models
- `docs/` — Project documentation
- `.github/` — GitHub workflows and repository configuration
- `.env` —  environment configuration
- `.gitignore` — Files excluded from version control
- `README.md` — Project information and setup instructions


## Team Members

| Name | Role |
|---|---|
| Sunny Chetal | Product Manager & Developer |
| Jordan Graham | Scrum Master & Developer |
| Caio Miyake | Developer |
| Adhvikaa Radhamugundan | Developer |


**Branch naming convention:** `<type>/[<issue-id>-]<short-description>` (e.g., `chore/challenge-import-template`; include an issue ID when one is assigned).

**Commit message convention:** Start with a lowercase type prefix and a concise summary: `feat`, `fix`, `docs`, `chore`, `refactor`, or `test` (e.g., `docs: explain login environment setup`). Include an issue number when one is assigned.

**Code review requirements:** Pull requests targeting `develop` do not require review. Pull requests targeting `main` require approval from at least one teammate who did not author the changes before merge.

## Getting Started

The following instructions describe how to configure and run Code Kingdom locally on Windows.

### 1. Clone the Repository

Clone the repository and switch to the development branch:

```powershell
git clone https://github.com/Sunny-Chetal/Code-Kingdom.git
cd Code-Kingdom
git switch develop
```

### 2. Configure the Python Environment

Create a Python 3.12 virtual environment in the project root:

```powershell
py -3.12 -m venv .venv
```

Activate the virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the Python dependencies:

```powershell
python -m pip install -r requirements.txt
```

Verify the installed dependencies:

```powershell
python -m pip check
```

**PyCharm setup:** In the Project panel, right-click `backend` and select **Mark Directory as > Sources Root**. This lets PyCharm resolve imports such as `from services.core.schemas import ChallengeSubmission`, matching the startup scripts, which launch the backend services from the `backend` directory. Each developer using PyCharm should configure this locally.

### 3. Install Frontend Dependencies

Navigate to the frontend directory and install the required packages:

```powershell
cd frontend
npm.cmd install
cd ..
```

### 4. Configure the Database

Code Kingdom uses PostgreSQL 17 through Docker Compose.

The database container is configured in `docker-compose.yml` and uses port `5432`.

Create your local Docker environment file from the provided template:

```powershell
Copy-Item .env.example .env
```

This file contains the PostgreSQL username, password, and database name used by Docker Compose.

Next, create your local backend environment file:

```powershell
Copy-Item backend/.env.example backend/.env
```

The backend uses `DATABASE_URL` to connect to PostgreSQL. The connection string follows this format:

```env
DATABASE_URL=postgresql+psycopg://<username>:<password>@127.0.0.1:5432/<database>
```

Ensure the username, password, and database name in the backend connection string match the values configured in the root `.env` file.

Local `.env` files are excluded from Git tracking, allowing developers to configure their own database credentials and application secrets without committing them to the repository.

The login portal uses this same `DATABASE_URL` and initializes its user tables from `backend/database/users.sql` when it starts.

#### Configure the Login Environment

The login service has its own environment template. From the project root, create the local file:

```powershell
Copy-Item frontend/login/.env.example frontend/login/.env
```

Open `frontend/login/.env` and replace both example values:

- `SESSION_SECRET` — use a unique random value to sign session cookies. Generate one from the project root with:

  ```powershell
  python -c "import secrets; print(secrets.token_urlsafe(32))"
  ```

- `RESEND_API_KEY` — create a sending-only key in the [Resend dashboard](https://resend.com/api-keys) and paste it after `RESEND_API_KEY=`. See [Resend's API key documentation](https://resend.com/docs/dashboard/api-keys/introduction).

The Resend key is only needed to send password-reset emails. Without it, the application can still run, but password-reset emails will not be sent. The current code uses `Acme <onboarding@resend.dev>` as the sender. For production email, verify a sending domain in Resend and update the sender address in `frontend/login/login.py`; see [Resend's verified-domain guide](https://resend.com/docs/dashboard/domains/introduction).

`frontend/login/.env` is excluded by `.gitignore`. Keep the file and its values private; do not commit it.

**Note:** PostgreSQL initializes its database user and password when the Docker database volume is first created. Changing the password in `.env` after initialization does not automatically change the existing database user's password. Existing installations must update the password within PostgreSQL as well.

Do not commit private credentials or production environment files.

#### Create the Answer Submission Table

With PostgreSQL running and `backend/.env` configured, run this command from the project root:

```powershell
.\.venv\Scripts\python.exe -c "from backend.services.core.db import engine; from backend.services.core.models import ChallengeSubmissionRecord; ChallengeSubmissionRecord.__table__.create(bind=engine, checkfirst=True)"
```

This creates the table used to store submitted challenge answers. Each developer must run it against their local database. If the table already exists, the command leaves it unchanged.

### 5. Start the Application

Ensure Docker Desktop is running.

From the project root, execute:

```powershell
.\start-dev.ps1
```

The startup script automatically launches the following services:

| Service | Port | Description |
|---|---|---|
| React Frontend | 5173 | Application interface and Phaser game |
| FastAPI Gateway | 8000 | Handles frontend API requests |
| FastAPI Core | 8001 | Application logic and database communication |
| PostgreSQL | 5432 | Local application database |

The services run in the background without opening additional PowerShell windows.

The startup script automatically uses the project's Python virtual environment, so manual activation is not required when starting the services.

### 6. Verify the Application

After starting the services, open the following URLs:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173/ |
| Gateway Health | http://127.0.0.1:8000/health |
| Backend Health | http://127.0.0.1:8000/api/health |
| Core Service Health | http://127.0.0.1:8001/health |

A successful database connection returns:

```json
{
  "status": "ok",
  "database": "connected"
}
```

The frontend should display:

`Backend: ok | Database: connected`

This confirms communication between the React frontend, FastAPI gateway, core service, and PostgreSQL database.

#### Make an Administrator Account

New accounts are students. To let an account manage coding questions, sign up normally, then run this in the database (replace `your_username`):

```sql
UPDATE users.login SET role = 'Admin' WHERE username = 'your_username';
```

Administrators see an **Open Admin Dashboard** button after signing in and an **Admin Dashboard** button in the game. Students who open `/admin` are told the page is for administrators only, and the gateway refuses to create, edit, or delete questions for anyone who is not an administrator.

### 7. Stop the Application

From the project root, execute:

```powershell
.\stop-dev.ps1
```

This stops the frontend, FastAPI services, and PostgreSQL container without deleting the database data.

### Development Notes

- The frontend communicates with the backend through the FastAPI gateway.
- The gateway communicates with the core service, which connects to PostgreSQL using SQLAlchemy.
- The startup and shutdown scripts are designed for Windows PowerShell.
- Backend Python changes require restarting the services because automatic reloading is disabled in the background startup script.
- Vite supports hot module replacement for frontend changes.
- Ports `5173`, `8000`, and `8001` must be available before starting the services.
- Local environment configuration, Python virtual environments, and temporary development files should not be committed to GitHub.
- Coding minigames use Pyodide to run Python code in the browser through a Web Worker.
- The existing frontend `npm install` command installs the Pyodide dependency. Runtime files load from a CDN, which requires internet access.
- The code editor supports tab indentation, printed output, Python errors, Run, Stop, and Reset. Execution stops automatically after 10 seconds.
- Stop preserves the editor text. Reset asks for confirmation before discarding edited code.

### Troubleshooting

#### PowerShell Script Execution Is Disabled

If PowerShell prevents the scripts from running, temporarily allow script execution for the current terminal session:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Then run the startup script again.

#### Port Already in Use

Stop any previously running development services:

```powershell
.\stop-dev.ps1
```

Check whether a required port is occupied:

```powershell
Get-NetTCPConnection -LocalPort 5173,8000,8001 -State Listen -ErrorAction SilentlyContinue
```

#### Backend Connection Failed

If the frontend displays `Backend connection failed`, verify that Docker Desktop and both FastAPI services are running.

Check the backend health endpoint:

http://127.0.0.1:8000/api/health

#### Database Connection Failed

Verify that the PostgreSQL container is running:

```powershell
docker compose ps
```

Ensure that the database credentials in `backend/.env` match those in `docker-compose.yml`.

#### Missing Dependencies

Reinstall the required Python or frontend dependencies using the instructions above.

#### Backend Changes Not Appearing

Restart the development services to apply Python code changes:

```powershell
.\stop-dev.ps1
.\start-dev.ps1
```
