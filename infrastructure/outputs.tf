# Data source for availability zones
data "aws_availability_zones" "available" {
  state = "available"
}

output "db_host" {
  description = "Database host endpoint"
  value       = aws_rds_cluster.main.endpoint
}

output "redis_host" {
  description = "Redis host address"
  value       = aws_elasticache_cluster.main.cache_nodes[0].address
}

output "api_url" {
  description = "API Gateway URL"
  value       = "${aws_apigateway_rest_api.main.execution_arn}/prod"
}

output "frontend_url" {
  description = "CloudFront distribution domain name"
  value       = aws_cloudfront_distribution.frontend.domain_name
}