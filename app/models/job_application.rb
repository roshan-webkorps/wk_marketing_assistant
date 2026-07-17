# == Schema Information
#
# Table name: applications
#
#  id                             :bigint           not null, primary key
#  applied_at                     :datetime
#  cover_letter_generation_status :string
#  notes                          :text
#  notes_updated_by               :string
#  resume_generation_status       :string
#  status                         :string           default("saved"), not null
#  created_at                     :datetime         not null
#  updated_at                     :datetime         not null
#  job_id                         :bigint           not null
#  profile_id                     :bigint           not null
#
# Indexes
#
#  index_applications_on_created_at             (created_at)
#  index_applications_on_job_id                 (job_id)
#  index_applications_on_profile_id             (profile_id)
#  index_applications_on_profile_id_and_job_id  (profile_id,job_id) UNIQUE
#  index_applications_on_status                 (status)
#
# Foreign Keys
#
#  fk_rails_...  (job_id => jobs.id)
#  fk_rails_...  (profile_id => profiles.id)
#
class JobApplication < ApplicationRecord
  self.table_name = "applications"

  belongs_to :profile
  belongs_to :job

  has_one_attached :resume_docx
  has_one_attached :resume_pdf
  has_one_attached :cover_letter_docx
  has_one_attached :cover_letter_pdf

  has_many :status_logs,
           class_name: "ApplicationStatusLog",
           foreign_key: "application_id",
           dependent: :destroy

  STATUSES = %w[saved resume_generated applied interview offer rejected closed].freeze
  GENERATION_STATUSES = %w[processing completed failed].freeze

  VALID_TRANSITIONS = {
    "saved"            => %w[resume_generated],
    "resume_generated" => %w[applied],
    "applied"          => %w[interview rejected],
    "interview"        => %w[offer rejected],
    "offer"            => %w[closed],
    "rejected"         => %w[closed],
    "closed"           => []
  }.freeze

  validates :status, inclusion: { in: STATUSES }
  validates :profile_id, uniqueness: { scope: :job_id, message: "already has an application for this job" }

  def transition_to!(new_status, changed_by:, note: nil)
    allowed = VALID_TRANSITIONS[status] || []
    raise ArgumentError, "Cannot transition from '#{status}' to '#{new_status}'" unless new_status.in?(allowed)

    attrs = { status: new_status }
    attrs[:applied_at] = Time.current if new_status == "applied"

    transaction do
      status_logs.create!(from_status: status, to_status: new_status, note: note, changed_by: changed_by)
      update!(attrs)
    end
  end

  def as_json(options = {})
    base = super(options.merge(
      only: %i[id status resume_generation_status cover_letter_generation_status
               notes notes_updated_by applied_at created_at updated_at]
    ))
    base.merge(
      "profile"     => profile.as_json(only: %i[id name primary_skill]),
      "job"         => job.as_json(only: %i[id title company location employment_type remote_type apply_url source]),
      "documents"   => document_urls,
      "status_logs" => status_logs.order(:created_at).map(&:as_json)
    )
  end

  private

  def document_urls
    {
      "resume_docx"       => resume_docx.attached?       ? "/applications/#{id}/download/resume_docx" : nil,
      "resume_pdf"        => resume_pdf.attached?         ? "/applications/#{id}/download/resume_pdf" : nil,
      "cover_letter_docx" => cover_letter_docx.attached? ? "/applications/#{id}/download/cover_letter_docx" : nil,
      "cover_letter_pdf"  => cover_letter_pdf.attached?  ? "/applications/#{id}/download/cover_letter_pdf" : nil
    }
  end
end
