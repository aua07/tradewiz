# S3 bucket for frontend
resource "aws_s3_bucket" "frontend" {
  bucket = "tradewiz-frontend-${var.environment}"
  
  tags = {
    Environment = var.environment
    Project     = "tradewiz"
  }
}

resource "aws_s3_bucket_public_access_block" "frontend" {
  bucket = aws_s3_bucket.frontend.id
  
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# CloudFront OAI
resource "aws_cloudfront_origin_access_identity" "frontend" {
  comment = "OAI for TradeWiz frontend S3 bucket"
}

# S3 bucket policy
data "aws_iam_policy_document" "frontend_s3_policy" {
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.frontend.arn}/*"]
    
    principals {
      type        = "AWS"
      identifiers = [aws_cloudfront_origin_access_identity.frontend.iam_arn]
    }
  }
}

resource "aws_s3_bucket_policy" "frontend" {
  bucket = aws_s3_bucket.frontend.id
  policy = data.aws_iam_policy_document.frontend_s3_policy.json
}

# SSM Parameters
resource "aws_ssm_parameter" "db_host" {
  name  = "/tradewiz/${var.environment}/DB_HOST"
  type  = "String"
  value = aws_rds_cluster.main.endpoint
  
  tags = {
    Environment = var.environment
    Project     = "tradewiz"
  }
}

resource "aws_ssm_parameter" "redis_host" {
  name  = "/tradewiz/${var.environment}/REDIS_HOST"
  type  = "String"
  value = aws_elasticache_cluster.main.cache_nodes[0].address
  
  tags = {
    Environment = var.environment
    Project     = "tradewiz"
  }
}

resource "aws_ssm_parameter" "db_password" {
  name  = "/tradewiz/${var.environment}/DB_PASSWORD"
  type  = "SecureString"
  value = var.db_password
  
  tags = {
    Environment = var.environment
    Project     = "tradewiz"
  }
}