module JobMatching
  class JobMatcher
    def initialize(profile)
      @profile       = profile
      @profile_skills = Array(profile.skills).map(&:downcase).reject(&:empty?)
    end

    # Returns array of scored hashes (plain Ruby, safe to cache), sorted by
    # match_score descending, top 50. Jobs with no skill overlap are excluded.
    def call
      Job.active.find_each.filter_map { |job| build_result(job) }
         .sort_by { |r| -r[:match_score] }
         .first(50)
    end

    private

    def build_result(job)
      return nil if @profile_skills.empty?

      # Job skills: union of job.skills and any profile skills found in the title.
      # (job.skills is already built from the title, so this handles edge cases
      # where the title has a keyword that wasn't caught during import.)
      job_skills = Array(job.skills).map(&:downcase)
      title_hits  = @profile_skills.select { |s| job.title.downcase.include?(s) }
      job_tokens  = (job_skills + title_hits).uniq

      return nil if job_tokens.empty?

      matched = @profile_skills & job_tokens
      return nil if matched.empty?

      match_score = (matched.size.to_f / job_tokens.size * 100).round
      reasons     = [ "#{matched.size} of #{job_tokens.size} required skill#{'s' if job_tokens.size != 1} matched: #{display(matched)}" ]

      { score: match_score, match_score:, reasons:, job: job.as_json }
    end

    def display(skills)
      skills.first(3).map { |s| s.split.map(&:capitalize).join(" ") }.tap do |arr|
        arr << "+#{skills.size - 3} more" if skills.size > 3
      end.join(", ")
    end
  end
end
