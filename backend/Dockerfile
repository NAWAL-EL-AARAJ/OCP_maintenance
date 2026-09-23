FROM python:3.11-slim

WORKDIR /app

# build-essential : au cas où une dépendance (scipy/scikit-learn/pillow...) doive compiler
# faute de wheel précompilé pour cette plateforme. PyMySQL est pur Python, pas besoin de
# libmysqlclient-dev.
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN chmod +x docker-entrypoint.sh

EXPOSE 8000

ENTRYPOINT ["./docker-entrypoint.sh"]
