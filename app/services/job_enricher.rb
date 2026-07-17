require "net/http"
require "cgi"

class JobEnricher
  class EnrichmentError < StandardError; end

  MAX_RETRIES = 3
  BACKOFF = [ 1, 2 ].freeze

  def initialize(job)
    @job = job
  end

  def call
    return @job.full_description if @job.full_description.present?

    description = fetch_with_retry
    @job.update_column(:full_description, description)
    description
  end

  private

  def fetch_with_retry
    attempts = 0
    begin
      attempts += 1
      fetch_description
    rescue EnrichmentError
      raise
    rescue => e
      sleep(BACKOFF[attempts - 1] || 2) if attempts < MAX_RETRIES
      retry if attempts < MAX_RETRIES
      raise EnrichmentError, "Failed after #{MAX_RETRIES} attempts: #{e.message}"
    end
  end

  def fetch_description
    uri = URI.parse(@job.apply_url)
    response = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https", open_timeout: 10, read_timeout: 20) do |http|
      req = Net::HTTP::Get.new(uri)
      req["User-Agent"] = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
      req["Accept"] = "text/html,application/xhtml+xml"
      http.request(req)
    end

    raise EnrichmentError, "HTTP #{response.code} from #{uri.host}" unless response.is_a?(Net::HTTPSuccess)

    extract_description(response.body)
  end

  def extract_description(html)
    html.scan(/<script[^>]+type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/im).each do |match|
      data = JSON.parse(match.first) rescue next

      postings = case data["@type"]
      when "JobPosting" then [ data ]
      else Array(data["@graph"]).select { |g| g["@type"] == "JobPosting" }
      end

      next if postings.empty?

      desc_html = postings.first["description"].to_s
      next if desc_html.blank?

      return CGI.unescapeHTML(desc_html.gsub(/<[^>]+>/, " ").gsub(/\s+/, " ").strip)
    end

    raise EnrichmentError, "No JobPosting JSON-LD found in #{@job.apply_url}"
  end
end
