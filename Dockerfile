FROM python:3.12-slim

LABEL org.opencontainers.image.title="Airplane Radar" \
      org.opencontainers.image.description="Live ADS-B radar in the browser" \
      org.opencontainers.image.licenses="MIT"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    RADAR_HOST=0.0.0.0 \
    RADAR_PORT=8000

WORKDIR /app

RUN groupadd --gid 10001 radar \
    && useradd --uid 10001 --gid radar --create-home radar \
    && chmod 1777 /tmp

COPY index.html data.js flags.js operator-logos.js aircraft-icons.js card-metrics.js card-icons.js engine-icons.js airframe-models.js airframe-3d.js serve.py tz.js favicon.svg logo.png ./
COPY icons ./icons
COPY vendor ./vendor
COPY models ./models

USER radar

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import os, urllib.request; port = os.environ.get('RADAR_PORT', '8000'); urllib.request.urlopen(f'http://127.0.0.1:{port}/health', timeout=3)"

CMD ["python", "serve.py"]
