module ProfileParser
  class ResumeParser
    PROMPT_PATH = Rails.root.join("docs/AI_PROMPTS/parse_resume.md")

    def self.call(resume_attachment)
      new(resume_attachment).call
    end

    def initialize(resume_attachment)
      @resume_attachment = resume_attachment
    end

    def call
      text = extract_text
      prompt = build_prompt(text)
      raw = BedrockClient.call(prompt: prompt, max_tokens: 2048)
      parse_response(raw)
    end

    private

    def extract_text
      @resume_attachment.open do |file|
        reader = PDF::Reader.new(file.path)
        reader.pages.map(&:text).join("\n").strip
      end
    rescue PDF::Reader::MalformedPDFError, PDF::Reader::UnsupportedFeatureError => e
      raise "Failed to read PDF: #{e.message}"
    end

    def build_prompt(text)
      skill_list = JobBoards::Config::KEYWORDS.map { |k| "\"#{k}\"" }.join(", ")
      File.read(PROMPT_PATH)
          .gsub("{{skill_options}}", skill_list)
          .gsub("{{resume_text}}", text)
    end

    def parse_response(raw)
      JSON.parse(raw.to_s.strip)
    rescue JSON::ParserError
      json_match = raw.to_s.match(/\{.*\}/m)
      raise "Invalid JSON from AI" unless json_match
      JSON.parse(json_match[0])
    end
  end
end
