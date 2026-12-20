#!/usr/bin/env bash
# Run in AWS CloudShell from the extracted source folder, or on a configured AWS CLI.
set -euo pipefail
cd "$(dirname "$0")"
export AWS_PAGER=""
REGION="${AWS_REGION:-${AWS_DEFAULT_REGION:-ap-south-1}}"
STACK="${WARMROUTE_STACK:-warmroute}"
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
BUCKET="warmroute-artifacts-${ACCOUNT}-${REGION}"
if [[ ! -f dist/index.html ]]; then
  npm ci --no-audit --no-fund
  npm run build
fi
HASH="$(python3 infra/package.py)"
KEY="lambda/${HASH}.zip"
echo "Deploying WarmRoute to account ${ACCOUNT}, region ${REGION}, stack ${STACK}."
if ! aws s3api head-bucket --bucket "$BUCKET" --region "$REGION" >/dev/null 2>&1; then
  if [[ "$REGION" == "us-east-1" ]]; then
    aws s3api create-bucket --bucket "$BUCKET" --region "$REGION"
  else
    aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" --create-bucket-configuration "LocationConstraint=$REGION"
  fi
fi
aws s3api put-public-access-block --bucket "$BUCKET" --region "$REGION" --public-access-block-configuration 'BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true'
aws s3 cp infra/lambda-package.zip "s3://$BUCKET/$KEY" --region "$REGION" --only-show-errors
aws cloudformation deploy --template-file infra/template.json --stack-name "$STACK" --region "$REGION" --capabilities CAPABILITY_IAM --parameter-overrides "ArtifactBucket=$BUCKET" "ArtifactKey=$KEY" --no-fail-on-empty-changeset
URL="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='WebsiteUrl'].OutputValue | [0]" --output text)"
echo "Checking the AWS endpoint..."
curl --fail --retry 5 --retry-delay 3 --silent --show-error "$URL/api/health"
printf '\nWarmRoute URL: %s\n' "$URL"
python3 infra/smoke.py "$URL" --storage dynamodb
