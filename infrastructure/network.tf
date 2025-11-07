# VPC Configuration
resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true
  
  tags = {
    Name        = "tradewiz-vpc-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

# Public Subnets
resource "aws_subnet" "public" {
  count             = length(var.public_subnet_cidrs)
  vpc_id            = aws_vpc.main.id
  cidr_block        = var.public_subnet_cidrs[count.index]
  availability_zone = data.aws_availability_zones.available.names[count.index]
  
  map_public_ip_on_launch = true
  
  tags = {
    Name        = "tradewiz-public-subnet-${count.index + 1}-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

# Private Subnets
resource "aws_subnet" "private" {
  count             = length(var.private_subnet_cidrs)
  vpc_id            = aws_vpc.main.id
  cidr_block        = var.private_subnet_cidrs[count.index]
  availability_zone = data.aws_availability_zones.available.names[count.index]
  
  tags = {
    Name        = "tradewiz-private-subnet-${count.index + 1}-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

# Internet Gateway
resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
  
  tags = {
    Name        = "tradewiz-igw-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

# Route Tables
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }
  
  tags = {
    Name        = "tradewiz-public-rt-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

resource "aws_route_table_association" "public" {
  count          = length(var.public_subnet_cidrs)
  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}

# Database Subnet Group
resource "aws_db_subnet_group" "main" {
  name       = "tradewiz-db-subnet-group-${var.environment}"
  subnet_ids = aws_subnet.private[*].id
  
  tags = {
    Name        = "tradewiz-db-subnet-group-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}

# ElastiCache Subnet Group
resource "aws_elasticache_subnet_group" "main" {
  name       = "tradewiz-cache-subnet-group-${var.environment}"
  subnet_ids = aws_subnet.private[*].id
  
  tags = {
    Name        = "tradewiz-cache-subnet-group-${var.environment}"
    Environment = var.environment
    Project     = "tradewiz"
  }
}