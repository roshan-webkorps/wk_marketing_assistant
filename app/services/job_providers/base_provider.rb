module JobProviders
  class BaseProvider
    def fetch_jobs
      raise NotImplementedError, "#{self.class} must implement #fetch_jobs"
    end

    protected

    # Shared config accessors — all providers read from job_boards.yml via these
    def keywords         = JobBoards::Config.keywords
    def remote_only?     = JobBoards::Config.remote_only?
    def days_lookback    = JobBoards::Config.days_lookback
    def max_pages        = JobBoards::Config.max_pages
    def results_per_page = JobBoards::Config.results_per_page

    private

    def normalize(raw)
      raise NotImplementedError, "#{self.class} must implement #normalize"
    end

    def map_employment_type(type)
      case type.to_s.downcase.gsub(/[^a-z0-9]/, "_")
      when /full.?time|permanent/ then "full_time"
      when /part.?time/           then "part_time"
      when /c2h|contract.to.hire/ then "contract_to_hire"
      when /contract|c2c|w2|freelance/ then "contract"
      else "full_time"
      end
    end

    def map_remote_type(value)
      str = value.to_s.downcase
      if str.include?("remote")   then "remote"
      elsif str.include?("hybrid") then "hybrid"
      else "onsite"
      end
    end

    def parse_date(value)
      return nil if value.blank?
      Time.parse(value.to_s)
    rescue ArgumentError, TypeError
      nil
    end
  end
end
