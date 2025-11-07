# Security Group for RDS
resource "aws_security_group" "rds" {
  name        = "tradewiz-rds-${var.environment}"
  description = "Security group for RDS cluster"
  vpc_id      = aws_vpc.main.id
  
  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.lambda.id]
  }
  
  tags = {
    Name        = "tradewiz-rds-sg-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

# Security Group for Redis
resource "aws_security_group" "redis" {
  name        = "tradewiz-redis-${var.environment}"
  description = "Security group for Redis cluster"
  vpc_id      = aws_vpc.main.id
  
  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.lambda.id]
  }
  
  tags = {
    Name        = "tradewiz-redis-sg-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

# Security Group for Lambda
resource "aws_security_group" "lambda" {
  name        = "tradewiz-lambda-${var.environment}"
  description = "Security group for Lambda functions"
  vpc_id      = aws_vpc.main.id
  
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  tags = {
    Name        = "tradewiz-lambda-sg-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}