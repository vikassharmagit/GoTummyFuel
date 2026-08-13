# GoTummyFuel

Restaurant POS application with a Spring Boot API and React frontend.

## Run Locally With Docker

```powershell
docker compose up --build
```

Open `http://localhost:8080`.

Default demo logins:

- `manager` / `manager123`
- `admin` / `admin123`

## Build The Production Image

```powershell
docker build -t gotummyfuel:local .
docker run --rm -p 8080:8080 -e JWT_SECRET="ChangeThisSecretAtLeast32Characters" gotummyfuel:local
```

The production image serves both the React app and backend API from one Spring Boot container.

## Deploy To AWS App Runner

Prerequisites:

- Docker Desktop running
- AWS CLI configured with permission for ECR, IAM, CloudFormation, and App Runner

```powershell
.\deploy\deploy-apprunner.ps1 -Region us-east-1 -JwtSecret "ChangeThisAwsSecretAtLeast32Characters"
```

The script builds the Docker image, pushes it to ECR, deploys the App Runner service, and prints the public service URL.

Note: the default container uses H2 file storage. For persistent production data, configure a managed database such as Amazon RDS PostgreSQL and pass the datasource environment variables to the service.
