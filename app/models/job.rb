# == Schema Information
#
# Table name: jobs
#
#  id               :bigint           not null, primary key
#  apply_url        :string
#  company          :string
#  description      :text
#  employment_type  :string
#  expires_at       :datetime
#  full_description :text
#  last_synced_at   :datetime
#  location         :string
#  posted_at        :datetime
#  raw_data         :jsonb
#  remote_type      :string
#  skills           :string           default([]), is an Array
#  source           :string           not null
#  status           :string           default("active"), not null
#  title            :string           not null
#  created_at       :datetime         not null
#  updated_at       :datetime         not null
#  external_id      :string           not null
#
# Indexes
#
#  index_jobs_on_expires_at              (expires_at) WHERE (expires_at IS NOT NULL)
#  index_jobs_on_last_synced_at          (last_synced_at)
#  index_jobs_on_posted_at               (posted_at)
#  index_jobs_on_source_and_external_id  (source,external_id) UNIQUE
#  index_jobs_on_status                  (status)
#  index_jobs_on_status_and_posted_at    (status,posted_at)
#  index_jobs_on_status_and_source       (status,source)
#
class Job < ApplicationRecord
  has_many :job_applications, dependent: :destroy

  SOURCES = %w[dice manual].freeze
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
      only: %i[id source external_id title company location description full_description apply_url
               employment_type remote_type skills posted_at expires_at status last_synced_at
               created_at updated_at]
    )).merge(
      "employment_type_label" => raw_data&.[]("employmentType").presence
    )
  end
end
