require "caracal"
require "prawn"
require "tempfile"

module ResumeGeneration
  class ResumeGenerator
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
      prompt_template = File.read(Rails.root.join("docs/AI_PROMPTS/generate_resume.md"))

      profile_data = {
        name:             @profile.name,
        email:            @profile.email,
        phone:            @profile.phone,
        linkedin_url:     @profile.linkedin_url.presence || "",
        github_url:       @profile.github_url.presence || "",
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

      response = BedrockClient.call(prompt: prompt, max_tokens: 4096)

      cleaned = response.to_s.gsub(/\A```(?:json)?\s*/i, "").gsub(/\s*```\z/, "").strip
      JSON.parse(cleaned)
    end

    def build_docx(content)
      tmp = Tempfile.new([ "resume", ".docx" ])
      tmp.close

      contact = content["contact"] || {}

      Caracal::Document.save(tmp.path) do |doc|
        doc.style id: "Normal", name: "normal", font: "Arial", size: 20

        doc.p contact["name"].presence || @profile.name.to_s, style: "Heading1"

        contact_parts = [
          contact["location"].presence || @profile.location.presence,
          contact["email"].presence    || @profile.email.presence,
          contact["phone"].presence    || @profile.phone.presence,
          contact["linkedin_url"].presence,
          contact["github_url"].presence
        ].compact
        doc.p contact_parts.join("   |   "), color: "666666", size: 18 if contact_parts.any?

        section_heading(doc, "Professional Summary")
        doc.p content["professional_summary"].to_s, size: 20

        skills_by_cat = content["skills_by_category"]
        if skills_by_cat.is_a?(Hash)
          section_heading(doc, "Technical Skills")
          skills_by_cat.each do |category, skill_list|
            next if Array(skill_list).empty?
            doc.p "#{category}: #{Array(skill_list).join(', ')}", size: 20
          end
        elsif content["skills"].is_a?(Array) && content["skills"].any?
          section_heading(doc, "Skills")
          doc.p Array(content["skills"]).join("  |  "), size: 20
        end

        section_heading(doc, "Experience")
        Array(content["experience"]).each do |exp|
          doc.p "#{exp["title"]} — #{exp["company"]}", bold: true, size: 20
          doc.p exp["period"].to_s, color: "666666", size: 18, italic: true
          Array(exp["responsibilities"]).each { |r| doc.p "• #{r}", size: 20 }
          doc.p ""
        end

        projects = Array(content["projects"])
        if projects.any?
          section_heading(doc, "Projects")
          projects.each do |proj|
            header = proj["tech_stack"].present? ? "#{proj["name"]} | #{proj["tech_stack"]}" : proj["name"].to_s
            doc.p header, bold: true, size: 20
            doc.p proj["period"].to_s, color: "666666", size: 18, italic: true if proj["period"].present?
            Array(proj["bullets"]).each { |b| doc.p "• #{b}", size: 20 }
            doc.p ""
          end
        end

        section_heading(doc, "Education")
        edu = content["education"]
        edu_entries = edu.is_a?(Array) ? edu : edu.to_s.split(";").map(&:strip)
        edu_entries.each { |e| doc.p e, size: 20 }

        certs = Array(content["certifications"])
        if certs.any?
          section_heading(doc, "Certifications")
          certs.each { |c| doc.p "• #{c}", size: 20 }
        end
      end

      result = StringIO.new(File.read(tmp.path, encoding: "binary"))
      tmp.unlink
      result
    end

    def build_pdf(content)
      pdf = Prawn::Document.new(margin: [ 40, 50, 40, 50 ])
      pdf.font "Helvetica"

      contact = content["contact"] || {}
      contact_parts = [
        contact["location"].presence || @profile.location.presence,
        contact["email"].presence    || @profile.email.presence,
        contact["phone"].presence    || @profile.phone.presence,
        contact["linkedin_url"].presence,
        contact["github_url"].presence
      ].compact

      # ── Header ──────────────────────────────────────────────────────────────
      pdf.text contact["name"].presence || @profile.name.to_s, size: 22, style: :bold, color: "002b5e"
      if contact_parts.any?
        pdf.move_down 2
        pdf.text contact_parts.join("   |   "), size: 10, color: "555555"
      end
      pdf.move_down 5
      pdf.fill_color "002b5e"
      pdf.fill_rectangle [ 0, pdf.cursor ], pdf.bounds.width, 2
      pdf.fill_color "000000"
      pdf.move_down 10

      # ── Professional Summary ─────────────────────────────────────────────────
      pdf_section(pdf, "PROFESSIONAL SUMMARY")
      pdf.text content["professional_summary"].to_s, size: 10, leading: 2
      pdf.move_down 8

      # ── Technical Skills ────────────────────────────────────────────────────
      skills_by_cat = content["skills_by_category"]
      if skills_by_cat.is_a?(Hash)
        pdf_section(pdf, "TECHNICAL SKILLS")
        skills_by_cat.each do |category, skill_list|
          next if Array(skill_list).empty?
          pdf.text "#{category}: #{Array(skill_list).join(', ')}", size: 10, leading: 2
        end
        pdf.move_down 8
      elsif content["skills"].is_a?(Array) && content["skills"].any?
        pdf_section(pdf, "SKILLS")
        pdf.text Array(content["skills"]).join("   •   "), size: 10, leading: 2
        pdf.move_down 8
      end

      # ── Experience ──────────────────────────────────────────────────────────
      pdf_section(pdf, "EXPERIENCE")
      Array(content["experience"]).each do |exp|
        pdf.move_down 5
        pdf.text "#{exp["title"]}  —  #{exp["company"]}", size: 11, style: :bold
        pdf.text exp["period"].to_s, size: 9, color: "666666"
        pdf.move_down 2
        Array(exp["responsibilities"]).each do |r|
          pdf.indent(10) { pdf.text "• #{r}", size: 10, leading: 2 }
        end
      end

      # ── Projects ────────────────────────────────────────────────────────────
      projects = Array(content["projects"])
      if projects.any?
        pdf.move_down 8
        pdf_section(pdf, "PROJECTS")
        projects.each do |proj|
          pdf.move_down 5
          header = proj["tech_stack"].present? ? "#{proj["name"]} | #{proj["tech_stack"]}" : proj["name"].to_s
          pdf.text header, size: 11, style: :bold
          pdf.text proj["period"].to_s, size: 9, color: "666666" if proj["period"].present?
          pdf.move_down 2
          Array(proj["bullets"]).each do |b|
            pdf.indent(10) { pdf.text "• #{b}", size: 10, leading: 2 }
          end
        end
      end

      pdf.move_down 8

      # ── Education ───────────────────────────────────────────────────────────
      pdf_section(pdf, "EDUCATION")
      edu = content["education"]
      edu_entries = edu.is_a?(Array) ? edu : edu.to_s.split(";").map(&:strip)
      edu_entries.each { |e| pdf.text e, size: 10, leading: 2 }

      # ── Certifications ──────────────────────────────────────────────────────
      certs = Array(content["certifications"])
      if certs.any?
        pdf.move_down 8
        pdf_section(pdf, "CERTIFICATIONS")
        certs.each { |c| pdf.text "• #{c}", size: 10, leading: 2 }
      end

      StringIO.new(pdf.render)
    end

    def section_heading(doc, text)
      doc.p ""
      doc.p text, bold: true, size: 22, color: "002b5e"
    end

    def pdf_section(pdf, text)
      pdf.text text, size: 11, style: :bold, color: "002b5e"
      pdf.move_down 3
    end
  end
end
