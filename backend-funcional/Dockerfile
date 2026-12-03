# Build with the same Java release configured by the project.
FROM maven:3.9-eclipse-temurin-25 AS builder

WORKDIR /app

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src
COPY mvnw ./mvnw
COPY .mvn ./.mvn
RUN chmod +x mvnw
COPY src ./src
RUN ./mvnw -B clean package -DskipTests

# Runtime
FROM eclipse-temurin:25-jre

WORKDIR /app
COPY --from=builder /app/target/farmagro-backend-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
