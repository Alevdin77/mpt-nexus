FROM eclipse-temurin:21-jdk AS builder
WORKDIR /app
COPY . .
RUN chmod +x ./mvnw && ./mvnw -q -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=builder /app/*/target/*.jar /app/jars/

ENV JAVA_OPTS="-Xms32m -Xmx96m -XX:MaxMetaspaceSize=96m -Xss256k -XX:+UseSerialGC -XX:+TieredCompilation -XX:TieredStopAtLevel=1"
ENV CONFIG_SERVER_URL="http://127.0.0.1:8888"

CMD ["sh", "-c", "\
  java $JAVA_OPTS -jar /app/jars/config-server-*.jar & \
  sleep 12 && \
  java $JAVA_OPTS -jar /app/jars/discovery-server-*.jar & \
  sleep 12 && \
  java $JAVA_OPTS -Dserver.port=${PORT:-8080} -jar /app/jars/api-gateway-*.jar \
"]
