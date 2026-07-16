class Job < ApplicationRecord
  SOURCES = %w[dice adzuna jsearch].freeze
  STATUSES = %w[active expired].freeze
  EMPLOYMENT_TYPES = %w[contract full_time part_time contract_to_hire].freeze
  REMOTE_TYPES = %w[remote hybrid onsite].freeze

  validates :source, inclusion: { in: SOURCES }
  validates :title, presence: true
  validates :status, inclusion: { in: STATUSES }
  validates :external_id, presence: true, uniqueness: { scope: :source }

  scope :active, -> { where(status: "active") }
  scope :search, ->(q) {
    where(
      "title ILIKE ? OR company ILIKE ? OR location ILIKE ? OR description ILIKE ?",
      "%#{q}%", "%#{q}%", "%#{q}%", "%#{q}%"
    )
  }

  def as_json(options = {})
    super(options.merge(
      only: %i[id source external_id title company location description apply_url
               employment_type remote_type skills posted_at expires_at status last_synced_at
               created_at updated_at]
    )).merge(
      "employment_type_label" => raw_data&.[]("employmentType").presence
    )
  end
end
