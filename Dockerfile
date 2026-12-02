FROM eclipse-temurin:21-jdk AS builder
WORKDIR /app
COPY . .
RUN chmod +x ./mvnw && ./mvnw -q -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=builder /app/*/target/*.jar /app/jars/

ENV JAVA_OPTS="-Xms32m -Xmx64m -XX:MaxMetaspaceSize=96m -Xss256k -XX:+UseSerialGC -XX:+TieredCompilation -XX:TieredStopAtLevel=1"

CMD ["sh", "-c", "\
  java $JAVA_OPTS -jar /app/jars/config-server-*.jar & \
  sleep 8 && \
  java $JAVA_OPTS -jar /app/jars/discovery-server-*.jar & \
  sleep 10 && \
  java $JAVA_OPTS -jar /app/jars/user-service-*.jar & \
  sleep 4 && \
  java $JAVA_OPTS -jar /app/jars/schedule-service-*.jar & \
  sleep 4 && \
  java $JAVA_OPTS -jar /app/jars/queue-service-*.jar & \
  sleep 4 && \
  java $JAVA_OPTS -jar /app/jars/analytics-service-*.jar & \
  sleep 6 && \
  java $JAVA_OPTS -Dserver.port=${PORT:-8080} -jar /app/jars/api-gateway-*.jar \
"]
