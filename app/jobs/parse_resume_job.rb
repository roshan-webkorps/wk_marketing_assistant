class ParseResumeJob < ApplicationJob
  queue_as :default

  def perform(profile_id)
    profile = Profile.find(profile_id)
    profile.update!(parse_status: "processing")

    data = ProfileParser::ResumeParser.call(profile.resume)

    profile.update!(
      parse_status: "completed",
      name: data["name"].presence || profile.name,
      email: data["email"].to_s,
      phone: data["phone"].to_s,
      primary_skill: data["primary_skill"].to_s,
      skills: Array(data["skills"]),
      experience_years: data["experience_years"].to_i,
      location: data["location"].to_s,
      certifications: Array(data["certifications"]),
      education: data["education"].to_s,
      work_history: data["work_history"].to_s,
      linkedin_url: data["linkedin_url"].to_s,
      github_url: data["github_url"].to_s,
      projects: Array(data["projects"])
    )
  rescue => e
    Rails.logger.error("ParseResumeJob failed for profile #{profile_id}: #{e.message}")
    profile&.update!(parse_status: "failed")
  end
end
