from fastapi import FastAPI

app = FastAPI()

@app.get("/api/py/health")
def health() -> dict[str, bool]:
  return {"ok": True}
