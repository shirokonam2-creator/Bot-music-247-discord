
FROM eclipse-temurin:21-jre

WORKDIR /opt/Lavalink

ARG LAVALINK_VERSION=4.1.1

ADD https://github.com/lavalink-devs/Lavalink/releases/download/${LAVALINK_VERSION}/Lavalink.jar Lavalink.jar

COPY application.yml application.yml

EXPOSE 2333

CMD ["java", "-jar", "Lavalink.jar"]
