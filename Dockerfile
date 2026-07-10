FROM grafana/k6:0.51.0
USER root
WORKDIR /app
COPY . .
ENTRYPOINT ["k6"]
