module JobProviders
  # Dice MCP server — Streamable HTTP, SSE responses, no auth required.
  # Real endpoint: https://mcp.dice.com/mcp (not /dice)
  # Tool schema confirmed via tools/list.
  class DiceProvider < BaseProvider
    MCP_ENDPOINT = "https://mcp.dice.com/mcp"

    def fetch_jobs
      jobs = []
      max = JobBoards::Config.dev_max_jobs
      keywords.each do |keyword|
        break if max && jobs.size >= max
        results = search_jobs(keyword)
        Rails.logger.info("DiceProvider '#{keyword}': #{results.size} jobs")
        jobs.concat(results)
      end
      result = jobs.uniq { |j| j[:external_id] }
      max ? result.first(max) : result
    rescue => e
      Rails.logger.error("DiceProvider failed: #{e.message}")
      []
    end

    private

    def search_jobs(keyword)
      response = HTTParty.post(
        MCP_ENDPOINT,
        headers: {
          "Content-Type" => "application/json",
          "Accept"       => "application/json, text/event-stream"
        },
        body: {
          jsonrpc: "2.0",
          method:  "tools/call",
          id:      SecureRandom.uuid,
          params:  { name: "search_jobs", arguments: build_args(keyword) }
        }.to_json,
        timeout: 30
      )

      unless response.success?
        Rails.logger.warn("DiceProvider '#{keyword}': HTTP #{response.code}")
        return []
      end

      extract_jobs(response, keyword)
    rescue => e
      Rails.logger.warn("DiceProvider '#{keyword}' error: #{e.message}")
      []
    end

    def extract_jobs(response, keyword)
      rpc = parse_sse_response(response)

      if rpc["error"]
        Rails.logger.warn("DiceProvider '#{keyword}': RPC error — #{rpc["error"].inspect}")
        return []
      end

      # MCP tool result: content: [{type:"text", text:"<JobSearchResult JSON>"}]
      content   = rpc.dig("result", "content") || []
      text_item = content.find { |c| c.is_a?(Hash) && c["type"] == "text" }

      unless text_item
        Rails.logger.warn("DiceProvider '#{keyword}': no text content — #{content.first&.keys.inspect}")
        return []
      end

      search_result = JSON.parse(text_item["text"] || "{}")
      jobs_data     = Array(search_result["data"])

      meta = search_result["meta"] || {}
      Rails.logger.debug("DiceProvider '#{keyword}': page=#{meta["currentPage"]}/#{meta["pageCount"]}, total=#{meta["totalResults"]}, fetched=#{jobs_data.size}")

      # Keep only purely-remote jobs — workplaceTypes must be exactly ["Remote"]
      # (excludes ["Remote", "Hybrid"] and ["Remote", "On-Site"])
      jobs_data = jobs_data.select { |j| j["workplaceTypes"] == [ "Remote" ] } if remote_only?
      jobs_data.map { |j| normalize(j, keyword) }
    rescue JSON::ParserError => e
      Rails.logger.warn("DiceProvider '#{keyword}': JSON parse error — #{e.message}")
      []
    end

    # Dice MCP responds with SSE (Content-Type: text/event-stream).
    # Each event line looks like: "data: {...json...}"
    def parse_sse_response(response)
      body         = response.body.to_s
      content_type = response.headers["content-type"].to_s

      if content_type.include?("text/event-stream") || body.lstrip.start_with?("data:", "event:")
        json_str = body.lines
                       .select { |l| l.strip.start_with?("data:") }
                       .map    { |l| l.sub(/\Adata:\s*/, "").strip }
                       .reject { |s| s == "[DONE]" || s.empty? }
                       .join
        JSON.parse(json_str)
      else
        JSON.parse(body)
      end
    rescue JSON::ParserError
      Rails.logger.warn("DiceProvider: unparseable response: #{response.body.first(300)}")
      {}
    end

    def build_args(keyword)
      args = {
        keyword:       keyword,
        jobs_per_page: results_per_page,
        page_number:   1,
        posted_date:   "SEVEN"  # closest to DAYS_LOOKBACK=14; options: ONE, THREE, SEVEN
      }
      args[:workplace_types] = [ "Remote" ] if remote_only?
      args
    end

    def normalize(job, search_keyword = nil)
      location = job.dig("jobLocation", "displayName").presence || "Remote"

      {
        source:          "dice",
        external_id:     (job["id"] || job["jobId"] || job["guid"] || SecureRandom.uuid).to_s,
        title:           job["title"].to_s,
        company:         job["companyName"].to_s,
        location:        location,
        description:     job["summary"].to_s,
        apply_url:       job["detailsPageUrl"].to_s,
        employment_type: map_employment_type(job["employmentType"]),
        remote_type:     "remote",
        posted_at:       parse_date(job["postedDate"]),
        skills:          extract_skills(job["title"], search_keyword),
        raw_data:        job
      }
    end

    def extract_skills(title, search_keyword)
      matched = JobBoards::Config::KEYWORDS.select { |kw| title.to_s.downcase.include?(kw.downcase) }
      ([ search_keyword ] + matched).compact.uniq
    end
  end
end
