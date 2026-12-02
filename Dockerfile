FROM eclipse-temurin:21-jdk AS builder
WORKDIR /app
COPY . .
RUN chmod +x ./mvnw && ./mvnw -q -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=builder /app/*/target/*.jar /app/jars/

ENV JAVA_OPTS="-Xms24m -Xmx48m -XX:MaxMetaspaceSize=72m -Xss256k -XX:+UseSerialGC -XX:+TieredCompilation -XX:TieredStopAtLevel=1"

CMD ["sh", "-c", "\
  java $JAVA_OPTS -Dserver.port=8888 -jar /app/jars/config-server-*.jar & \
  sleep 15 && \
  java $JAVA_OPTS -Dserver.port=8761 -jar /app/jars/discovery-server-*.jar & \
  sleep 15 && \
  java $JAVA_OPTS -Dserver.port=8081 -jar /app/jars/user-service-*.jar & \
  sleep 6 && \
  java $JAVA_OPTS -Dserver.port=8082 -jar /app/jars/schedule-service-*.jar & \
  sleep 6 && \
  java $JAVA_OPTS -Dserver.port=8083 -jar /app/jars/queue-service-*.jar & \
  sleep 6 && \
  java $JAVA_OPTS -Dserver.port=8084 -jar /app/jars/analytics-service-*.jar & \
  sleep 10 && \
  java $JAVA_OPTS -Dserver.port=${PORT:-8080} -jar /app/jars/api-gateway-*.jar \
"]
