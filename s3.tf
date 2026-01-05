locals {
  common_tags = {
    ManagedBy  = "Terraform"
    Project    = "s3-katlehormakhoba"
    CostCenter = "1234"
  }

  upload_dir = "./katleho-portfolio-site"
  files      = fileset(local.upload_dir, "**")

  mime_types = {
    html  = "text/html"
    css   = "text/css"
    js    = "application/javascript"
    json  = "application/json"
    png   = "image/png"
    jpg   = "image/jpeg"
    jpeg  = "image/jpeg"
    gif   = "image/gif"
    svg   = "image/svg+xml"
    ico   = "image/x-icon"
    webp  = "image/webp"
    pdf   = "application/pdf"
    txt   = "text/plain"
    woff  = "font/woff"
    woff2 = "font/woff2"
    ttf   = "font/ttf"
    eot   = "application/vnd.ms-fontobject"
    map   = "application/json"
  }
}


resource "random_id" "bucket_suffic" {
  byte_length = 4

}
resource "aws_s3_bucket" "s3-katlehormakhoba-bucket" {
  bucket = "s3-katlehormakhoba-bucket"

  tags = merge({ Name = "s3-katlehormakhoba-bucket" }, local.common_tags)

}

resource "aws_s3_bucket_public_access_block" "s3-katlehormakhoba-bucket" {
  bucket                  = aws_s3_bucket.s3-katlehormakhoba-bucket.id
  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_policy" "s3-katlehormakhoba-bucket-public-read" {
  bucket = aws_s3_bucket.s3-katlehormakhoba-bucket.id

  depends_on = [
    aws_s3_bucket_public_access_block.s3-katlehormakhoba-bucket,
    aws_s3_bucket_website_configuration.s3-katlehormakhoba-bucket
  ]

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "PublicReadGetObject"
        Effect    = "Allow"
        Principal = "*"
        Action    = "s3:GetObject"
        Resource  = "${aws_s3_bucket.s3-katlehormakhoba-bucket.arn}/*"
      }
    ]
  })
}



resource "aws_s3_bucket_website_configuration" "s3-katlehormakhoba-bucket" {
    bucket = aws_s3_bucket.s3-katlehormakhoba-bucket.id

    index_document {
      suffix = "index.html"
    }
  
  # error_document {
  #   key = "index.html"
  # }
}

# resource "aws_s3_object" "html-index" {
#     for_each = local.files
#     key = "index.html"
#     bucket = aws_s3_bucket.s3-katlehormakhoba-bucket.id
#     source = "${local.upload_dir}/${each.value}"
#   etag = filemd5("${local.upload_dir}/${each.value}")
# }

resource "aws_s3_object" "html-index" {
for_each = local.files

  bucket = aws_s3_bucket.s3-katlehormakhoba-bucket.id
  key    = each.value
  source = "${local.upload_dir}/${each.value}"
  etag   = filemd5("${local.upload_dir}/${each.value}")

  # Get extension safely
  content_type = lookup(
    local.mime_types,
    lower(element(split(".", each.value), length(split(".", each.value)) - 1)),
    "application/octet-stream"
  )
}
