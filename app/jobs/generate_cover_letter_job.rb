class GenerateCoverLetterJob < ApplicationJob
  queue_as :default

  def perform(application_id)
    application = JobApplication.find(application_id)

    result = CoverLetterGeneration::CoverLetterGenerator.new(application.profile, application.job).call

    application.cover_letter_docx.attach(
      io: result[:docx],
      filename: "cover_letter_#{application.profile.name.parameterize}.docx",
      content_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    application.cover_letter_pdf.attach(
      io: result[:pdf],
      filename: "cover_letter_#{application.profile.name.parameterize}.pdf",
      content_type: "application/pdf"
    )
    application.update_column(:cover_letter_generation_status, "completed")
  rescue => e
    Rails.logger.error("GenerateCoverLetterJob failed for application #{application_id}: #{e.class}: #{e.message}")
    JobApplication.find_by(id: application_id)&.update_column(:cover_letter_generation_status, "failed")
  end
end
