class GenerateResumeJob < ApplicationJob
  queue_as :default

  def perform(application_id)
    application = JobApplication.find(application_id)

    result = ResumeGeneration::ResumeGenerator.new(application.profile, application.job).call

    application.resume_docx.attach(
      io: result[:docx],
      filename: "resume_#{application.profile.name.parameterize}.docx",
      content_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    application.resume_pdf.attach(
      io: result[:pdf],
      filename: "resume_#{application.profile.name.parameterize}.pdf",
      content_type: "application/pdf"
    )
    application.update_column(:resume_generation_status, "completed")
    advance_status_if_ready(application)
  rescue => e
    Rails.logger.error("GenerateResumeJob failed for application #{application_id}: #{e.class}: #{e.message}")
    JobApplication.find_by(id: application_id)&.update_column(:resume_generation_status, "failed")
  end

  private

  def advance_status_if_ready(application)
    application.reload
    return unless application.status == "saved"
    return unless application.resume_generation_status == "completed"

    application.transition_to!("resume_generated", changed_by: "System")
  end
end
