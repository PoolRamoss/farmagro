FROM python:3.12-slim AS builder

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

FROM python:3.12-slim

WORKDIR /app

RUN addgroup --system farmagro \
 && adduser --system --ingroup farmagro --uid 1001 farmagro

COPY --from=builder /install /usr/local
COPY app ./app

RUN chown -R farmagro:farmagro /app
USER 1001

EXPOSE 8000

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

CMD ["gunicorn", "app.main:app", "--bind", "0.0.0.0:8000", "--workers", "4", "--timeout", "120"]
