FROM python:3.13-alpine
WORKDIR /app
COPY server.py ./
COPY web ./web
ENV PYTHONUNBUFFERED=1
USER 65534:65534
CMD ["python", "/app/server.py"]
