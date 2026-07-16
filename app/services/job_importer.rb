class JobImporter
  TRACKED_FIELDS = %i[title company location description apply_url employment_type remote_type skills].freeze

  def self.call(jobs)
    new(jobs).call
  end

  def initialize(jobs)
    @jobs = jobs
  end

  def call
    created = updated = skipped = 0

    @jobs.each do |attrs|
      existing = Job.find_by(source: attrs[:source], external_id: attrs[:external_id])

      if existing.nil?
        Job.create!(attrs.merge(last_synced_at: Time.current))
        created += 1
      elsif changed?(existing, attrs)
        existing.update!(attrs.merge(last_synced_at: Time.current))
        updated += 1
      else
        existing.update_column(:last_synced_at, Time.current)
        skipped += 1
      end
    rescue ActiveRecord::RecordInvalid => e
      Rails.logger.warn("JobImporter skipped invalid record: #{e.message}")
    end

    { created:, updated:, skipped: }
  end

  private

  def changed?(existing, attrs)
    TRACKED_FIELDS.any? { |f| existing.send(f) != attrs[f] }
  end
end
