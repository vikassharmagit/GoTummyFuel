param(
  [string]$Region = "us-east-1",
  [string]$RepositoryName = "gotummyfuel",
  [string]$StackName = "gotummyfuel-apprunner",
  [string]$ImageTag = "latest",
  [Parameter(Mandatory = $true)]
  [string]$JwtSecret
)

$ErrorActionPreference = "Stop"

$accountId = aws sts get-caller-identity --query Account --output text
$repositoryUri = "${accountId}.dkr.ecr.${Region}.amazonaws.com/${RepositoryName}"
$imageUri = "${repositoryUri}:${ImageTag}"

aws ecr describe-repositories --repository-names $RepositoryName --region $Region *> $null
if ($LASTEXITCODE -ne 0) {
  aws ecr create-repository --repository-name $RepositoryName --region $Region | Out-Null
}

aws ecr get-login-password --region $Region | docker login --username AWS --password-stdin $repositoryUri
docker build -t $imageUri .
docker push $imageUri

aws cloudformation deploy `
  --template-file deploy/apprunner.yaml `
  --stack-name $StackName `
  --capabilities CAPABILITY_IAM `
  --region $Region `
  --parameter-overrides `
    ServiceName=$RepositoryName `
    ImageIdentifier=$imageUri `
    JwtSecret=$JwtSecret

aws cloudformation describe-stacks `
  --stack-name $StackName `
  --region $Region `
  --query "Stacks[0].Outputs[?OutputKey=='ServiceUrl'].OutputValue" `
  --output text
