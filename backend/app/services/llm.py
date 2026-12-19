import json
import os
from typing import Optional

MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")


def ask_json(system: str, user: str, max_tokens: int = 900, timeout: float = 30, max_retries: int = 2) -> Optional[dict]:
    """Ask OpenAI for a JSON object. Returns None when no key is set or anything fails,
    so callers can fall back to rule-based logic."""
    if not os.getenv("OPENAI_API_KEY"):
        return None
    try:
        from openai import OpenAI

        reply = OpenAI(timeout=timeout, max_retries=max_retries).chat.completions.create(
            model=os.getenv("OPENAI_MODEL", MODEL),
            max_completion_tokens=max_tokens,
            response_format={"type": "json_object"},
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        )
        return json.loads(reply.choices[0].message.content or "{}")
    except Exception:
        return None
