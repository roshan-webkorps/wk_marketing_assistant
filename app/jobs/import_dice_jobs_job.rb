class ImportDiceJobsJob < ApplicationJob
  queue_as :default

  def perform
    jobs = JobProviders::DiceProvider.new.fetch_jobs
    result = JobImporter.call(jobs)
    Rails.logger.info("ImportDiceJobsJob: created=#{result[:created]}, updated=#{result[:updated]}, skipped=#{result[:skipped]}")
  end
end
