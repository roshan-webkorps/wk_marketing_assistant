source "https://rubygems.org"

gem "rails", "~> 8.1.3"
gem "propshaft"
gem "pg", "~> 1.1"
gem "puma", ">= 5.0"
gem "jsbundling-rails"
gem "bcrypt", "~> 3.1.7"
gem "bootsnap", require: false
gem "kamal", require: false
gem "thruster", require: false
gem "image_processing", "~> 1.2"
gem "aws-sdk-bedrockruntime"
gem "aws-sdk-s3"
gem "httparty"
gem "dotenv-rails"
gem "pdf-reader"
gem "whenever", require: false
gem "caracal"
gem "prawn"
gem "prawn-table"
gem "annotaterb"

gem "tzinfo-data", platforms: %i[ windows jruby ]

group :development, :test do
  gem "debug", platforms: %i[ mri windows ], require: "debug/prelude"
  gem "bundler-audit", require: false
  gem "brakeman", require: false
  gem "rubocop-rails-omakase", require: false
end

group :development do
  gem "web-console"
  gem "rubocop"
  gem "rubocop-rails"
  gem "rubocop-rails-omakase"
end

group :test do
  gem "capybara"
  gem "selenium-webdriver"
end
