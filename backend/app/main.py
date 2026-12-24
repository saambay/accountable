from fastapi import FastAPI

from app.responses import success

app = FastAPI(title="Accountable")


@app.get("/api/health")
def health() -> dict[str, object]:
    return success({"status": "ok"})
