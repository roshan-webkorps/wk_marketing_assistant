module JobBoards
  module Config
    KEYWORDS = [
      "Java", "Python", "JavaScript", "TypeScript", "React", "Angular", "Vue.js",
      ".NET", "AWS", "Azure", "GCP", "DevOps", "Cloud", "Kubernetes", "Docker",
      "Node.js", "GoLang", "Cybersecurity", "Data Science", "Machine Learning"
    ].freeze

    REMOTE_ONLY       = true
    DAYS_LOOKBACK     = 14
    MAX_PAGES         = 3
    RESULTS_PER_PAGE  = 50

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
  end
end
