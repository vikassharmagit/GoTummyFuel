# GoTummyFuel

**A simple restaurant point-of-sale (POS) application for managing tables, menus, orders, billing, and purchases.**

## Overview

GoTummyFuel helps restaurant staff run everyday counter and floor operations from one browser-based application. Managers can manage menu items and create orders. Administrators can also customize the floor layout and view the dashboard.

The application is designed to run locally using Docker Desktop, so a user does not need to install Java, Node.js, Maven, or a database separately.

## Table Of Contents

- [Features](#features)
- [Architecture And Tech Stack](#architecture-and-tech-stack)
- [Installation And Setup](#installation-and-setup)
- [Usage](#usage)
- [Configuration](#configuration)
- [Tests](#tests)
- [Troubleshooting](#troubleshooting)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)
- [Contact](#contact)

## Features

- Floor view showing free and occupied tables.
- Admin-only table management: add, rename, and remove unused tables.
- Menu catalog with automatic item codes, categories, prices, active/inactive status, and day-wise availability.
- A shared menu QR code that opens a public, read-only menu with only the items available today.
- Manager and admin menu management.
- Drag menu items into the Current Order panel; items stay visible in the menu.
- Increase or decrease ordered item quantities with automatic line-total and bill-total updates.
- Generate bills and mark table orders as paid.
- Purchase and stock tracking.
- Admin dashboard for daily sales and order information.
- Light and dark theme support.

## Architecture And Tech Stack

```text
Browser
  |
  v
React + Vite frontend
  |
  v
Spring Boot REST API
  |
  v
H2 local database
```

| Area | Technology |
| --- | --- |
| Frontend | React 18, Vite, Axios, React Router |
| Backend | Java 17, Spring Boot 3, Spring Security, Spring Data JPA |
| Database | H2 file database for local use |
| Authentication | JWT-based login |
| Packaging | Docker and Docker Compose |

## Installation And Setup

### Recommended: Run With Docker Desktop

This is the easiest option for non-technical users.

#### 1. Install Docker Desktop

Download and install [Docker Desktop](https://www.docker.com/products/docker-desktop/). On Windows, accept the default WSL setup if Docker Desktop asks for it, then restart the computer if requested.

#### 2. Get The Project

Download the project as a ZIP from [GitHub](https://github.com/vikassharmagit/GoTummyFuel), extract it, and open the extracted folder.

#### 3. Start Docker Desktop

Open **Docker Desktop** from the Start menu. Wait until it reports that Docker is running.

#### 4. Open A Terminal In The Project Folder

On Windows:

1. Open the project folder in File Explorer.
2. Click the address bar.
3. Type `powershell` and press Enter.

#### 5. Start GoTummyFuel

Run this command:

```powershell
docker compose up --build
```

The first run may take several minutes because Docker downloads and builds the application. Keep the terminal open while it runs.

#### 6. Open The Application

Open [http://localhost:8080](http://localhost:8080) in Chrome, Edge, Firefox, or another modern browser.

## Usage

### Sign In

Use the included demo accounts:

| Access | Username | Password | Permissions |
| --- | --- | --- | --- |
| Manager | | Create orders, manage menu items, and manage purchases. |
| Admin | | All manager permissions, floor layout management, and dashboard access. |

### Basic Order Flow

1. Sign in and select a table in Floor View.
2. Drag a menu item into **Current Order**, or select it and choose **Add to Order**.
3. Use `+` and `−` beside an ordered item to adjust its quantity. The price updates automatically.
4. Select **Generate Bill** when the customer is ready to pay.
5. Complete payment to free the table.

### Menu And Floor Management

1. Select **Menu** from the Floor View header to add, edit, activate, or deactivate items.
2. Administrators can add a new table, rename a table, or remove an unused table directly from Floor View.
3. Select **Menu QR** from the Floor View header, then choose **Print** to create one shared menu QR code for every table. Guests can scan it to see today's available menu and prices without signing in.

### Start It Again Later

Open Docker Desktop, open a PowerShell window in the project folder, and run:

```powershell
docker compose up
```

To run the application in the background:

```powershell
docker compose up -d
```

## Configuration

The Docker configuration is in `docker-compose.yml`.

| Setting | Default | Purpose |
| --- | --- | --- |
| `SERVER_PORT` | `8080` | Browser port for the application. |
| `JWT_SECRET` | Local development value | Secret used to sign logins. Change it before sharing or deploying the app. |
| `MENU_TIME_ZONE` | `Asia/Kolkata` | Time zone used for day-wise menu availability. |
| `CORS_ALLOWED_ORIGINS` | Localhost URLs | Allowed browser origins. |
| `PUBLIC_MENU_URL` | The current application address | Optional public menu address encoded into the shared QR code. Use a CloudFront or custom-domain URL here so guests do not see the EC2 IP address. |

### Hide The Server IP In The Menu QR

The QR code must contain an address that guests can open. To avoid exposing the EC2 IP address, place the application behind a public hostname, such as an AWS CloudFront distribution URL, and set `PUBLIC_MENU_URL` to that hostname plus `/menu` before building the image.

For example, create a `.env` file beside `docker-compose.yml` containing:

```text
PUBLIC_MENU_URL=https://d123example.cloudfront.net/menu
```

Then rebuild the application:

```powershell
docker compose up --build -d
```

The resulting QR encodes the CloudFront URL, never the EC2 IP. CloudFront can use its default `cloudfront.net` address, so purchasing a domain is optional.

### Persistent Data

Orders, bills, purchases, menu changes, tables, and users are stored in the H2 database file. The Docker service bind-mounts this data from outside the container image, so replacing an image or running `docker compose up --build` does not reset it.

For local Docker use, data is stored in:

```text
backend/data/gotummyfueldb.mv.db
```

For an EC2 deployment, set a fixed host folder before starting the service:

```bash
export HOST_DATA_DIR=/opt/gotummyfuel/data
docker compose up -d --build
```

Keep the same `HOST_DATA_DIR` value for every deploy. Do not delete that folder. Create an off-server backup before major updates.

### Use A Different Browser Port

If port 8080 is already being used, edit `docker-compose.yml` and change:

```yaml
- "8080:8080"
```

to:

```yaml
- "8082:8080"
```

Then restart with `docker compose up --build` and open [http://localhost:8082](http://localhost:8082).

## Tests

For developers with Java 17 and Maven installed, run backend tests with:

```powershell
cd backend
mvn test
```

For frontend checks, run:

```powershell
cd frontend
npm install
npm run lint
npm run build
```

## Troubleshooting

### Docker command is not found

Docker Desktop is not installed or has not started. Install/open Docker Desktop, wait for it to be running, close PowerShell, then open a new PowerShell window.

### The browser cannot open the application

Wait one or two minutes after `docker compose up --build`, then refresh [http://localhost:8080](http://localhost:8080). Check the terminal window for an error message.

### Stop The Application

When it is running in the current terminal, press `Ctrl+C`.

When it is running in the background, use:

```powershell
docker compose down
```

Your local data remains available the next time you start the application. The host data folder is preserved even when containers are removed.

### Reset All Local Data

> Warning: this permanently deletes local orders, menu changes, purchases, and table changes.

```powershell
docker compose down
Remove-Item -LiteralPath .\backend\data -Recurse -Force
docker compose up --build
```

## Deployment

### GitHub Actions Continuous Deployment To EC2

The repository includes `.github/workflows/deploy-ec2.yml`. A push to `main` that changes application, Docker, or deployment files runs frontend lint/build and backend tests, builds a Docker image tagged with the commit SHA, then deploys it to the EC2 instance over SSH. The instance keeps its H2 data in `/opt/gotummyfuel/data` and the workflow checks both `/menu` and `/api/public/menu` before reporting success. If either check fails, it restores the preceding container.

Before the first push, add these **Actions secrets** in GitHub: **Settings > Secrets and variables > Actions**.

| Secret | Value |
| --- | --- |
| `EC2_HOST` | Public IP address or DNS name of the EC2 instance. |
| `EC2_USER` | SSH user, usually `ubuntu` for Ubuntu EC2 or `ec2-user` for Amazon Linux. |
| `EC2_SSH_KEY` | Full contents of the private `.pem` SSH key. Do not commit this file. |
| `EC2_KNOWN_HOSTS` | The verified SSH host-key entry for the EC2 instance. |
| `JWT_SECRET` | The existing production JWT secret, or a new long random value. Changing it signs out existing staff sessions. |

Add these optional **Actions variables** when applicable:

| Variable | Value |
| --- | --- |
| `PUBLIC_MENU_URL` | Public QR destination such as `https://d123example.cloudfront.net/menu`. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated browser origins when the frontend and API use different origins. |

Generate `EC2_KNOWN_HOSTS` only from a trusted workstation and verify the fingerprint shown by AWS before saving it:

```bash
ssh-keyscan -H YOUR_EC2_HOST
```

On the EC2 instance, Docker must be installed and the SSH user must be able to run Docker. Prepare the persistent data directory once:

```bash
sudo install -d -m 0750 -o "$USER" -g "$USER" /opt/gotummyfuel/data
```

For the first automated deployment, an existing `facade-pos` container is safely migrated to the managed `gotummyfuel` name. Any other container occupying port `8080` stops the workflow rather than risking an unrelated service.

### Build A Docker Image

```powershell
docker build -t gotummyfuel:local .
docker run --rm -p 8080:8080 -e JWT_SECRET="ChangeThisSecretAtLeast32Characters" gotummyfuel:local
```

The Docker image serves the React frontend and Spring Boot API from one container.

### AWS App Runner

You need Docker Desktop and an AWS CLI profile with access to ECR, IAM, CloudFormation, and App Runner.

```powershell
.\deploy\deploy-apprunner.ps1 -Region us-east-1 -JwtSecret "ChangeThisAwsSecretAtLeast32Characters"
```

For a production deployment, use a managed database such as Amazon RDS PostgreSQL instead of the local H2 database.

## Contributing

1. Create a branch for your change.
2. Make the change and run the relevant tests.
3. Commit with a clear message.
4. Open a pull request describing the change and how it was tested.

## License

No license file has been added to this repository yet. Do not assume permission to reuse or redistribute the project outside its intended use until a license is selected.

## Contact

Project repository: [github.com/vikassharmagit/GoTummyFuel](https://github.com/vikassharmagit/GoTummyFuel)
