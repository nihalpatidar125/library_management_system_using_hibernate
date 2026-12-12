FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY Library_Management_System/pom.xml .
COPY Library_Management_System/src ./src
RUN mvn -B clean package dependency:copy-dependencies -DincludeScope=runtime

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/classes ./classes
COPY --from=build /app/target/dependency ./lib
COPY frontend ./frontend
CMD ["java", "-Xmx300m", "-cp", "classes:lib/*", "com.api.ApiServer"]