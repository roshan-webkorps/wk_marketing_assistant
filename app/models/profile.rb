class Profile < ApplicationRecord
  belongs_to :user
  has_one_attached :resume

  STATUSES = %w[active archived].freeze
  PARSE_STATUSES = %w[pending processing completed failed].freeze

  validates :name, presence: true, if: -> { parse_status == "completed" }
  validates :status, inclusion: { in: STATUSES }
  validates :parse_status, inclusion: { in: PARSE_STATUSES }
  validates :email,
    uniqueness: { scope: :user_id, case_sensitive: false, message: "already exists for another profile" },
    allow_blank: true

  scope :active, -> { where(status: "active") }

  def as_json(options = {})
    super(options.merge(
      only: %i[id name email phone primary_skill skills experience_years location certifications
               education work_history status parse_status user_id created_at updated_at],
      methods: :resume_url
    ))
  end

  def resume_url
    return nil unless resume.attached?
    Rails.application.routes.url_helpers.rails_blob_url(resume, only_path: true)
  end
end
