# Amplify Discord notifications

This stack sends Amplify deployment success and failure events to Discord. Notifications link to warplyn.com, show the changes introduced by the deployment relative to the merge commit's first parent, and link to the build in the Amplify console. EventBridge delivery is best effort.

## 1. Find the Amplify app ID and region

Open the app in the [AWS Amplify console](https://console.aws.amazon.com/amplify/home). Copy its **App ID** from **App settings → General settings**, and note the AWS region shown in the console’s region selector. Use that same account and region for the remaining AWS steps.

## 2. Save the Discord webhook URL in AWS

In the [AWS Secrets Manager console](https://console.aws.amazon.com/secretsmanager/):

1. Choose **Store a new secret**.
2. Choose **Other type of secret**, then open the **Plaintext** tab.
3. Paste only the Discord webhook URL and choose **Next**.
4. Name the secret `warplyn/discord/webhook`, choose **Next**, then **Store**.
5. Open the new secret and copy its **Secret ARN**. You will pass the ARN to the deploy command; the URL itself stays in Secrets Manager.

If you save the secret as a JSON key/value instead, name the key `DISCORD_WEBHOOK_URL`.

## 3. Install and sign in to AWS tools

Install [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and the [AWS SAM CLI for Windows](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html). Open PowerShell at the Warplyn repository root.

If you use AWS IAM Identity Center and do not already have a CLI profile, configure and sign in to one:

```powershell
aws configure sso
aws sso login --profile warplyn
```

When prompted, name the profile `warplyn`. If your AWS CLI profile is already configured, use its name in place of `warplyn` below. Confirm it selects the same AWS account as the Amplify app:

```powershell
aws sts get-caller-identity --profile warplyn
```

The identity needs permission to create CloudFormation, Lambda, EventBridge, and IAM resources and to create/use the SAM deployment bucket in S3. The Lambda role created by the stack can read only the specified secret and Amplify jobs for the selected app.

## 4. Deploy the notification stack

Fill in the three values below from steps 1–2. Run the command from the repository root; use the Amplify app’s region.

```powershell
$AmplifyAppId = "<YOUR_AMPLIFY_APP_ID>"
$DiscordWebhookSecretArn = "<YOUR_SECRET_ARN>"
$AwsRegion = "<YOUR_AMPLIFY_REGION>"

sam deploy `
  --template-file deployment/amplify-discord/template.yaml `
  --stack-name warplyn-amplify-discord `
  --region $AwsRegion `
  --profile warplyn `
  --resolve-s3 `
  --capabilities CAPABILITY_IAM `
  --parameter-overrides `
    "ParameterKey=AmplifyAppId,ParameterValue=$AmplifyAppId" `
    "ParameterKey=DiscordWebhookSecretArn,ParameterValue=$DiscordWebhookSecretArn"
```

Review the change set and confirm deployment if prompted. In **CloudFormation → Stacks**, wait for `warplyn-amplify-discord` to reach `CREATE_COMPLETE`. The stack listens for `SUCCEED` and `FAILED` events from every branch in that Amplify app.

## 5. Gate landing deployments on site changes

The GitHub Actions `Site` workflow checks changes under `site/` and the shared site build inputs. On a push to `main`, it builds the site and then calls an Amplify incoming webhook. To avoid Amplify also building every repository push:

1. In **Amplify → App settings → Branch settings**, disable automatic builds for the `main` branch.
2. In **Amplify → Hosting → Build settings**, create an incoming webhook for the `main` branch and copy its URL.
3. In the GitHub repository, add an Actions secret named `AMPLIFY_DEPLOY_WEBHOOK_URL` with that URL. This is separate from the Discord `DISCORD_WEBHOOK_URL` secret.
4. Push a change under one of the workflow's configured paths. The Site workflow should pass its build, start an Amplify deployment, and the deployment status should appear in Discord.

Changes outside those paths will not start the Site workflow or an Amplify deployment. Use **Run workflow** to run the site build manually; that manual run does not call Amplify.

The webhook display name and avatar default to `Warplyn Deployments` and `https://github.com/punk-link.png`. To change them, pass `WebhookUsername` and `WebhookAvatarUrl` as additional `ParameterKey=...,ParameterValue=...` entries to `--parameter-overrides`.
