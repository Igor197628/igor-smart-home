FROM python:3.13-alpine
WORKDIR /app
RUN pip install --no-cache-dir websocket-client==1.8.0
COPY server.py planos.py extension_bridge.py ./
COPY web ./web
ENV PYTHONUNBUFFERED=1
USER 65534:65534
CMD ["python", "/app/server.py"]
