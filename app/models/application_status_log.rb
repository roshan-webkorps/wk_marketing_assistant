# == Schema Information
#
# Table name: application_status_logs
#
#  id             :bigint           not null, primary key
#  changed_by     :string
#  from_status    :string
#  note           :text
#  to_status      :string           not null
#  created_at     :datetime         not null
#  updated_at     :datetime         not null
#  application_id :bigint           not null
#
# Indexes
#
#  index_application_status_logs_on_application_id  (application_id)
#
# Foreign Keys
#
#  fk_rails_...  (application_id => applications.id)
#
class ApplicationStatusLog < ApplicationRecord
  belongs_to :job_application, foreign_key: "application_id", class_name: "JobApplication"

  def as_json(options = {})
    super(options.merge(only: %i[id from_status to_status note changed_by created_at]))
  end
end
