import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

import boto3


amplify = boto3.client("amplify")
secrets = boto3.client("secretsmanager")


def handler(event, _context):
    detail = event["detail"]
    app_id = detail["appId"]
    branch = detail["branchName"]
    job_id = detail["jobId"]
    status = detail["jobStatus"]
    job = amplify.get_job(appId=app_id, branchName=branch, jobId=job_id)["job"]["summary"]
    commit_id = job.get("commitId") or "Unavailable"
    region = event["region"]
    build_url = (
        f"https://{region}.console.aws.amazon.com/amplify/home?region={region}"
        f"#/{app_id}/{quote(branch, safe='')}/{job_id}"
    )
    webhook_url = secrets.get_secret_value(SecretId=os.environ["WEBHOOK_SECRET_ARN"])["SecretString"]
    payload = {
        "username": os.environ["WEBHOOK_USERNAME"],
        "avatar_url": os.environ["WEBHOOK_AVATAR_URL"],
        "allowed_mentions": {"parse": []},
        "embeds": [{
            "title": f"Amplify deployment {status.lower()}",
            "url": build_url,
            "fields": [
                {"name": "Branch", "value": branch, "inline": True},
                {"name": "Commit", "value": commit_id, "inline": True},
                {"name": "Build", "value": f"[Open build {job_id}]({build_url})"},
            ],
        }],
    }
    request = Request(
        webhook_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"content-type": "application/json"},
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
