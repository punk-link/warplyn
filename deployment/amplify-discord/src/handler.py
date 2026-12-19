import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen

import boto3


amplify = boto3.client("amplify")
secrets = boto3.client("secretsmanager")


def get_webhook_url(secret_string):
    try:
        secret = json.loads(secret_string)
    except json.JSONDecodeError:
        secret = secret_string

    if isinstance(secret, dict):
        secret = secret.get("DISCORD_WEBHOOK_URL")
    if not isinstance(secret, str):
        raise ValueError("Webhook secret must contain a Discord webhook URL.")

    url = urlsplit(secret)
    if url.scheme != "https" or url.hostname not in {"discord.com", "discordapp.com"} or not url.path.startswith("/api/webhooks/"):
        raise ValueError("Webhook secret must contain a Discord webhook URL.")
    return secret


def handler(event, _context):
    detail = event["detail"]
    app_id = detail["appId"]
    branch = detail["branchName"]
    job_id = detail["jobId"]
    status = detail["jobStatus"]
    job = amplify.get_job(appId=app_id, branchName=branch, jobId=job_id)["job"]["summary"]
    commit_id = job.get("commitId") or "Unavailable"
    commit_subject = (job.get("commitMessage") or "No commit message provided.").splitlines()[0][:500]
    region = event["region"]
    status_label = "succeeded" if status == "SUCCEED" else "failed"
    build_url = (
        f"https://{region}.console.aws.amazon.com/amplify/home?region={region}"
        f"#/{app_id}/{quote(branch, safe='')}/{job_id}"
    )
    commit_url = f"https://github.com/punk-link/warplyn/compare/{quote(commit_id, safe='')}%5E...{quote(commit_id, safe='')}"
    webhook_secret = secrets.get_secret_value(SecretId=os.environ["WEBHOOK_SECRET_ARN"])["SecretString"]
    webhook_url = get_webhook_url(webhook_secret)
    payload = {
        "username": os.environ["WEBHOOK_USERNAME"],
        "avatar_url": os.environ["WEBHOOK_AVATAR_URL"],
        "allowed_mentions": {"parse": []},
        "embeds": [{
            "title": f"Warplyn landing deployment {status_label}",
            "url": build_url,
            "description": commit_subject,
            "fields": [
                {"name": "Website", "value": "[Open warplyn.com](https://warplyn.com/)"},
                {"name": "Changes", "value": f"[View changes]({commit_url})", "inline": True},
                {"name": "Build", "value": f"[Open build {job_id}]({build_url})"},
            ],
        }],
    }
    request = Request(
        webhook_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"content-type": "application/json", "User-Agent": "DiscordBot (https://github.com/punk-link/warplyn, 1.0)"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=10) as response:
            if response.status >= 300:
                raise RuntimeError(f"Discord notification failed with HTTP {response.status}.")
    except HTTPError as error:
        raise RuntimeError(f"Discord notification failed with HTTP {error.code}.") from None
    except URLError:
        raise RuntimeError("Discord notification could not reach the webhook.") from None

    return {"status": status, "commitId": commit_id, "buildUrl": build_url}
