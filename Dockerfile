FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend

ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ARG VITE_PUBLIC_MENU_URL
ENV VITE_PUBLIC_MENU_URL=${VITE_PUBLIC_MENU_URL}

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

FROM maven:3.9.9-eclipse-temurin-17-alpine AS backend-build
WORKDIR /app/backend

COPY backend/pom.xml ./
RUN mvn -B dependency:go-offline

COPY backend/src ./src
COPY --from=frontend-build /app/frontend/dist ./src/main/resources/static
RUN mvn -B package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

ENV SERVER_PORT=8080
ENV H2_CONSOLE_ENABLED=false
ENV JPA_SHOW_SQL=false
ENV JPA_FORMAT_SQL=false

COPY --from=backend-build /app/backend/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
