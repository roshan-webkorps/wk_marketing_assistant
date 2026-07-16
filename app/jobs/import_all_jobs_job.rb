class ImportAllJobsJob < ApplicationJob
  queue_as :default

  def perform
    JobBoards::Config.providers.each do |provider_name|
      provider = provider_name.constantize.new
      jobs     = provider.fetch_jobs
      result   = JobImporter.call(jobs)
      Rails.logger.info("[ImportAllJobsJob] #{provider_name.split('::').last}: #{result}")
    rescue => e
      Rails.logger.error("[ImportAllJobsJob] #{provider_name} failed: #{e.message}")
    end
  end
end
