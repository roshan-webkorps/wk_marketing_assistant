namespace :jobs do
  desc "Import jobs from all enabled providers (reads config/job_boards.yml)"
  task import_all: :environment do
    ImportAllJobsJob.perform_now
  end

  desc "Import jobs from Dice only"
  task import_dice: :environment do
    ImportDiceJobsJob.perform_now
  end

  desc "Mark stale or expired jobs as expired"
  task cleanup: :environment do
    CleanupExpiredJobsJob.perform_now
  end
end
