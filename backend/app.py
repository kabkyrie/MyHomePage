import os
import secrets
import hashlib
import base64

from pathlib import Path
from urllib.parse import urlencode

import requests

from dotenv import load_dotenv
from flask import (
    Flask,
    render_template,
    redirect,
    request,
    session,
    url_for,
    flash,
    jsonify,
    current_app,
)

from flask_session import Session


BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv("FLASK_SECRET_KEY", "").strip()

if not SECRET_KEY:
    raise RuntimeError(
        "FLASK_SECRET_KEY is not configured. "
        "Create backend/.env and set FLASK_SECRET_KEY."
    )

CLIENT_ID = os.getenv("YANDEX_CLIENT_ID", "").strip()
CLIENT_SECRET = os.getenv("YANDEX_CLIENT_SECRET", "").strip()

REDIRECT_URI = os.getenv(
    "YANDEX_REDIRECT_URI",
    "http://127.0.0.1:5000/auth/yandex/callback",
).strip()

PORTFOLIO_URL = os.getenv(
    "PORTFOLIO_URL",
    "https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/",
).strip()

COOKIE_SECURE = (
    os.getenv("COOKIE_SECURE", "false").lower()
    in ("true", "1", "yes")
)

FLASK_DEBUG = (
    os.getenv("FLASK_DEBUG", "false").lower()
    in ("true", "1", "yes")
)

PORT = int(os.getenv("PORT", "5000"))


AUTHORIZE_URL = "https://oauth.yandex.ru/authorize"
TOKEN_URL = "https://oauth.yandex.ru/token"
USER_INFO_URL = "https://login.yandex.ru/info"


app = Flask(__name__)

SESSION_DIR = Path(
    os.getenv(
        "SESSION_FILE_DIR",
        "/tmp/flask_magic_sessions",
    )
)

SESSION_DIR.mkdir(parents=True, exist_ok=True)

app.config.update(
    SECRET_KEY=SECRET_KEY,

    SESSION_TYPE="filesystem",
    SESSION_FILE_DIR=str(SESSION_DIR),
    SESSION_PERMANENT=False,
    SESSION_USE_SIGNER=True,

    SESSION_COOKIE_NAME="magic_session",
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=COOKIE_SECURE,

    SESSION_REFRESH_EACH_REQUEST=False,
)

Session(app)


def generate_code_verifier() -> str:
    return secrets.token_urlsafe(64)


def generate_code_challenge(verifier: str) -> str:
    digest = hashlib.sha256(
        verifier.encode("ascii")
    ).digest()

    return base64.urlsafe_b64encode(
        digest
    ).rstrip(b"=").decode("ascii")


@app.get("/")
def index():
    return redirect(url_for("magic"))


@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "kabanov-flask-backend",
    }), 200


@app.get("/magic")
def magic():
    return render_template(
        "magic.html",
        user=session.get("user"),
        portfolio_url=PORTFOLIO_URL,
    )


@app.get("/auth/yandex")
def yandex_login():
    if not CLIENT_ID:
        flash(
            "Яндекс OAuth ещё не настроен. "
            "Добавь YANDEX_CLIENT_ID в файл .env.",
            "danger",
        )

        return redirect(url_for("magic"))

    state = secrets.token_urlsafe(32)

    verifier = generate_code_verifier()
    challenge = generate_code_challenge(verifier)

    session["oauth_state"] = state
    session["oauth_code_verifier"] = verifier

    params = {
        "response_type": "code",
        "client_id": CLIENT_ID,
        "redirect_uri": REDIRECT_URI,
        "scope": "login:info",
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    }

    authorization_url = (
        AUTHORIZE_URL + "?" + urlencode(params)
    )

    return redirect(authorization_url)


@app.get("/auth/yandex/callback")
def yandex_callback():
    returned_state = request.args.get("state", "")
    code = request.args.get("code")
    oauth_error = request.args.get("error")

    expected_state = session.pop("oauth_state", None)

    verifier = session.pop(
        "oauth_code_verifier",
        None,
    )

    if (
        not expected_state
        or not returned_state
        or not secrets.compare_digest(
            expected_state,
            returned_state,
        )
    ):
        flash(
            "Ошибка проверки безопасности авторизации. "
            "Попробуй войти ещё раз.",
            "danger",
        )

        return redirect(url_for("magic"))

    if oauth_error:
        flash(
            "Авторизация была отменена или отклонена Яндексом.",
            "warning",
        )

        return redirect(url_for("magic"))

    if not code or not verifier:
        flash(
            "Яндекс не вернул необходимые данные авторизации.",
            "danger",
        )

        return redirect(url_for("magic"))

    token_payload = {
        "grant_type": "authorization_code",
        "code": code,
        "client_id": CLIENT_ID,
        "code_verifier": verifier,
    }

    if CLIENT_SECRET:
        token_payload["client_secret"] = CLIENT_SECRET

    try:
        token_response = requests.post(
            TOKEN_URL,
            data=token_payload,
            headers={
                "Accept": "application/json",
            },
            timeout=10,
        )

        token_response.raise_for_status()

        token_data = token_response.json()

        access_token = token_data.get("access_token")

        if not access_token:
            raise ValueError(
                "Yandex response does not contain access_token."
            )

        user_response = requests.get(
            USER_INFO_URL,
            params={
                "format": "json",
            },
            headers={
                "Authorization": f"OAuth {access_token}",
            },
            timeout=10,
        )

        user_response.raise_for_status()

        profile = user_response.json()

        if not isinstance(profile, dict) or not profile.get("id"):
            raise ValueError(
                "Invalid Yandex user profile."
            )

        user = {
            "id": str(profile.get("id", "")),
            "login": profile.get("login", ""),

            "display_name": (
                profile.get("display_name")
                or profile.get("real_name")
                or profile.get("login")
                or "Пользователь Яндекса"
            ),

            "real_name": profile.get("real_name", ""),
            "first_name": profile.get("first_name", ""),
            "last_name": profile.get("last_name", ""),
        }

        session.clear()

        session["user"] = user

        flash(
            "Авторизация через Яндекс успешно пройдена!",
            "success",
        )

        return redirect(url_for("magic"))

    except requests.RequestException:
        current_app.logger.exception(
            "Yandex OAuth network error."
        )

        flash(
            "Не удалось связаться с Яндексом. "
            "Попробуй позже.",
            "danger",
        )

        return redirect(url_for("magic"))

    except (ValueError, KeyError):
        current_app.logger.exception(
            "Invalid Yandex OAuth response."
        )

        flash(
            "Не удалось получить данные аккаунта Яндекса.",
            "danger",
        )

        return redirect(url_for("magic"))


@app.post("/logout")
def logout():
    session.clear()

    flash(
        "Ты успешно вышел из аккаунта.",
        "info",
    )

    return redirect(url_for("magic"))


if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=PORT,
        debug=FLASK_DEBUG,
    )
