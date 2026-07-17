require "caracal"
require "prawn"
require "tempfile"

module CoverLetterGeneration
  class CoverLetterGenerator
    def initialize(profile, job)
      @profile = profile
      @job = job
    end

    def call
      full_description = JobEnricher.new(@job).call
      content = generate_content(full_description)
      { docx: build_docx(content), pdf: build_pdf(content) }
    end

    private

    def generate_content(job_description)
      prompt_template = File.read(Rails.root.join("docs/AI_PROMPTS/generate_cover_letter.md"))

      profile_data = {
        name:             @profile.name,
        primary_skill:    @profile.primary_skill,
        skills:           @profile.skills,
        experience_years: @profile.experience_years,
        location:         @profile.location,
        certifications:   @profile.certifications,
        education:        @profile.education,
        work_history:     @profile.work_history,
        projects:         Array(@profile.projects)
      }

      prompt = prompt_template
        .gsub("{{profile_json}}", JSON.pretty_generate(profile_data))
        .gsub("{{job_title}}",    @job.title)
        .gsub("{{company}}",      @job.company)
        .gsub("{{job_description}}", job_description)

      response = BedrockClient.call(prompt: prompt, max_tokens: 2048)

      cleaned = response.to_s.gsub(/\A```(?:json)?\s*/i, "").gsub(/\s*```\z/, "").strip
      JSON.parse(cleaned)
    end

    def build_docx(content)
      tmp = Tempfile.new([ "cover_letter", ".docx" ])
      tmp.close

      Caracal::Document.save(tmp.path) do |doc|
        doc.style id: "Normal", name: "normal", font: "Arial", size: 20

        doc.p @profile.name.to_s, bold: true, size: 24
        contact_parts = [ @profile.location.presence, @profile.email.presence, @profile.phone.presence ].compact
        doc.p contact_parts.join("   |   "), color: "666666", size: 18 if contact_parts.any?
        doc.p ""
        doc.p "Hiring Team"
        doc.p "#{@job.company}"
        doc.p ""

        doc.p "Re: #{@job.title}", bold: true
        doc.p ""

        Array(content["paragraphs"]).each do |para|
          doc.p para.to_s, size: 20
          doc.p ""
        end

        doc.p "Sincerely,"
        doc.p ""
        doc.p @profile.name.to_s, bold: true
      end

      result = StringIO.new(File.read(tmp.path, encoding: "binary"))
      tmp.unlink
      result
    end

    def build_pdf(content)
      pdf = Prawn::Document.new(margin: [ 50, 60, 50, 60 ])

      pdf.font "Helvetica"
      pdf.text @profile.name.to_s, size: 14, style: :bold, color: "002b5e"
      contact_parts = [ @profile.location.presence, @profile.email.presence, @profile.phone.presence ].compact
      pdf.text contact_parts.join("   |   "), size: 10, color: "555555" if contact_parts.any?
      pdf.move_down 20

      pdf.text "Hiring Team", size: 10
      pdf.text @job.company.to_s, size: 10
      pdf.move_down 16

      pdf.text "Re: #{@job.title}", size: 11, style: :bold
      pdf.move_down 14

      Array(content["paragraphs"]).each do |para|
        pdf.text para.to_s, size: 10, leading: 4
        pdf.move_down 10
      end

      pdf.text "Sincerely,", size: 10
      pdf.move_down 20
      pdf.text @profile.name.to_s, size: 10, style: :bold

      StringIO.new(pdf.render)
    end
  end
end
