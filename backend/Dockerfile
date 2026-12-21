FROM python:3.12-slim
WORKDIR /srv/thinkbro
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app ./app
EXPOSE 8000
RUN useradd --create-home --uid 10001 thinkbro
USER thinkbro
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
