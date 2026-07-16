# Cron schedule managed by the `whenever` gem.
# After deploy, run: bundle exec whenever --update-crontab production
# To clear:          bundle exec whenever --clear-crontab production

set :environment, ENV.fetch("RAILS_ENV", "production")
set :output, Rails.root.join("log/cron.log").to_s

# Pull from all enabled job boards (providers defined in config/job_boards.yml)
every 4.hours do
  rake "jobs:import_all"
end

# Expire stale jobs that haven't been seen in recent syncs
every 1.day, at: "12:00 am" do
  rake "jobs:cleanup"
end
