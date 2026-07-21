module JobBoards
  module Config
    KEYWORDS = JSON.parse(
      File.read(Rails.root.join("app/javascript/data/skills.json"))
    ).freeze

    REMOTE_ONLY       = true
    DAYS_LOOKBACK     = 14
    MAX_PAGES         = 3
    RESULTS_PER_PAGE  = 50
    DEV_MAX_JOBS      = 10  # hard cap per import run in development; nil in production

    # To add a provider: create app/services/job_providers/your_provider.rb and add the class name here.
    PROVIDERS = [
      "JobProviders::DiceProvider"
    ].freeze

    def self.keywords         = KEYWORDS
    def self.remote_only?     = REMOTE_ONLY
    def self.days_lookback    = DAYS_LOOKBACK
    def self.max_pages        = MAX_PAGES
    def self.results_per_page = RESULTS_PER_PAGE
    def self.providers        = PROVIDERS
    def self.dev_max_jobs     = nil
    # def self.dev_max_jobs     = Rails.env.development? ? DEV_MAX_JOBS : nil
  end
end
