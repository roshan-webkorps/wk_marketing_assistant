# == Schema Information
#
# Table name: profiles
#
#  id               :bigint           not null, primary key
#  certifications   :string           default([]), is an Array
#  education        :string           default("")
#  email            :string           default("")
#  experience_years :integer          default(0)
#  github_url       :string           default("")
#  linkedin_url     :string           default("")
#  location         :string           default("")
#  name             :string           default(""), not null
#  parse_status     :string           default("pending"), not null
#  phone            :string           default("")
#  primary_skill    :string           default("")
#  projects         :jsonb
#  skills           :string           default([]), is an Array
#  status           :string           default("active"), not null
#  work_history     :text             default("")
#  created_at       :datetime         not null
#  updated_at       :datetime         not null
#  user_id          :bigint           not null
#
# Indexes
#
#  index_profiles_on_parse_status       (parse_status)
#  index_profiles_on_status             (status)
#  index_profiles_on_user_id            (user_id)
#  index_profiles_on_user_id_and_email  (user_id, lower((email)::text)) UNIQUE WHERE ((email IS NOT NULL) AND ((email)::text <> ''::text))
#
# Foreign Keys
#
#  fk_rails_...  (user_id => users.id)
#
class Profile < ApplicationRecord
  belongs_to :user
  has_one_attached :resume
  has_many :job_applications, dependent: :destroy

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
      only: %i[id name email phone linkedin_url github_url primary_skill skills experience_years
               location certifications education work_history projects status parse_status
               user_id created_at updated_at],
      methods: :resume_url
    ))
  end

  def resume_url
    return nil unless resume.attached?
    Rails.application.routes.url_helpers.rails_blob_url(resume, only_path: true)
  end
end
