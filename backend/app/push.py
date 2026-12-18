from exponent_server_sdk import PushClient, PushMessage, PushServerError
from requests.exceptions import ConnectionError, HTTPError

def send_push_message(token: str, message: str, extra: dict = None):
    try:
        response = PushClient().publish(
            PushMessage(to=token, body=message, data=extra)
        )
    except PushServerError as exc:
        print(f"Push Server error: {exc}")
    except (ConnectionError, HTTPError) as exc:
        print(f"Push Network error: {exc}")
    except Exception as e:
        print(f"Failed to send push: {e}")
